"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft,
  Dumbbell,
  Clock,
  Layers,
  Loader2,
  AlertCircle,
  Trophy,
} from "lucide-react";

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

  useEffect(() => {
    async function loadWorkouts() {
      setLoading(true);
      setError("");

      const supabase = createClient();

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("User not authenticated.");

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

  return (
    <div className='min-h-screen bg-[#070807] px-4 py-8 text-white sm:px-6 lg:px-8'>
      <div className='mx-auto max-w-6xl space-y-8'>
        <div className='flex items-center gap-3'>
          <Link
            href='/workouts'
            className='flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 transition hover:bg-white/[0.08] hover:text-white'
          >
            <ArrowLeft size={18} />
          </Link>

          <div>
            <h1 className='text-2xl font-bold tracking-tight sm:text-3xl'>
              Workout History
            </h1>
            <p className='mt-1 text-sm text-white/45'>
              Your training activity at a glance.
            </p>
          </div>
        </div>

        {loading && (
          <div className='flex items-center justify-center gap-3 py-16 text-white/50'>
            <Loader2
              className='animate-spin'
              size={20}
            />
            <span>Loading workout history...</span>
          </div>
        )}

        {error && (
          <div className='flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-5 text-red-300'>
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && workouts.length === 0 && (
          <div className={cardClass}>
            <div className='py-12 text-center'>
              <Dumbbell
                className='mx-auto mb-4 text-white/30'
                size={32}
              />
              <h2 className='text-lg font-semibold'>
                No completed workouts yet
              </h2>
              <p className='mt-2 text-sm text-white/45'>
                Your completed workouts will appear here.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
