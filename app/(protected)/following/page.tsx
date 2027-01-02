import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import MemberSearchButton from "@/components/layout/MemberSearchButton";
import { UserRound, Users } from "lucide-react";

interface Member {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
}

interface Follow {
  member_id: string;
  created_at: string;
}

export default async function FollowingPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) notFound();

  const { data: followData, error: followsError } = await supabase.rpc(
    "get_member_follow_list",
    {
      target_member_id: user.id,
      list_type: "following",
    },
  );

  if (followsError) {
    console.error("Following list RPC error:", followsError);
    throw new Error("Unable to load following list.");
  }

  const follows: Follow[] = (followData ?? []) as Follow[];

  const followingIds: string[] = follows.map(
    (follow: Follow) => follow.member_id,
  );

  let members: Member[] = [];

  if (followingIds.length > 0) {
    const { data, error } = await supabase
      .from("public_profiles")
      .select("id, full_name, avatar_url")
      .in("id", followingIds);

    if (error) {
      throw new Error("Unable to load member profiles.");
    }

    members = (data ?? []) as Member[];

    members = await Promise.all(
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

    const order = new Map<string, number>(
      followingIds.map((id: string, index: number) => [id, index]),
    );

    members.sort(
      (a: Member, b: Member) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0),
    );
  }

  return (
    <main className='min-h-screen bg-[#080808] px-4 py-8 text-white sm:px-8'>
      <div className='mx-auto max-w-3xl'>
        <div className='mb-6 flex justify-end'>
          <MemberSearchButton />
        </div>

        {/*} <Link
          href='/members'
          className='mb-8 inline-flex items-center gap-2 text-sm text-[#8E8E93] transition hover:text-white'
        >
          <ArrowLeft size={17} />
          Back to Find Members
        </Link>*/}

        <div className='mb-8'>
          <div className='mb-3 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-2xl border border-[#8E8E93]/20 bg-white/5'>
              <Users
                size={25}
                className='text-white'
              />
            </div>

            <div>
              <p className='text-xs font-semibold uppercase tracking-widest text-[#8E8E93]'>
                Community
              </p>
              <h1 className='text-3xl font-bold tracking-tight'>Following</h1>
            </div>
          </div>

          <p className='mt-3 text-sm text-zinc-400'>
            Members you're following on Rep Almanac.
          </p>
        </div>

        <div className='mb-5 flex items-center justify-between'>
          <span className='text-xs text-zinc-500'>
            {members.length} {members.length === 1 ? "member" : "members"}
          </span>
        </div>

        {members.length > 0 ? (
          <div className='space-y-3'>
            {members.map((member) => (
              <Link
                key={member.id}
                href={`/members/${member.id}`}
                className='group flex items-center gap-4 p-4'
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
                  <p className='truncate font-semibold text-white transition group-hover:text-[#B8FF2C]'>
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
              You're not following anyone yet
            </h3>
            <p className='mt-2 text-sm text-zinc-500'>
              Find members in the community and follow them to build your
              network.
            </p>
            <Link
              href='/members'
              className='mt-6 inline-flex rounded-xl bg-[#B8FF2C] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#baff40]'
            >
              Find Members
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
