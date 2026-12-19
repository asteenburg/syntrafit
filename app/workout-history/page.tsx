
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Clock,
  Layers,
  Loader2,
  AlertCircle,
  Trophy,
  CalendarRange,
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
  "relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 sm:p-6";

export default function WorkoutHistoryPage() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [view, setView] = useState<"month" | "week">("month");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [displayDate, setDisplayDate] = useState(new Date());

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
        if (!user) throw new Error("User not authenticated.");

        const { data, error: workoutError } = await supabase
          .from("workouts")
          .select(`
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
          `)
          .eq("user_id", user.id)
          .eq("status", "completed")
          .order("completed_at", { ascending: false });

        if (workoutError) throw workoutError;

        setWorkouts((data ?? []) as Workout[]);
      } catch (err) {
        const message =
          err && typeof err === "object" && "message" in err
            ? String(err.message)
            : "Unable to load workout history.";

        setError(message);
      } finally {
        setLoading(false);
      }
    }


    loadWorkouts();
  }, []);

  
  const workoutsByDate = workouts.reduce<Record<string, Workout[]>>(
    (groups, workout) => {
      if (!workout.completed_at) return groups;

      const date = new Date(workout.completed_at);
      const dateKey = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(workout);

      return groups;
    },
    {},
  );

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
    const nextDate = new Date(displayDate);

    if (view === "month") {
      nextDate.setMonth(nextDate.getMonth() + direction);
    } else {
      nextDate.setDate(nextDate.getDate() + direction * 7);
    }

    setDisplayDate(nextDate);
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

  const calendarDays =
    view === "month"
      ? getMonthDays(displayDate)
      : getWeekDays(displayDate);

  const selectedWorkouts = workoutsByDate[getDateKey(selectedDate)] ?? [];
  
  return (
    <div className="min-h-screen bg-[#070807] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
  <div className="flex items-center gap-3">
    <Link
      href="/workouts"
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 transition hover:bg-white/[0.08] hover:text-white"
    >
      <ArrowLeft size={18} />
    </Link>

    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Workout History
      </h1>
      <p className="mt-1 text-sm text-white/45">
        Your training activity at a glance.
      </p>
    </div>
  </div>
</div>
<div className={cardClass}>
  <div className="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h2 className="text-lg font-semibold">
        {formatMonthYear(displayDate)}
      </h2>
      <p className="mt-1 text-sm text-white/45">
        Select a day to view your completed workouts.
      </p>
    </div>

    <div className="flex items-center gap-2">
      <button
        onClick={() => navigateCalendar(-1)}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 transition hover:bg-white/[0.08]"
        aria-label="Previous period"
      >
        <ChevronLeft size={18} />
      </button>

      <button
        onClick={() => {
          const today = new Date();
          setDisplayDate(today);
          setSelectedDate(today);
        }}
        className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-white/70 transition hover:bg-white/[0.08]"
      >
        Today
      </button>

      <button
        onClick={() => navigateCalendar(1)}
        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 transition hover:bg-white/[0.08]"
        aria-label="Next period"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  </div>
</div>
    </div>
  );
}
