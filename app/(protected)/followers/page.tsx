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

export default async function MemberFollowersPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) notFound();

  const { data: profile, error: profileError } = await supabase
    .from("public_profiles")
    .select("id, full_name")
    .eq("id", id)
    .maybeSingle();

  if (profileError) {
    throw new Error("Unable to load member profile.");
  }

  if (!profile) notFound();

  const { data: follows, error: followsError } = await supabase
    .from("user_follows")
    .select("follower_id, created_at")
    .eq("following_id", id)
    .order("created_at", { ascending: false });

  if (followsError) {
    throw new Error("Unable to load followers list.");
  }

  const followerIds = (follows ?? []).map((follow) => follow.follower_id);

  let members: Member[] = [];

  if (followerIds.length > 0) {
    const { data, error } = await supabase
      .from("public_profiles")
      .select("id, full_name, avatar_url")
      .in("id", followerIds);

    if (error) {
      throw new Error("Unable to load member profiles.");
    }

    members = (data ?? []) as Member[];

    members = await Promise.all(
      members.map(async (member) => {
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

    const order = new Map(
      followerIds.map((followerId, index) => [followerId, index]),
    );

    members.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }

  return (
    <main className='min-h-screen bg-[#080808] px-4 py-8 text-white sm:px-8'>
      <div className='mx-auto max-w-3xl'>
        <div className='mb-6 flex justify-end'>
          <MemberSearchButton />
        </div>

        <div className='mb-8'>
          <div className='mb-3 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-2xl border border-[#A4FF00]/20 bg-[#A4FF00]/10'>
              <Users
                size={25}
                className='text-[#A4FF00]'
              />
            </div>

            <div>
              <p className='text-xs font-semibold uppercase tracking-widest text-[#A4FF00]'>
                Community
              </p>
              <h1 className='text-3xl font-bold tracking-tight'>Followers</h1>
            </div>
          </div>

          <p className='mt-3 text-sm text-zinc-400'>
            Members following {profile.full_name || "this member"} on SyntraFit.
          </p>
        </div>

        <div className='mb-5 flex items-center justify-between'>
          <h2 className='text-lg font-semibold'>
            {profile.full_name || "Member"}'s Followers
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
                className='group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#141416] p-4 transition hover:border-[#A4FF00]/40 hover:bg-[#1a1a1a]'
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
                  <p className='truncate font-semibold text-white transition group-hover:text-[#A4FF00]'>
                    {member.full_name || "SyntraFit Member"}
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
            <h3 className='mt-4 font-semibold text-white'>No followers yet</h3>
            <p className='mt-2 text-sm text-zinc-500'>
              Members who follow this profile will appear here.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
