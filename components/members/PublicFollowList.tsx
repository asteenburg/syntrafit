import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, UserRound, Users } from "lucide-react";

interface Member {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
}

interface Follow {
  member_id: string;
  created_at: string;
}

interface PublicFollowListProps {
  memberId: string;
  listType: "followers" | "following";
}

export default async function PublicFollowList({
  memberId,
  listType,
}: PublicFollowListProps) {
  const supabase = await createClient();

  const { data: profile, error: profileError } = await supabase
    .from("public_profiles")
    .select("id, full_name")
    .eq("id", memberId)
    .maybeSingle();

  if (profileError) {
    throw new Error("Unable to load member profile.");
  }

  if (!profile) {
    notFound();
  }

  const isFollowers = listType === "followers";
  const heading = isFollowers ? "Followers" : "Following";

  const { data: followData, error: followsError } = await supabase.rpc(
    "get_member_follow_list",
    {
      target_member_id: memberId,
      list_type: listType,
    },
  );

  if (followsError) {
    throw new Error(
      isFollowers
        ? "Unable to load member followers."
        : "Unable to load member following.",
    );
  }

  const follows = (followData ?? []) as Follow[];
  const memberIds = follows.map((follow) => follow.member_id);

  let members: Member[] = [];

  if (memberIds.length > 0) {
    const { data, error } = await supabase
      .from("public_profiles")
      .select("id, full_name, avatar_url")
      .in("id", memberIds);

    if (error) {
      throw new Error("Unable to load member profiles.");
    }

    const profileMembers: Member[] = data ?? [];

    members = await Promise.all(
      profileMembers.map(async (member) => {
        if (!member.avatar_url) {
          return member;
        }

        const { data: avatarData, error: avatarError } = await supabase.storage
          .from("avatars")
          .createSignedUrl(member.avatar_url, 60 * 60);

        return {
          ...member,
          avatar_url: avatarError ? null : avatarData.signedUrl,
        };
      }),
    );

    const order = new Map<string, number>(
      memberIds.map((id, index): [string, number] => [id, index]),
    );

    members.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }

  const memberName = profile.full_name || "Rep Almanac Member";

  return (
    <main className='min-h-screen bg-[#080808] px-4 py-8 text-white sm:px-8'>
      <div className='mx-auto max-w-3xl'>
        <Link
          href={`/members/${memberId}`}
          className='mb-8 inline-flex items-center gap-2 text-sm text-[#8E8E93] transition hover:text-white'
        >
          <ArrowLeft size={17} />
          Back to Profile
        </Link>

        <div className='mb-8'>
          <div className='mb-3 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-2xl border border-[#8E8E93]/20 bg-white/5'>
              <Users
                size={25}
                className='text-white'
              />
            </div>

            <div>
              <p className='text-xs font-semibold uppercase tracking-widest text-[#8B5CF6]'>
                Community
              </p>
              <h1 className='text-3xl font-bold tracking-tight'>{heading}</h1>
            </div>
          </div>

          <p className='mt-3 text-sm text-zinc-400'>
            {isFollowers
              ? `Members following ${memberName} on Rep Almanac.`
              : `${memberName} is following these members on Rep Almanac.`}
          </p>
        </div>

        <div className='mb-5 flex items-center justify-between'>
          <h2 className='text-lg font-semibold'>
            {memberName}'s {heading}
          </h2>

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
                className='group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#141416] p-4 transition hover:border-[#8B5CF6]/40 hover:bg-[#1a1a1a]'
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
              {isFollowers ? "No followers yet" : "Not following anyone yet"}
            </h3>

            <p className='mt-2 text-sm text-zinc-500'>
              {isFollowers
                ? `Members who follow ${memberName} will appear here.`
                : `Members ${memberName} follows will appear here.`}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
