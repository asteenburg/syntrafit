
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

