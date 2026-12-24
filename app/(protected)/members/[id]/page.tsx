import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ShieldCheck, UserRound, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface MemberProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
}

interface MemberBadge {
  id: string;
  badge_type: "founder" | "team";
}

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const [profileResult, badgeResult] = await Promise.all([
    supabase
      .from("public_profiles")
      .select("id, full_name, avatar_url")
      .eq("id", id)
      .maybeSingle(),

    supabase.from("user_badges").select("id, badge_type").eq("user_id", id),
  ]);

  if (profileResult.error) {
    throw new Error("Unable to load member profile.");
  }

  if (!profileResult.data) {
    notFound();
  }

  if (badgeResult.error) {
    throw new Error("Unable to load member badges.");
  }

  const profile = profileResult.data as MemberProfile;
  const badges = (badgeResult.data ?? []) as MemberBadge[];

  let avatarUrl: string | null = null;

  if (profile.avatar_url) {
    const { data, error } = await supabase.storage
      .from("avatars")
      .createSignedUrl(profile.avatar_url, 60 * 60);

    if (!error) {
      avatarUrl = data.signedUrl;
    }
  }

  return (
    <main className='min-h-screen bg-[#080808] px-4 py-8 text-white sm:px-8'>
      <div className='mx-auto max-w-3xl'>
        <Link
          href='/dashboard'
          className='mb-8 inline-flex items-center gap-2 text-sm text-[#8E8E93] transition hover:text-white'
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        <section className='rounded-3xl border border-white/10 bg-[#141416] p-6 sm:p-8'>
          <div className='flex flex-col items-center text-center'>
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={profile.full_name || "Member"}
                className='h-28 w-28 rounded-full border-2 border-white/10 object-cover'
              />
            ) : (
              <div className='flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/10 bg-[#222225]'>
                <UserRound
                  size={48}
                  className='text-[#8E8E93]'
                />
              </div>
            )}

            <h1 className='mt-5 text-2xl font-bold text-white'>
              {profile.full_name || "SyntraFit Member"}
            </h1>

            <p className='mt-1 text-sm text-[#8E8E93]'>SyntraFit Member</p>

            {badges.length > 0 && (
              <div className='mt-5 flex flex-wrap justify-center gap-3'>
                {badges.map((badge) => {
                  const label =
                    badge.badge_type === "founder" ? "Founder" : "Team";

                  return (
                    <div
                      key={badge.id}
                      title={`${label} Badge`}
                      className='inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/10 px-3 py-1.5 text-sm font-semibold text-white'
                    >
                      <ShieldCheck
                        size={19}
                        className='text-blue-400'
                        strokeWidth={2.5}
                      />
                      {label}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
