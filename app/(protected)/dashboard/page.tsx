import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import NotificationBell from "@/components/NotificationBell";
import MemberSearchButton from "@/components/layout/MemberSearchButton";
import {
  Activity,
  Dumbbell,
  CalendarDays,
  Clock,
  Target,
  ArrowRight,
  Zap,
  ChartNoAxesCombined,
  ShieldCheck,
  Users,
  UserRound,
  UserPlus,
  Settings,
} from "lucide-react";

export default async function DashboardPage() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Calculate the beginning of the current week (UTC).
  const weekStart = new Date();
  const day = weekStart.getUTCDay();

  weekStart.setUTCDate(weekStart.getUTCDate() - ((day + 6) % 7));

  weekStart.setUTCHours(0, 0, 0, 0);

  // Retrieve dashboard data.
  const [
    profileResult,
    userBadgesResult,
    followingResult,
    followersResult,
    workoutsResult,
    weeklyResult,
    trainingResult,
    goalsResult,
    recentResult,
    notificationsResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, avatar_url, verification_status")
      .eq("id", user.id)
      .single(),

    supabase
      .from("user_badges")
      .select("id, badge_type")
      .eq("user_id", user.id),

    supabase
      .from("user_follows")
      .select("id", { count: "exact", head: true })
      .eq("follower_id", user.id),

    supabase
      .from("user_follows")
      .select("id", { count: "exact", head: true })
      .eq("following_id", user.id),

    supabase
      .from("workouts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "completed"),

    supabase
      .from("workouts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "completed")
      .gte("completed_at", weekStart.toISOString()),

    supabase
      .from("workouts")
      .select("duration_seconds")
      .eq("user_id", user.id)
      .eq("status", "completed"),

    supabase
      .from("fitness_goals")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "active"),

    supabase
      .from("workouts")
      .select("id, name, workout_type, duration_seconds, completed_at")
      .eq("user_id", user.id)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(5),

    supabase
      .from("user_notifications")
      .select("id, type, title, message, data, read_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  // Check for database errors.
  const results = [
    profileResult,
    userBadgesResult,
    followingResult,
    workoutsResult,
    followersResult,
    weeklyResult,
    trainingResult,
    goalsResult,
    recentResult,
    notificationsResult,
  ];

  if (results.some((result) => result.error)) {
    console.error(
      "Dashboard query errors:",
      results.map((result) => result.error),
    );

    return (
      <main className='min-h-screen bg-[#070707] p-8 text-white'>
        <div className='mx-auto max-w-xl rounded-2xl border border-red-500/25 bg-red-950/20 p-6'>
          <h1 className='text-2xl font-bold tracking-tight text-white'>
            Unable to load dashboard
          </h1>

          <p className='mt-3 text-sm text-red-300'>
            A database error occurred. Please try again.
          </p>
        </div>
      </main>
    );
  }

  const firstName =
    profileResult.data?.full_name?.trim().split(/\s+/)[0] || "Athlete";
  const avatarPath = profileResult.data?.avatar_url;
  const userBadges = userBadgesResult.data ?? [];
  const followingCount = followingResult.count ?? 0;
  const followersCount = followersResult.count ?? 0;
  const isVerified = profileResult.data?.verification_status === "verified";

  let avatarUrl: string | null = null;

  if (avatarPath) {
    const { data: avatarData } = await supabase.storage
      .from("avatars")
      .createSignedUrl(avatarPath, 60 * 60);

    avatarUrl = avatarData?.signedUrl ?? null;
  }

  const totalSeconds = (trainingResult.data ?? []).reduce(
    (total, workout) => total + (workout.duration_seconds ?? 0),
    0,
  );

  const totalMinutes = Math.floor(totalSeconds / 60);

  const recentWorkouts = recentResult.data ?? [];

  const stats = [
    {
      label: "Total Workouts",
      value: workoutsResult.count ?? 0,
      icon: Dumbbell,
    },
    {
      label: "This Week",
      value: weeklyResult.count ?? 0,
      icon: CalendarDays,
    },
    {
      label: "Training Time",
      value: `${totalMinutes} min`,
      icon: Clock,
    },
    {
      label: "Active Goals",
      value: goalsResult.count ?? 0,
      icon: Target,
    },
  ];

  return (
    <main className='relative min-h-screen overflow-x-clip bg-[#070707] text-white selection:bg-[#A4FF00] selection:text-black'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.035),transparent_68%)]'
      />

      <div className='relative mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-12'>
        {/* Branding */}

        <div className='mb-10 flex items-center justify-between'>
          <div className='flex items-center gap-2.5'>
            <div className='flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] shadow-[0_0_24px_rgba(0,0,0,0.25)]'>
              <Activity
                size={22}
                className='text-[#A4FF00]'
              />
            </div>

            <span className='text-2xl font-extrabold tracking-tight text-white'>
              Syntra
              <span className='text-[#A4FF00] drop-shadow-[0_0_12px_rgba(164,255,0,0.35)]'>
                Fit
              </span>
            </span>
          </div>

          <MemberSearchButton />
        </div>

        {/* Welcome / Profile Header */}

        <section className='mb-8 rounded-2xl border border-white/10 bg-gradient-to-b from-[#1C1C20] to-[#141416] p-4 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] sm:p-5'>
          <div className='flex items-center gap-3 sm:gap-4'>
            {/* Avatar */}

            <Link
              href='/profile'
              aria-label='View your profile'
              className='shrink-0 rounded-full transition hover:scale-105'
            >
              <div className='flex h-[100px] w-[100px] items-center justify-center overflow-hidden rounded-full border-2 border-[#8E8E93]/60 bg-[#1c1c1c] shadow-[0_0_22px_rgba(164,255,0,0.12)] sm:h-[100px] sm:w-[100px]'>
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt='Your profile picture'
                    className='h-full w-full object-cover'
                  />
                ) : (
                  <Activity
                    size={26}
                    className='text-[#A4FF00]'
                  />
                )}
              </div>
            </Link>

            {/* Name and Badges */}

            <div className='min-w-0 flex-1'>
              <div className='flex flex-wrap items-center gap-x-2 gap-y-2'>
                <h1 className='text-xl font-bold tracking-tight text-white sm:text-2xl'>
                  {firstName}
                </h1>

                {userBadges.map((badge) => (
                  <span
                    key={badge.id}
                    title={badge.badge_type === "founder" ? "Founder" : "Team"}
                    className='inline-flex items-center gap-1 rounded-full border border-blue-400/30 bg-blue-500/10 px-2 py-1 text-[10px] font-semibold text-white sm:text-xs'
                  >
                    <ShieldCheck
                      size={13}
                      className='fill-blue-500 text-blue-400'
                    />
                    {badge.badge_type === "founder" ? "Founder" : "Team"}
                  </span>
                ))}

                {isVerified && (
                  <span
                    title='SyntraFit Verified'
                    className='inline-flex items-center gap-1 rounded-full border border-blue-400/30 bg-blue-500/10 px-2 py-1 text-[10px] font-semibold text-white sm:text-xs'
                  >
                    <ShieldCheck
                      size={13}
                      className='fill-blue-500 text-blue-400'
                    />
                    Verified
                  </span>
                )}
              </div>

              <p className='mt-1 text-xs text-zinc-500 sm:text-sm'>
                Train smarter. Become stronger.
              </p>
            </div>

            {/* Notifications and Settings */}

            <div className='flex shrink-0 items-center gap-3 sm:gap-4'>
              <NotificationBell
                initialNotifications={notificationsResult.data ?? []}
              />

              {/* <Link
                href='/profile'
                aria-label='Account settings'
                title='Account settings'
                className='flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-400 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white'
              >
                <Settings size={19} />
              </Link>*/}
            </div>
          </div>

          {/* Social Statistics */}

          <div className='mt-4 flex items-center gap-6 border-t border-white/[0.07] pt-3 pl-[68px] sm:gap-8 sm:pl-20'>
            <Link
              href='/followers'
              className='group flex items-center gap-1.5 text-sm transition hover:text-white'
            >
              <span className='font-bold text-white tabular-nums'>
                {followersCount}
              </span>
              <span className='text-zinc-400 transition group-hover:text-white'>
                Followers
              </span>
            </Link>

            <Link
              href='/following'
              className='group flex items-center gap-1.5 text-sm transition hover:text-white'
            >
              <span className='font-bold text-white tabular-nums'>
                {followingCount}
              </span>
              <span className='text-zinc-400 transition group-hover:text-white'>
                Following
              </span>
            </Link>
          </div>
        </section>

        {/* Featured workout */}
        <section className='relative mb-8 overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#252529] via-[#1C1C20] to-[#141416] p-7 text-black shadow-[0_20px_60px_-15px_rgba(0,0,0,0.75)] sm:p-10'>
          <div
            aria-hidden='true'
            className='pointer-events-none absolute -top-20 -right-12 h-72 w-72 rounded-full bg-white/25 blur-2xl'
          />

          <Zap
            size={230}
            className='pointer-events-none absolute -top-10 -right-10 rotate-12 text-black opacity-[0.12]'
          />

          <div className='relative z-10'>
            <p className='mb-3 inline-block rounded-full bg-black/10 px-3 py-1 text-xs font-extrabold tracking-[0.18em] text-white uppercase'>
              TRAIN SMARTER
            </p>

            <h2 className='max-w-lg text-3xl font-extrabold tracking-tight text-white sm:text-4xl'>
              Build your next workout.
            </h2>

            <p className='mt-3 max-w-md font-medium text-[#8E8E93]'>
              Personalized training designed around your fitness goals,
              experience and equipment.
            </p>

            <Link
              href='/generator'
              className='group mt-6 inline-flex items-center gap-3 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-5 py-3.5 font-semibold text-black shadow-[0_10px_25px_-5px_rgba(164,255,0,0.25)]'
            >
              Generate Workout
              <ArrowRight
                size={18}
                className='transition-transform duration-200 group-hover:translate-x-1'
              />
            </Link>
          </div>
        </section>

        {/* Progress shortcut */}
        <section className='mb-8'>
          <Link
            href='/progress'
            className='group flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-gradient-to-r from-[#252529] via-[#1C1C20] to-[#141416] p-5 transition duration-200 hover:border-white/20 sm:p-6'
          >
            <div className='flex min-w-0 items-center gap-4'>
              <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'>
                <ChartNoAxesCombined
                  size={24}
                  className='text-white'
                />
              </div>

              <div className='min-w-0'>
                <h2 className='font-semibold text-white transition-colors'>
                  Check in on your progress
                </h2>
                <p className='mt-1 text-sm text-zinc-400'>
                  See how your training is paying off.
                </p>
              </div>
            </div>

            <ArrowRight
              size={20}
              className='shrink-0 text-zinc-500 transition duration-200 group-hover:translate-x-1 group-hover:text-[#A4FF00]'
            />
          </Link>
        </section>

        {/* Statistics */}
        <section className='mb-10 grid grid-cols-2 gap-4 lg:grid-cols-4'>
          {stats.map((stat) => (
            <div
              key={stat.label}
              className='group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#1C1C20] to-[#141416] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-white/20 sm:p-6'
            >
              <div
                aria-hidden='true'
                className='pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full bg-white/[0.03] blur-xl transition duration-300 group-hover:bg-white/[0.06]'
              />

              <div className='relative mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
                <stat.icon
                  size={20}
                  className='text-white'
                />
              </div>

              <p className='relative text-2xl font-extrabold tracking-tight text-white tabular-nums sm:text-3xl'>
                {stat.value}
              </p>

              <p className='relative mt-2 text-sm font-medium text-zinc-400'>
                {stat.label}
              </p>
            </div>
          ))}
        </section>

        {/* Community */}
        {/* <section className='mb-10'>
          <div className='mb-4'>
            <h2 className='text-lg font-semibold text-white'>Community</h2>
            <p className='mt-1 text-sm text-zinc-400'>
              Connect with other SyntraFit members.
            </p>
          </div>

          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
            <Link
              href='/members'
              className='group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-gradient-to-b from-[#1C1C20] to-[#141416] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-white/20'
            >
              <div className='flex items-center gap-3'>
                <div className='flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]'>
                  <Users
                    size={22}
                    className='text-white'
                  />
                </div>
                <div>
                  <h3 className='font-semibold text-white'>Find Members</h3>
                  <p className='mt-1 text-xs text-zinc-400'>
                    Discover athletes
                  </p>
                </div>
              </div>
              <ArrowRight
                size={18}
                className='text-zinc-500 transition group-hover:translate-x-1 group-hover:text-[#A4FF00]'
              />
            </Link>

            <Link
              href='/following'
              className='group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-gradient-to-b from-[#1C1C20] to-[#141416] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-white/20'
            >
              <div className='flex items-center gap-3'>
                <div className='flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]'>
                  <UserRound
                    size={22}
                    className='text-white'
                  />
                </div>
                <div>
                  <h3 className='font-semibold text-white'>Following</h3>
                  <p className='mt-1 text-xs text-zinc-400'>
                    {followingCount} members
                  </p>
                </div>
              </div>
            </Link>

            <div className='flex items-center gap-3 rounded-2xl border border-white/10 bg-gradient-to-b from-[#1C1C20] to-[#141416] p-5 opacity-70'>
              <div className='flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]'>
                <UserPlus
                  size={22}
                  className='text-white'
                />
              </div>
              <div>
                <h3 className='font-semibold text-white'>Followers</h3>
                <p className='mt-1 text-xs text-zinc-400'>Coming soon</p>
              </div>
            </div>

            <div className='flex items-center gap-3 rounded-2xl border border-white/10 bg-gradient-to-b from-[#1C1C20] to-[#141416] p-5 opacity-70'>
              <div className='flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]'>
                <Activity
                  size={22}
                  className='text-white'
                />
              </div>
              <div>
                <h3 className='font-semibold text-white'>Activity Feed</h3>
                <p className='mt-1 text-xs text-zinc-400'>Coming soon</p>
              </div>
            </div>
          </div>
        </section> */}

        {/* Recent workouts */}
        <section>
          <h2 className='mb-5 text-2xl font-bold tracking-tight text-white'>
            Recent Workouts
          </h2>

          {recentWorkouts.length === 0 ? (
            <div className='rounded-2xl border border-dashed border-white/15 bg-gradient-to-b from-[#1C1C20] to-[#141416] px-6 py-12 text-center'>
              <div className='mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]'>
                <Dumbbell
                  size={28}
                  className='text-white'
                />
              </div>

              <h3 className='text-lg font-semibold text-white'>
                No workouts yet
              </h3>

              <p className='mx-auto mt-2 max-w-md text-sm text-zinc-400'>
                Complete your first workout to begin tracking your progress.
              </p>
            </div>
          ) : (
            <div className='space-y-3'>
              {recentWorkouts.map((workout) => (
                <div
                  key={workout.id}
                  className='group flex items-center gap-4 rounded-2xl border border-white/10 bg-gradient-to-r from-[#1C1C20] to-[#141416] p-5 shadow-[0_10px_24px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:border-white/20'
                >
                  <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'>
                    <Dumbbell
                      size={22}
                      className='text-white'
                    />
                  </div>

                  <div className='min-w-0 flex-1'>
                    <h3 className='truncate font-semibold text-white transition-colors group-hover:text-[#A4FF00]'>
                      {workout.name}
                    </h3>

                    <p className='mt-1 text-sm text-zinc-400 tabular-nums'>
                      {workout.workout_type || "Workout"}
                      {" · "}
                      {Math.floor((workout.duration_seconds ?? 0) / 60)} min
                    </p>
                  </div>

                  <span className='shrink-0 rounded-full border border-[#A4FF00]/30 bg-[#A4FF00]/10 px-3 py-1 text-xs font-semibold tracking-wide text-[#A4FF00]'>
                    Completed
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
