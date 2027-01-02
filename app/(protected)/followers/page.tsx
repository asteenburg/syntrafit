import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import MemberSearchButton from "@/components/layout/MemberSearchButton";
import { UserRound, Users } from "lucide-react";
import FollowRequestActions from "@/components/members/FollowRequestActions";

interface Member {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
}

interface Follow {
  member_id: string;
  created_at: string;
}

interface FollowRequest {
  id: string;
  requester_id: string;
  created_at: string;
}

async function signMemberAvatars(
  supabase: Awaited<ReturnType<typeof createClient>>,
  members: Member[],
): Promise<Member[]> {
  return Promise.all(
    members.map(async (member: Member): Promise<Member> => {
      if (!member.avatar_url) return member;

      const { data: avatarData } = await supabase.storage
        .from("avatars")
        .createSignedUrl(member.avatar_url, 60 * 60);

      return {
        ...member,
        avatar_url: avatarData?.signedUrl ?? null,
      };
    }),
  );
}

export default async function FollowersPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) notFound();

  // Retrieve followers through the secure RPC.
  const { data: followData, error: followsError } = await supabase.rpc(
    "get_member_follow_list",
    {
      target_member_id: user.id,
      list_type: "followers",
    },
  );

  if (followsError) {
    console.error("Followers list RPC error:", followsError);
    throw new Error("Unable to load followers list.");
  }

  const follows: Follow[] = (followData ?? []) as Follow[];

  const followerIds: string[] = follows.map(
    (follow: Follow) => follow.member_id,
  );

  let members: Member[] = [];

  if (followerIds.length > 0) {
    const { data, error } = await supabase.rpc("get_my_follower_profiles", {
      member_ids: followerIds,
    });

    if (error) {
      throw new Error("Unable to load member profiles.");
    }

    members = await signMemberAvatars(supabase, (data ?? []) as Member[]);

    const order = new Map<string, number>(
      followerIds.map((id: string, index: number) => [id, index]),
    );

    members.sort(
      (a: Member, b: Member) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
    );
  }

  // Retrieve pending follow requests.
  const { data: requestData, error: requestsError } = await supabase
    .from("follow_requests")
    .select("id, requester_id, created_at")
    .eq("recipient_id", user.id)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (requestsError) {
    throw new Error("Unable to load follow requests.");
  }

  const followRequests: FollowRequest[] = (requestData ??
    []) as FollowRequest[];

  const requesterIds: string[] = followRequests.map(
    (request: FollowRequest) => request.requester_id,
  );

  let requesters: Member[] = [];

  if (requesterIds.length > 0) {
    const { data, error } = await supabase.rpc("get_my_follower_profiles", {
      member_ids: requesterIds,
    });

    if (error) {
      throw new Error("Unable to load requester profiles.");
    }

    requesters = await signMemberAvatars(supabase, (data ?? []) as Member[]);
  }

  return (
    <main className='min-h-screen bg-[#080808] px-4 py-8 text-white sm:px-8'>
      <div className='mx-auto max-w-3xl'>
        <div className='mb-6 flex justify-end'>
          <MemberSearchButton />
        </div>

        <div className='mb-8'>
          <div className='mb-3 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-2xl border border-[#A78BFA]/20 bg-[#8B5CF6]/10'>
              <Users
                size={25}
                className='text-[#8B5CF6]'
              />
            </div>

            <div>
              <p className='text-xs font-semibold uppercase tracking-widest text-[#8B5CF6]'>
                Community
              </p>
              <h1 className='text-3xl font-bold tracking-tight'>Followers</h1>
            </div>
          </div>

          <p className='mt-3 text-sm text-zinc-400'>
            Members who follow you on Rep Almanac.
          </p>
        </div>

        {followRequests.length > 0 && (
          <section className='mb-8'>
            <div className='mb-4 flex items-center justify-between'>
              <h2 className='text-lg font-semibold'>Follow Requests</h2>
              <span className='rounded-full bg-[#8B5CF6]/10 px-3 py-1 text-xs font-bold text-[#8B5CF6]'>
                {followRequests.length} pending
              </span>
            </div>

            <div className='space-y-3'>
              {followRequests.map((request: FollowRequest) => {
                const requester = requesters.find(
                  (member: Member) => member.id === request.requester_id,
                );

                return (
                  <div
                    key={request.id}
                    className='flex items-center gap-4 rounded-2xl border border-[#8B5CF6]/20 bg-[#141416] p-4'
                  >
                    {requester?.avatar_url ? (
                      <img
                        src={requester.avatar_url}
                        alt={requester.full_name || "Member"}
                        className='h-14 w-14 rounded-full border border-white/10 object-cover'
                      />
                    ) : (
                      <div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#222222]'>
                        <UserRound
                          size={25}
                          className='text-zinc-500'
                        />
                      </div>
                    )}

                    <div className='min-w-0 flex-1'>
                      <p className='truncate font-semibold text-white'>
                        {requester?.full_name || "Rep Almanac Member"}
                      </p>
                      <p className='mt-1 text-xs text-zinc-500'>
                        Wants to follow you
                      </p>
                    </div>

                    <FollowRequestActions requestId={request.id} />
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className='mb-5 flex items-center justify-between'>
          <h2 className='text-lg font-semibold'>Your Followers</h2>
          <span className='text-xs text-zinc-500'>
            {members.length} {members.length === 1 ? "member" : "members"}
          </span>
        </div>

        {members.length > 0 ? (
          <div className='space-y-3'>
            {members.map((member: Member) => (
              <Link
                key={member.id}
                href={`/members/${member.id}`}
                className='group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#141416] p-4 transition hover:border-[#8B5CF6]/40 hover:bg-[#191921]'
              >
                {member.avatar_url ? (
                  <img
                    src={member.avatar_url}
                    alt={member.full_name || "Member"}
                    className='h-14 w-14 rounded-full border border-white/10 object-cover'
                  />
                ) : (
                  <div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#222222]'>
                    <UserRound
                      size={25}
                      className='text-zinc-500'
                    />
                  </div>
                )}

                <div className='min-w-0 flex-1'>
                  <p className='truncate font-semibold text-white transition group-hover:text-[#8B5CF6]'>
                    {member.full_name || "Rep Almanac Member"}
                  </p>
                  <p className='mt-1 text-xs text-zinc-500'>
                    View public profile
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className='rounded-3xl border border-white/10 bg-[#141416] px-6 py-14 text-center'>
            <Users
              size={34}
              className='mx-auto text-zinc-600'
            />
            <h3 className='mt-4 font-semibold text-white'>
              You don't have any followers yet
            </h3>
            <p className='mt-2 text-sm text-zinc-500'>
              When members follow you, they'll appear here.
            </p>
            <Link
              href='/members'
              className='mt-6 inline-flex rounded-xl bg-[#8B5CF6] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#8B5CF6]'
            >
              Find Members
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
