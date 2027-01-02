import { notFound } from "next/navigation";
import FollowButton from "@/components/members/FollowButton";
import { createClient } from "@/lib/supabase/server";
import MemberSearchButton from "@/components/layout/MemberSearchButton";
import {
  ShieldCheck,
  UserRound,
  Dumbbell,
  Clock3,
  CalendarDays,
  Target,
  Trophy,
} from "lucide-react";
import Link from "next/link";

interface MemberProfile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  has_verified_badge: boolean;
}

interface MemberBadge {
  id: string;
  badge_type: "founder" | "team";
}

interface MemberStats {
  total_workouts: number;
  total_training_seconds: number;
  last_workout_at: string | null;
}

interface MemberGoal {
  id: string;
  title: string;
  goal_type: string;
  target_value: number | null;
  current_value: number | null;
  unit: string | null;
  target_date: string | null;
}

interface MemberRecord {
  id: string;
  exercise_name: string;
  record_type: string;
  record_value: number;
  unit: string | null;
  achieved_at: string;
}

interface MemberFollowCounts {
  followers_count: number;
  following_count: number;
}

function formatDate(value: string | null) {
  if (!value) return "No workouts yet";

  return new Date(value).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatDuration(seconds: number) {
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} hr`;

  return `${hours} hr ${minutes} min`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-CA", {
    maximumFractionDigits: 1,
  }).format(value);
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

  const [
    profileResult,
    badgeResult,
    followCountsResult,
    statsResult,
    goalsResult,
    recordsResult,
  ] = await Promise.all([
    supabase
      .from("public_profiles")
      .select("id, full_name, avatar_url, has_verified_badge")
      .eq("id", id)
      .maybeSingle(),

    supabase.from("user_badges").select("id, badge_type").eq("user_id", id),

    supabase.rpc("get_member_follow_counts", {
      target_member_id: id,
    }),

    supabase.rpc("get_public_member_stats", {
      member_id: id,
    }),

    supabase.rpc("get_public_member_goals", {
      member_id: id,
    }),

    supabase.rpc("get_public_member_records", {
      member_id: id,
    }),
  ]);

  if (profileResult.error) {
    console.error("Member profile query error:", profileResult.error);
    throw new Error("Unable to load member profile.");
  }

  if (!profileResult.data) {
    notFound();
  }

  if (
    badgeResult.error ||
    followCountsResult.error ||
    statsResult.error ||
    goalsResult.error ||
    recordsResult.error
  ) {
    throw new Error("Unable to load member profile information.");
  }

  const profile = profileResult.data as MemberProfile;
  const badges = (badgeResult.data ?? []) as MemberBadge[];

  const followCounts = (
    (followCountsResult.data ?? []) as MemberFollowCounts[]
  )[0] ?? {
    followers_count: 0,
    following_count: 0,
  };

  const followingCount = Number(followCounts.following_count ?? 0);
  const followersCount = Number(followCounts.followers_count ?? 0);

  const stats = ((statsResult.data ?? []) as MemberStats[])[0] ?? {
    total_workouts: 0,
    total_training_seconds: 0,
    last_workout_at: null,
  };

  const goals = (goalsResult.data ?? []) as MemberGoal[];
  const records = (recordsResult.data ?? []) as MemberRecord[];

  let avatarUrl: string | null = null;

  if (profile.avatar_url) {
    const { data, error } = await supabase.storage
      .from("avatars")
      .createSignedUrl(profile.avatar_url, 60 * 60);

    if (!error) {
      avatarUrl = data.signedUrl;
    }
  }

  const totalWorkouts = Number(stats.total_workouts ?? 0);
  const totalTrainingSeconds = Number(stats.total_training_seconds ?? 0);

  return (
    <main className='min-h-screen bg-[#080808] px-4 py-8 text-white sm:px-8'>
      <div className='mx-auto max-w-3xl'>
        <div className='mb-8 flex justify-end'>
          <MemberSearchButton />
        </div>

        {/* Member Header */}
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
              {profile.full_name || "Rep Almanac Member"}
            </h1>

            <p className='mt-1 text-sm text-[#8E8E93]'>Rep Almanac Member</p>
            {user && user.id !== id && <FollowButton memberId={id} />}

            {(badges.length > 0 || profile.has_verified_badge) && (
              <div className='mt-5 flex flex-wrap justify-center gap-3'>
                {profile.has_verified_badge && (
                  <div
                    title='SyntraFit Verified'
                    className='inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/10 px-3 py-1.5 text-sm font-semibold text-white'
                  >
                    <ShieldCheck
                      size={19}
                      className='text-blue-400'
                      strokeWidth={2.5}
                    />
                    Verified
                  </div>
                )}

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

          <div className='mt-5 flex justify-center gap-12 border-t border-white/10 pt-5'>
            <Link
              href={`/members/${id}/followers`}
              className='group text-center transition hover:opacity-80'
            >
              <p className='text-xl font-bold text-white group-hover:text-[#8B5CF6]'>
                {followersCount}
              </p>
              <p className='text-xs text-zinc-400'>Followers</p>
            </Link>

            <Link
              href={`/members/${id}/following`}
              className='group text-center transition hover:opacity-80'
            >
              <p className='text-xl font-bold text-white group-hover:text-[#8B5CF6]'>
                {followingCount}
              </p>
              <p className='text-xs text-zinc-400'>Following</p>
            </Link>
          </div>
        </section>

        {/* Workout Statistics */}
        <section className='mt-6'>
          <div className='mb-4 flex items-center gap-2'>
            <Dumbbell
              size={19}
              className='text-[#8B5CF6]'
            />
            <h2 className='text-lg font-bold text-white'>Workout Statistics</h2>
          </div>

          <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
            <div className='rounded-2xl border border-white/10 bg-[#141416] p-5'>
              <Dumbbell
                size={20}
                className='text-[#8E8E93]'
              />
              <p className='mt-4 text-2xl font-bold text-[#8B5CF6]'>
                {totalWorkouts}
              </p>
              <p className='mt-1 text-sm text-[#8E8E93]'>Completed Workouts</p>
            </div>

            <div className='rounded-2xl border border-white/10 bg-[#141416] p-5'>
              <Clock3
                size={20}
                className='text-[#8E8E93]'
              />
              <p className='mt-4 text-2xl font-bold text-[#8B5CF6]'>
                {formatDuration(totalTrainingSeconds)}
              </p>
              <p className='mt-1 text-sm text-[#8E8E93]'>Total Training Time</p>
            </div>

            <div className='rounded-2xl border border-white/10 bg-[#141416] p-5'>
              <CalendarDays
                size={20}
                className='text-[#8E8E93]'
              />
              <p className='mt-4 text-lg font-bold text-white'>
                {formatDate(stats.last_workout_at)}
              </p>
              <p className='mt-1 text-sm text-[#8E8E93]'>Last Workout</p>
            </div>
          </div>
        </section>

        {/* Active Goals */}
        <section className='mt-8'>
          <div className='mb-4 flex items-center gap-2'>
            <Target
              size={19}
              className='text-[#8B5CF6]'
            />
            <h2 className='text-lg font-bold text-white'>Active Goals</h2>
          </div>

          <div className='rounded-2xl border border-white/10 bg-[#141416] p-5'>
            {goals.length === 0 ? (
              <p className='py-4 text-center text-sm text-[#8E8E93]'>
                No active goals to display.
              </p>
            ) : (
              <div className='space-y-6'>
                {goals.map((goal) => {
                  const current = Number(goal.current_value ?? 0);
                  const target = Number(goal.target_value ?? 0);

                  const progress =
                    target > 0
                      ? Math.min(100, Math.max(0, (current / target) * 100))
                      : 0;

                  return (
                    <div key={goal.id}>
                      <div className='flex items-start justify-between gap-4'>
                        <div>
                          <h3 className='font-semibold text-white'>
                            {goal.title}
                          </h3>
                          <p className='mt-1 text-xs capitalize text-[#8E8E93]'>
                            {goal.goal_type.replaceAll("_", " ")}
                          </p>
                        </div>

                        {goal.target_date && (
                          <p className='shrink-0 text-xs text-[#8E8E93]'>
                            Due {formatDate(goal.target_date)}
                          </p>
                        )}
                      </div>

                      {goal.target_value !== null && (
                        <>
                          <div className='mt-3 flex justify-between text-sm'>
                            <span className='text-[#8E8E93]'>
                              {formatNumber(current)}
                              {goal.unit ? ` ${goal.unit}` : ""}
                            </span>

                            <span className='font-medium text-white'>
                              {formatNumber(target)}
                              {goal.unit ? ` ${goal.unit}` : ""}
                            </span>
                          </div>

                          <div className='mt-2 h-2 overflow-hidden rounded-full bg-white/10'>
                            <div
                              className='h-full rounded-full bg-[#8B5CF6] transition-all'
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <p className='mt-2 text-right text-xs text-[#8E8E93]'>
                            {Math.round(progress)}% complete
                          </p>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Recent Personal Records */}
        <section className='mt-8 pb-8'>
          <div className='mb-4 flex items-center gap-2'>
            <Trophy
              size={19}
              className='text-[#FFD60A]'
            />
            <h2 className='text-lg font-bold text-white'>
              Recent Personal Records
            </h2>
          </div>

          <div className='overflow-hidden rounded-2xl border border-white/10 bg-[#141416]'>
            {records.length === 0 ? (
              <p className='p-6 text-center text-sm text-[#8E8E93]'>
                No personal records to display yet.
              </p>
            ) : (
              <div className='divide-y divide-white/10'>
                {records.map((record) => (
                  <div
                    key={record.id}
                    className='flex items-center justify-between gap-4 p-4'
                  >
                    <div className='min-w-0'>
                      <h3 className='truncate font-semibold text-white'>
                        {record.exercise_name}
                      </h3>

                      <p className='mt-1 text-xs capitalize text-[#8E8E93]'>
                        {record.record_type.replaceAll("_", " ")}
                        {" · "}
                        {formatDate(record.achieved_at)}
                      </p>
                    </div>

                    <p className='shrink-0 text-lg font-bold text-[#FFD60A]'>
                      {formatNumber(Number(record.record_value))}
                      {record.unit ? ` ${record.unit}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
