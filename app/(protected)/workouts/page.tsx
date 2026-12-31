"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  Activity,
  Bookmark,
  CheckCircle2,
  Dumbbell,
  Clock,
  Layers,
  Loader2,
  AlertCircle,
  ArrowRight,
  Zap,
  Trophy,
  Target,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Check,
  X,
  ChevronDown,
} from "lucide-react";

const supabase = createClient();

interface Workout {
  id: string;
  name: string;
  status: string;
  source: string;
  workout_type: string | null;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  created_at: string;
  workout_exercises: {
    id: string;
    workout_sets: {
      id: string;
      is_completed: boolean;
    }[];
  }[];
}

const cardClass =
  "relative overflow-hidden rounded-2xl border border-white/15 bg-[#141416] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 sm:p-6";

export default function WorkoutsPage() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSelectedWorkoutsExpanded, setIsSelectedWorkoutsExpanded] =
    useState(false);

  const [workoutPRCounts, setWorkoutPRCounts] = useState<
    Record<string, number>
  >({});

  const [calendarView, setCalendarView] = useState<"month" | "week">("month");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [displayDate, setDisplayDate] = useState(new Date());
  const [renamingWorkoutId, setRenamingWorkoutId] = useState<string | null>(
    null,
  );
  const [workoutNameDraft, setWorkoutNameDraft] = useState("");
  const [savingRename, setSavingRename] = useState(false);
  const [renameError, setRenameError] = useState("");

  useEffect(() => {
    async function loadWorkouts() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          throw new Error("User not authenticated.");
        }

        console.log("Authenticated user ID:", user.id);
        const { data, error: workoutError } = await supabase
          .from("workouts")
          .select(
            `
            id,
            name,
            status,
            source,
            workout_type,
            started_at,
            completed_at,
            duration_seconds,
            created_at,
            workout_exercises (
              id,
              workout_sets (
                id,
                is_completed
              )
            )
          `,
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (workoutError) throw workoutError;

        console.log("Workout query results:", data);
        setWorkouts((data ?? []) as Workout[]);
        // Retrieve historical personal record achievements.
        const { data: historicalRecords, error: recordsError } =
          await supabase.rpc("get_historical_personal_records");
        console.log("Historical PR lookup:", { recordsError });

        if (recordsError) {
          console.error("Unable to load historical PRs:", recordsError);
          setWorkoutPRCounts({});
        } else {
          const prCounts: Record<string, number> = {};

          for (const record of historicalRecords ?? []) {
            prCounts[record.workout_id] =
              (prCounts[record.workout_id] ?? 0) + 1;
          }

          setWorkoutPRCounts(prCounts);

          console.log("PR counts by workout:", prCounts);
        }
      } catch (err) {
        const message =
          err && typeof err === "object" && "message" in err
            ? String(err.message)
            : "Unable to load workouts.";

        setError(message);
      } finally {
        setLoading(false);
      }
    }

    loadWorkouts();
  }, []);

  function startRename(workout: Workout) {
    setRenamingWorkoutId(workout.id);
    setWorkoutNameDraft(workout.name);
    setRenameError("");
  }

  async function saveWorkoutName(workout: Workout) {
    const newName = workoutNameDraft.trim();

    if (!newName) {
      setRenameError("Workout name cannot be empty.");
      return;
    }

    if (newName.length > 60) {
      setRenameError("Workout name cannot exceed 60 characters.");
      return;
    }

    setSavingRename(true);
    setRenameError("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("User not authenticated.");

      const { error: updateError } = await supabase
        .from("workouts")
        .update({ name: newName })
        .eq("id", workout.id)
        .eq("user_id", user.id);

      if (updateError) throw updateError;

      setWorkouts((current) =>
        current.map((item) =>
          item.id === workout.id ? { ...item, name: newName } : item,
        ),
      );

      setRenamingWorkoutId(null);
      setWorkoutNameDraft("");
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to rename workout.";

      setRenameError(message);
    } finally {
      setSavingRename(false);
    }
  }
  const activeWorkouts = workouts.filter(
    (workout) => workout.status === "in_progress",
  );

  const savedWorkouts = workouts.filter(
    (workout) => workout.status === "planned",
  );
  const cancelledWorkouts = workouts.filter(
    (workout) => workout.status === "cancelled",
  );

  const completedWorkouts = workouts
    .filter((workout) => workout.status === "completed")
    .sort(
      (a, b) =>
        new Date(b.completed_at ?? b.created_at).getTime() -
        new Date(a.completed_at ?? a.created_at).getTime(),
    );
  const workoutsByDate = completedWorkouts.reduce<Record<string, Workout[]>>(
    (groups, workout) => {
      if (!workout.completed_at) return groups;

      const dateKey = getDateKey(new Date(workout.completed_at));

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }

      groups[dateKey].push(workout);

      return groups;
    },
    {},
  );

  const calendarDays =
    calendarView === "month"
      ? getMonthDays(displayDate)
      : getWeekDays(displayDate);

  const selectedWorkouts = workoutsByDate[getDateKey(selectedDate)] ?? [];

  function getDateKey(date: Date) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  }

  function getMonthDays(date: Date) {
    const year = date.getFullYear();
    const month = date.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days: (Date | null)[] = [
      ...Array(firstDay).fill(null),
      ...Array.from(
        { length: daysInMonth },
        (_, index) => new Date(year, month, index + 1),
      ),
    ];

    while (days.length % 7 !== 0) {
      days.push(null);
    }

    return days;
  }

  function getWeekDays(date: Date) {
    const start = new Date(date);
    start.setDate(start.getDate() - start.getDay());

    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(start);
      day.setDate(start.getDate() + index);
      return day;
    });
  }

  function navigateCalendar(direction: number) {
    if (calendarView === "month") {
      setDisplayDate(
        new Date(
          displayDate.getFullYear(),
          displayDate.getMonth() + direction,
          1,
        ),
      );
    } else {
      const nextDate = new Date(displayDate);
      nextDate.setDate(nextDate.getDate() + direction * 7);
      setDisplayDate(nextDate);
    }
  }

  function formatMonthYear(date: Date) {
    return date.toLocaleDateString("en-CA", {
      month: "long",
      year: "numeric",
    });
  }

  function formatSelectedDate(date: Date) {
    return date.toLocaleDateString("en-CA", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  function getWorkoutStats(workout: Workout) {
    const exerciseCount = workout.workout_exercises.length;

    const totalSets = workout.workout_exercises.reduce(
      (total, exercise) => total + exercise.workout_sets.length,
      0,
    );

    const completedSets = workout.workout_exercises.reduce(
      (total, exercise) =>
        total + exercise.workout_sets.filter((set) => set.is_completed).length,
      0,
    );

    const progress =
      totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;

    return {
      exerciseCount,
      totalSets,
      completedSets,
      progress,
    };
  }

  function formatDate(value: string | null) {
    if (!value) return "—";

    const date = new Date(value);

    const formattedDate = date.toLocaleDateString("en-CA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const formattedTime = date.toLocaleTimeString("en-CA", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    return `${formattedDate} at ${formattedTime.toUpperCase()}`;
  }

  function getWorkoutTimestamp(workout: Workout) {
    switch (workout.status) {
      case "completed":
        return workout.completed_at
          ? `Completed ${formatDate(workout.completed_at)}`
          : "Completion time unavailable";

      case "in_progress":
        return workout.started_at
          ? `Started ${formatDate(workout.started_at)}`
          : "Start time unavailable";

      case "planned":
        return `Saved ${formatDate(workout.created_at)}`;

      case "cancelled":
        return `Created ${formatDate(workout.created_at)}`;

      default:
        return formatDate(workout.created_at);
    }
  }

  function formatDuration(seconds: number | null) {
    if (seconds === null) return "—";

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }

    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }

    return `${remainingSeconds}s`;
  }

  function formatLabel(value: string) {
    return value
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function renderWorkoutCard(workout: Workout) {
    const stats = getWorkoutStats(workout);

    const isActive = workout.status === "in_progress";
    const isCompleted = workout.status === "completed";
    const prCount = workoutPRCounts[workout.id] ?? 0;

    return (
      <article
        key={workout.id}
        className={`${cardClass} group ${
          isActive
            ? "border-white/30 bg-gradient-to-b from-white/[0.06] to-[#141416]"
            : "hover:-translate-y-0.5 hover:border-white/25"
        }`}
      >
        {/* WORKOUT HEADER */}

        <div className='flex items-start justify-between gap-3'>
          <div className='flex min-w-0 items-start gap-3'>
            <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition duration-200 group-hover:border-white/30 group-hover:bg-white/[0.06]'>
              <Dumbbell
                size={22}
                className='text-white'
              />
            </div>

            <div className='min-w-0'>
              {renamingWorkoutId === workout.id ? (
                <div className='space-y-2'>
                  <input
                    type='text'
                    value={workoutNameDraft}
                    onChange={(e) => setWorkoutNameDraft(e.target.value)}
                    maxLength={60}
                    autoFocus
                    className='w-full rounded-lg border border-white/20 bg-[#1C1C20] px-3 py-2 text-sm font-semibold text-white outline-none focus:border-white/40'
                    placeholder='Workout name'
                  />

                  <div className='flex items-center gap-2'>
                    <button
                      type='button'
                      onClick={() => saveWorkoutName(workout)}
                      disabled={savingRename}
                      className='flex items-center gap-1.5 rounded-lg bg-white/[0.10] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/[0.16] disabled:opacity-50'
                    >
                      <Check size={14} />
                      {savingRename ? "Saving..." : "Save"}
                    </button>

                    <button
                      type='button'
                      onClick={() => {
                        setRenamingWorkoutId(null);
                        setWorkoutNameDraft("");
                        setRenameError("");
                      }}
                      disabled={savingRename}
                      className='flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold text-[#8E8E93] transition hover:text-white'
                    >
                      <X size={14} />
                      Cancel
                    </button>
                  </div>

                  {renameError && (
                    <p className='text-xs text-red-400'>{renameError}</p>
                  )}
                </div>
              ) : (
                <>
                  <div className='flex items-center gap-2'>
                    <h3 className='truncate font-bold text-white transition-colors group-hover:text-white'>
                      {workout.name}
                    </h3>

                    {(workout.status === "planned" ||
                      workout.status === "completed") && (
                      <button
                        type='button'
                        onClick={() => startRename(workout)}
                        aria-label='Rename workout'
                        title='Rename workout'
                        className='shrink-0 rounded-lg p-1.5 text-[#8E8E93] transition hover:bg-white/[0.08] hover:text-white'
                      >
                        <Pencil size={14} />
                      </button>
                    )}
                  </div>
                </>
              )}

              <p className='mt-1 text-xs font-medium text-[#8E8E93]'>
                {formatLabel(workout.source)}
              </p>

              <p className='mt-1 text-xs text-[#8E8E93] tabular-nums'>
                {getWorkoutTimestamp(workout)}
              </p>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
              isCompleted
                ? "border-[#A4FF00]/30 bg-[#A4FF00]/10 text-[#A4FF00]"
                : isActive
                  ? "border-white/20 bg-white/[0.06] text-white"
                  : "border-white/10 bg-white/[0.04] text-[#8E8E93]"
            }`}
          >
            {formatLabel(workout.status)}
          </span>
        </div>

        {/* PERSONAL RECORD ACHIEVEMENTS */}

        {isCompleted && prCount > 0 && (
          <div className='mt-4'>
            <span className='inline-flex items-center gap-1.5 rounded-full border border-[#FFD60A]/35 bg-gradient-to-r from-[#FFD60A]/20 to-[#FF9F0A]/10 px-3 py-1.5 text-xs font-bold text-[#FFD60A] shadow-[0_0_18px_-6px_rgba(255,159,10,0.35)]'>
              <Trophy size={14} />
              {prCount === 1 ? "New PR" : `${prCount} New PRs`}
            </span>
          </div>
        )}

        {/* WORKOUT STATISTICS */}

        <div className='mt-5 grid grid-cols-3 gap-2'>
          <div className='rounded-xl border border-white/[0.07] bg-[#1C1C20] p-3'>
            <Dumbbell
              size={16}
              className='mb-2 text-white'
            />

            <p className='font-extrabold text-white tabular-nums'>
              {stats.exerciseCount}
            </p>

            <p className='text-xs text-[#8E8E93]'>Exercises</p>
          </div>

          <div className='rounded-xl border border-white/[0.07] bg-[#1C1C20] p-3'>
            <Layers
              size={16}
              className='mb-2 text-white'
            />

            <p className='font-extrabold text-white tabular-nums'>
              {stats.completedSets}/{stats.totalSets}
            </p>

            <p className='text-xs text-[#8E8E93]'>Sets</p>
          </div>

          <div className='rounded-xl border border-white/[0.07] bg-[#1C1C20] p-3'>
            <Clock
              size={16}
              className='mb-2 text-white'
            />

            <p className='font-extrabold text-white tabular-nums'>
              {formatDuration(workout.duration_seconds)}
            </p>

            <p className='text-xs text-[#8E8E93]'>Duration</p>
          </div>
        </div>

        {/* WORKOUT PROGRESS */}

        {(isActive || isCompleted) && (
          <div className='mt-5'>
            <div className='mb-2 flex justify-between text-xs'>
              <span className='font-medium text-[#8E8E93]'>Sets completed</span>

              <span className='font-bold text-[#A4FF00] tabular-nums'>
                {stats.progress}%
              </span>
            </div>

            <div className='h-2 overflow-hidden rounded-full border border-white/[0.05] bg-black/50'>
              <div
                className='h-full rounded-full bg-gradient-to-r from-[#8CE800] to-[#A4FF00] shadow-[0_0_12px_rgba(164,255,0,0.35)] transition-all duration-300'
                style={{ width: `${stats.progress}%` }}
              />
            </div>
          </div>
        )}

        {/* WORKOUT ACTION */}

        <Link
          href={`/workouts/${workout.id}`}
          className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition duration-150 ${
            isActive
              ? "border border-white/20 bg-white/[0.06] text-white hover:bg-white/[0.10]"
              : isCompleted
                ? "border border-[#A4FF00]/30 bg-[#A4FF00]/10 text-[#A4FF00]"
                : "border border-white/10 bg-white/[0.04] text-[#8E8E93] hover:border-white/20 hover:text-white"
          }`}
        >
          {isActive ? "Resume Workout" : "View Workout"}

          <ArrowRight
            size={16}
            className='transition-transform duration-150 group-hover:translate-x-0.5'
          />
        </Link>
      </article>
    );
  }

  if (loading) {
    return (
      <div className='flex min-h-[70vh] items-center justify-center'>
        <div className='flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.05]'>
          <Loader2
            size={30}
            className='animate-spin text-white'
          />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <main className='mx-auto max-w-6xl px-4 py-10 text-white'>
        <div className='flex items-center gap-3 rounded-xl border border-red-500/30 bg-gradient-to-r from-red-950/50 to-red-950/20 p-4 text-sm text-red-300 shadow-[0_10px_24px_-14px_rgba(239,68,68,0.45)]'>
          <AlertCircle
            size={20}
            className='shrink-0 text-red-400'
          />
          {error}
        </div>
      </main>
    );
  }

  return (
    <main className='relative mx-auto max-w-6xl px-4 py-8 text-white selection:bg-white selection:text-black sm:px-8 lg:py-10'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.06),transparent_68%)]'
      />

      {/* PAGE HEADER */}

      <div className='mb-8 flex flex-wrap items-center justify-between gap-4'>
        <div>
          <p className='mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#8E8E93] uppercase'>
            <span className='h-1.5 w-1.5 rounded-full bg-[#A4FF00]' />
            Training
          </p>

          <h1 className='bg-gradient-to-r from-white via-white to-[#8E8E93] bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl'>
            My Workouts
          </h1>

          <p className='mt-2 text-sm text-[#8E8E93]'>
            Manage your training and review your performance.
          </p>
        </div>

        <Link
          href='/generator'
          className='flex items-center gap-2 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-5 py-3 text-sm font-extrabold text-black transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-8px_rgba(164,255,0,0.58)]'
        >
          <Zap size={18} />
          Generate Workout
        </Link>
      </div>

      <Link
        href='/goals'
        className='group mb-8 flex items-center justify-between gap-4 rounded-2xl border border-white/15 bg-gradient-to-r from-[#252529] via-[#1C1C20] to-[#141416] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-white/25 sm:p-5'
      >
        <div className='flex items-center gap-4'>
          <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.05] text-white'>
            <Target size={22} />
          </div>

          <div>
            <h2 className='font-semibold text-white transition-colors group-hover:text-white'>
              Set Your Fitness Goals
            </h2>
            <p className='mt-1 text-xs text-[#8E8E93] sm:text-sm'>
              Set targets, track progress and stay motivated.
            </p>
          </div>
        </div>

        <ArrowRight
          size={20}
          className='shrink-0 text-[#8E8E93] transition duration-200 group-hover:translate-x-1'
        />
      </Link>

      {/* SUMMARY STATISTICS */}

      <div className='mb-10 grid grid-cols-3 gap-3'>
        <div
          className={`${cardClass} hover:-translate-y-0.5 hover:border-white/25`}
        >
          <div className='mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04]'>
            <Activity
              size={20}
              className='text-white'
            />
          </div>

          <p className='text-3xl font-extrabold text-white tabular-nums'>
            {activeWorkouts.length}
          </p>

          <p className='mt-1 text-xs font-medium text-[#8E8E93]'>Active</p>
        </div>

        <div
          className={`${cardClass} hover:-translate-y-0.5 hover:border-white/25`}
        >
          <div className='mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04]'>
            <Bookmark
              size={20}
              className='text-white'
            />
          </div>

          <p className='text-3xl font-extrabold text-white tabular-nums'>
            {savedWorkouts.length}
          </p>

          <p className='mt-1 text-xs font-medium text-[#8E8E93]'>Saved</p>
        </div>

        <div
          className={`${cardClass} hover:-translate-y-0.5 hover:border-white/25`}
        >
          <div className='mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#A4FF00]/20 bg-[#A4FF00]/10'>
            <CheckCircle2
              size={20}
              className='text-[#A4FF00]'
            />
          </div>

          <p className='text-3xl font-extrabold text-white tabular-nums'>
            {completedWorkouts.length}
          </p>

          <p className='mt-1 text-xs font-medium text-[#8E8E93]'>Completed</p>
        </div>
      </div>

      {/* ACTIVE WORKOUTS */}

      <section className='mb-10'>
        <div className='mb-4 flex items-center gap-2.5'>
          <div className='flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04]'>
            <Activity
              size={17}
              className='text-white'
            />
          </div>

          <h2 className='text-xl font-bold tracking-tight text-white'>
            Active Workouts
          </h2>
        </div>

        {activeWorkouts.length > 0 ? (
          <div className='grid gap-4 xl:grid-cols-2'>
            {activeWorkouts.map(renderWorkoutCard)}
          </div>
        ) : (
          <div className={cardClass}>
            <p className='text-sm text-[#8E8E93]'>
              You have no active workouts.
            </p>
          </div>
        )}
      </section>

      {/* SAVED WORKOUTS */}

      <section className='mb-10'>
        <div className='mb-4 flex items-center gap-2.5'>
          <div className='flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/[0.04]'>
            <Bookmark
              size={17}
              className='text-white'
            />
          </div>

          <h2 className='text-xl font-bold tracking-tight text-white'>
            Saved Workouts
          </h2>
        </div>

        {savedWorkouts.length > 0 ? (
          <div className='grid gap-4 xl:grid-cols-2'>
            {savedWorkouts.map(renderWorkoutCard)}
          </div>
        ) : (
          <div className={cardClass}>
            <p className='text-sm text-[#8E8E93]'>
              You have no saved workouts.
            </p>
          </div>
        )}
      </section>

      {/* COMPLETED WORKOUT HISTORY */}

      <section className='mb-10'>
        <div className='mb-4 flex items-center gap-2.5'>
          <div className='flex h-8 w-8 items-center justify-center rounded-lg border border-[#A4FF00]/25 bg-[#A4FF00]/10'>
            <CheckCircle2
              size={17}
              className='text-[#A4FF00]'
            />
          </div>

          <h2 className='text-xl font-bold tracking-tight text-white'>
            Workout History
          </h2>
        </div>

        {completedWorkouts.length > 0 ? (
          <div className={cardClass}>
            {/* CALENDAR HEADER */}

            <div className='mb-6 flex flex-wrap items-center justify-between gap-4'>
              <div className='flex items-center gap-3'>
                <button
                  type='button'
                  onClick={() => navigateCalendar(-1)}
                  className='flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#8E8E93] transition hover:border-white/25 hover:text-white'
                  aria-label='Previous month or week'
                >
                  <ChevronLeft size={18} />
                </button>

                <h3 className='min-w-[150px] text-lg font-bold text-white'>
                  {formatMonthYear(displayDate)}
                </h3>

                <button
                  type='button'
                  onClick={() => navigateCalendar(1)}
                  className='flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#8E8E93] transition hover:border-white/25 hover:text-white'
                  aria-label='Next month or week'
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className='flex items-center gap-2'>
                <button
                  type='button'
                  onClick={() => {
                    setDisplayDate(new Date());
                    setSelectedDate(new Date());
                    setIsSelectedWorkoutsExpanded(false);
                  }}
                  className='rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-[#8E8E93] transition hover:border-white/25 hover:text-white'
                >
                  Today
                </button>

                <div className='flex items-center gap-1 rounded-xl border border-white/10 bg-black/20 p-1'>
                  <button
                    type='button'
                    onClick={() => setCalendarView("month")}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                      calendarView === "month"
                        ? "bg-white/[0.12] text-white"
                        : "text-[#8E8E93] hover:text-white"
                    }`}
                    aria-label='Month view'
                    title='Month view'
                  >
                    <CalendarDays size={18} />
                  </button>

                  <button
                    type='button'
                    onClick={() => setCalendarView("week")}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                      calendarView === "week"
                        ? "bg-white/[0.12] text-white"
                        : "text-[#8E8E93] hover:text-white"
                    }`}
                    aria-label='Week view'
                    title='Week view'
                  >
                    <CalendarRange size={18} />
                  </button>
                </div>
              </div>
            </div>

            {/* CALENDAR GRID */}

            <div className='grid grid-cols-7 gap-1 sm:gap-2'>
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div
                  key={day}
                  className='py-2 text-center text-[10px] font-bold tracking-wider text-[#8E8E93] uppercase sm:text-xs'
                >
                  {day}
                </div>
              ))}

              {calendarDays.map((day, index) => {
                if (!day) {
                  return <div key={`empty-${index}`} />;
                }

                const dateKey = getDateKey(day);
                const dayWorkouts = workoutsByDate[dateKey] ?? [];
                const isSelected = getDateKey(selectedDate) === dateKey;
                const isToday = getDateKey(new Date()) === dateKey;

                return (
                  <button
                    key={dateKey}
                    type='button'
                    onClick={() => {
                      setSelectedDate(day);
                      setIsSelectedWorkoutsExpanded(false);
                    }}
                    className={`relative flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl border transition sm:min-h-[68px] ${
                      isSelected
                        ? "border-white/50 bg-white/[0.10] text-white"
                        : dayWorkouts.length > 0
                          ? "border-[#A4FF00]/20 bg-[#A4FF00]/[0.04] text-white hover:border-[#A4FF00]/50"
                          : "border-transparent bg-white/[0.02] text-[#8E8E93] hover:border-white/10 hover:bg-white/[0.05]"
                    }`}
                  >
                    <span
                      className={`text-sm font-semibold tabular-nums sm:text-base ${
                        isToday && !isSelected ? "text-white" : ""
                      }`}
                    >
                      {day.getDate()}
                    </span>

                    {dayWorkouts.length > 0 && (
                      <span className='flex items-center gap-1'>
                        <span className='h-1.5 w-1.5 rounded-full bg-[#A4FF00]' />
                        <span className='text-[9px] font-bold text-[#A4FF00]'>
                          {dayWorkouts.length}
                        </span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* SELECTED DATE WORKOUTS */}

            <div className='mt-7 border-t border-white/10 pt-6'>
              {selectedWorkouts.length > 0 ? (
                <>
                  <button
                    type='button'
                    onClick={() =>
                      setIsSelectedWorkoutsExpanded((previous) => !previous)
                    }
                    className='flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-[#1C1C20] p-4 text-left transition hover:border-white/20'
                    aria-expanded={isSelectedWorkoutsExpanded}
                  >
                    <div>
                      <h3 className='font-bold text-white'>
                        {formatSelectedDate(selectedDate)}
                      </h3>

                      <p className='mt-1 text-xs font-medium text-[#8E8E93]'>
                        {selectedWorkouts.length}{" "}
                        {selectedWorkouts.length === 1 ? "workout" : "workouts"}
                      </p>
                    </div>

                    <ChevronDown
                      size={20}
                      className={`text-[#8E8E93] transition-transform duration-200 ${
                        isSelectedWorkoutsExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isSelectedWorkoutsExpanded && (
                    <div className='mt-4 grid gap-4 xl:grid-cols-2'>
                      {selectedWorkouts.map(renderWorkoutCard)}
                    </div>
                  )}
                </>
              ) : (
                <div className='rounded-xl border border-white/[0.08] bg-[#1C1C20] p-5 text-center'>
                  <p className='text-sm font-medium text-[#8E8E93]'>
                    No Workouts To Display For The Selected Date
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className={cardClass}>
            <p className='text-sm text-[#8E8E93]'>
              Your completed workouts will appear here.
            </p>
          </div>
        )}
      </section>

      {/* CANCELLED WORKOUTS */}
      <section className='mt-10'>
        <div className='mb-4 flex items-center gap-3'>
          <div className='flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10'>
            <AlertCircle
              size={18}
              className='text-red-400'
            />
          </div>

          <h2 className='text-xl font-semibold tracking-tight text-white'>
            Cancelled Workouts
          </h2>

          <span className='rounded-full border border-red-500/25 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400 tabular-nums'>
            {cancelledWorkouts.length}
          </span>
        </div>

        {cancelledWorkouts.length > 0 ? (
          <div className='grid gap-4 xl:grid-cols-2'>
            {cancelledWorkouts.map(renderWorkoutCard)}
          </div>
        ) : (
          <div className={cardClass}>
            <p className='text-sm text-[#8E8E93]'>
              You have no cancelled workouts.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
