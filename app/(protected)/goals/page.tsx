"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Target,
  Trophy,
  CircleCheck,
  CalendarDays,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

interface FitnessGoal {
  id: string;
  user_id: string;
  title: string;
  goal_type: string;
  start_value: number | null;
  target_value: number | null;
  current_value: number | null;
  unit: string | null;
  target_date: string | null;
  status: "active" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingGoalId, setUpdatingGoalId] = useState<string | null>(null);
  const [progressValue, setProgressValue] = useState("");
  const [progressError, setProgressError] = useState("");
  const [formError, setFormError] = useState("");

  const [title, setTitle] = useState("");
  const [goalType, setGoalType] = useState("weight");
  const [targetValue, setTargetValue] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [unit, setUnit] = useState("");
  const [targetDate, setTargetDate] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadGoals() {
      try {
        const supabase = createClient();

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("User not authenticated.");

        const { data, error: goalsError } = await supabase
          .from("fitness_goals")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (goalsError) throw goalsError;

        if (!cancelled) {
          setGoals(data ?? []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load your goals.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadGoals();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreateGoal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    if (!title.trim()) {
      setFormError("Please enter a goal title.");
      return;
    }

    if (targetValue && Number(targetValue) <= 0) {
      setFormError("Target value must be greater than zero.");
      return;
    }

    if (currentValue && Number(currentValue) < 0) {
      setFormError("Current value cannot be negative.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("User not authenticated.");

      const { data, error: insertError } = await supabase
        .from("fitness_goals")
        .insert({
          user_id: user.id,
          title: title.trim(),
          goal_type: goalType,
          target_value: targetValue ? Number(targetValue) : null,
          start_value: currentValue ? Number(currentValue) : null,
          current_value: currentValue ? Number(currentValue) : 0,
          unit: unit || null,
          target_date: targetDate || null,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      setGoals((previous) => [data, ...previous]);
      setTitle("");
      setGoalType("weight");
      setTargetValue("");
      setCurrentValue("");
      setUnit("");
      setTargetDate("");
      setShowCreateForm(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to create your goal.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateProgress(goal: FitnessGoal) {
    setProgressError("");

    const newValue = Number(progressValue);

    if (!progressValue.trim() || !Number.isFinite(newValue) || newValue < 0) {
      setProgressError("Please enter a valid progress value.");
      return;
    }

    setSaving(true);

    try {
      const supabase = createClient();

      const reachedTarget =
        goal.start_value !== null &&
        goal.target_value !== null &&
        goal.start_value !== goal.target_value &&
        ((goal.target_value > goal.start_value &&
          newValue >= goal.target_value) ||
          (goal.target_value < goal.start_value &&
            newValue <= goal.target_value));

      const { data, error: updateError } = await supabase
        .from("fitness_goals")
        .update({
          current_value: newValue,
          status: reachedTarget ? "completed" : "active",
        })
        .eq("id", goal.id)
        .select()
        .single();

      if (updateError) throw updateError;

      setGoals((previous) =>
        previous.map((item) => (item.id === goal.id ? data : item)),
      );

      setUpdatingGoalId(null);
      setProgressValue("");
    } catch (err) {
      setProgressError(
        err instanceof Error ? err.message : "Unable to update progress.",
      );
    } finally {
      setSaving(false);
    }
  }

  const activeGoals = goals.filter((goal) => goal.status === "active");
  const completedGoals = goals.filter((goal) => goal.status === "completed");
  const cancelledGoals = goals.filter((goal) => goal.status === "cancelled");

  const unitOptions: Record<string, { value: string; label: string }[]> = {
    weight: [
      { value: "lbs", label: "Pounds (lbs)" },
      { value: "kg", label: "Kilograms (kg)" },
    ],
    strength: [
      { value: "lbs", label: "Pounds (lbs)" },
      { value: "kg", label: "Kilograms (kg)" },
      { value: "reps", label: "Repetitions (reps)" },
    ],
    muscle_gain: [
      { value: "lbs", label: "Pounds (lbs)" },
      { value: "kg", label: "Kilograms (kg)" },
    ],
    endurance: [
      { value: "km", label: "Kilometres (km)" },
      { value: "miles", label: "Miles" },
      { value: "minutes", label: "Minutes" },
      { value: "hours", label: "Hours" },
    ],
    workout_frequency: [
      { value: "workouts", label: "Workouts" },
      { value: "days", label: "Days" },
      { value: "weeks", label: "Weeks" },
    ],
    custom: [
      { value: "lbs", label: "Pounds (lbs)" },
      { value: "kg", label: "Kilograms (kg)" },
      { value: "reps", label: "Repetitions (reps)" },
      { value: "km", label: "Kilometres (km)" },
      { value: "miles", label: "Miles" },
      { value: "minutes", label: "Minutes" },
      { value: "hours", label: "Hours" },
      { value: "workouts", label: "Workouts" },
      { value: "days", label: "Days" },
      { value: "weeks", label: "Weeks" },
      { value: "percent", label: "Percent (%)" },
    ],
  };

  function getProgress(goal: FitnessGoal) {
    const start = goal.start_value;
    const current = goal.current_value;
    const target = goal.target_value;

    if (
      start === null ||
      current === null ||
      target === null ||
      start === target
    ) {
      return 0;
    }

    const progress = (current - start) / (target - start);

    return Math.min(100, Math.max(0, progress * 100));
  }

  if (loading) {
    return (
      <main className='flex min-h-[60vh] items-center justify-center'>
        <LoaderCircle
          className='animate-spin text-[#A4FF00]'
          size={32}
        />
      </main>
    );
  }

  if (error) {
    return (
      <main className='mx-auto max-w-6xl px-4 py-8 sm:px-8'>
        <div
          role='alert'
          className='flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-red-400'
        >
          <AlertCircle size={20} />
          {error}
        </div>
      </main>
    );
  }

  return (
    <main className='mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10'>
      <div className='mb-8'>
        <p className='mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#A4FF00]'>
          Performance
        </p>
        <h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
          Your Goals
        </h1>
        <p className='mt-2 text-sm text-zinc-400'>
          Set targets, track your progress and celebrate your achievements.
        </p>
      </div>

      <div className='mb-8 grid grid-cols-2 gap-3 lg:grid-cols-3'>
        <div className='rounded-2xl border border-white/10 bg-[#111111] p-5'>
          <Target
            size={24}
            className='mb-4 text-[#A4FF00]'
          />
          <p className='text-2xl font-bold sm:text-3xl'>{activeGoals.length}</p>
          <p className='mt-2 text-xs text-zinc-400 sm:text-sm'>Active Goals</p>
        </div>

        <div className='rounded-2xl border border-white/10 bg-[#111111] p-5'>
          <Trophy
            size={24}
            className='mb-4 text-yellow-400'
          />
          <p className='text-2xl font-bold sm:text-3xl'>
            {completedGoals.length}
          </p>
          <p className='mt-2 text-xs text-zinc-400 sm:text-sm'>
            Completed Goals
          </p>
        </div>

        <div className='rounded-2xl border border-white/10 bg-[#111111] p-5 col-span-2 lg:col-span-1'>
          <CalendarDays
            size={24}
            className='mb-4 text-[#A4FF00]'
          />
          <p className='text-2xl font-bold sm:text-3xl'>
            {cancelledGoals.length}
          </p>
          <p className='mt-2 text-xs text-zinc-400 sm:text-sm'>
            Cancelled Goals
          </p>
        </div>
      </div>

      <div className='mb-5 flex items-center justify-between'>
        <h2 className='text-xl font-semibold'>Your Goals</h2>

        <button
          type='button'
          onClick={() => {
            setFormError("");
            setShowCreateForm(true);
          }}
          className='rounded-xl bg-[#A4FF00] px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-[#CCFF00]'
        >
          + Create Goal
        </button>
      </div>

      {showCreateForm && (
        <div className='mb-6 rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6'>
          <div className='mb-5 flex items-center justify-between'>
            <h3 className='text-lg font-semibold'>Create a New Goal</h3>

            <button
              type='button'
              onClick={() => {
                setShowCreateForm(false);
                setFormError("");
              }}
              className='text-sm text-zinc-400 transition hover:text-white'
            >
              Cancel
            </button>
          </div>

          <form
            onSubmit={handleCreateGoal}
            className='space-y-4'
          >
            <div>
              <label className='mb-2 block text-sm text-zinc-300'>
                Goal Title
              </label>
              <input
                type='text'
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder='e.g. Reach my target weight'
                required
                className='w-full rounded-xl border border-white/10 bg-[#0A0A0A] px-4 py-3 text-sm text-white outline-none transition focus:border-[#A4FF00]'
              />
            </div>

            <div>
              <label className='mb-2 block text-sm text-zinc-300'>
                Goal Category
              </label>
              <select
                value={goalType}
                onChange={(e) => {
                  setGoalType(e.target.value);
                  setUnit("");
                }}
                className='w-full rounded-xl border border-white/10 bg-[#0A0A0A] px-4 py-3 text-sm text-white outline-none transition focus:border-[#A4FF00]'
              >
                <option value='weight'>Weight</option>
                <option value='strength'>Strength</option>
                <option value='muscle_gain'>Muscle Gain</option>
                <option value='endurance'>Endurance</option>
                <option value='workout_frequency'>Workout Frequency</option>
                <option value='custom'>Custom</option>
              </select>
            </div>

            <div className='grid gap-4 sm:grid-cols-2'>
              <div>
                <label className='mb-2 block text-sm text-zinc-300'>
                  Current Value
                </label>
                <input
                  type='number'
                  step='any'
                  min='0'
                  value={currentValue}
                  onChange={(e) => setCurrentValue(e.target.value)}
                  placeholder='Optional'
                  className='w-full rounded-xl border border-white/10 bg-[#0A0A0A] px-4 py-3 text-sm text-white outline-none transition focus:border-[#A4FF00]'
                />
              </div>

              <div>
                <label className='mb-2 block text-sm text-zinc-300'>
                  Target Value
                </label>
                <input
                  type='number'
                  step='any'
                  min='0'
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  placeholder='Optional'
                  className='w-full rounded-xl border border-white/10 bg-[#0A0A0A] px-4 py-3 text-sm text-white outline-none transition focus:border-[#A4FF00]'
                />
              </div>
            </div>

            <div>
              <label className='mb-2 block text-sm text-zinc-300'>Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className='w-full rounded-xl border border-white/10 bg-[#0A0A0A] px-4 py-3 text-sm text-white outline-none transition focus:border-[#A4FF00]'
              >
                <option value=''>Select a unit</option>
                {unitOptions[goalType]?.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className='mb-2 block text-sm text-zinc-300'>
                Target Date
              </label>
              <input
                type='date'
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className='w-full rounded-xl border border-white/10 bg-[#0A0A0A] px-4 py-3 text-sm text-white outline-none transition focus:border-[#A4FF00]'
              />
            </div>

            {formError && (
              <p
                role='alert'
                className='text-sm text-red-400'
              >
                {formError}
              </p>
            )}

            <button
              type='submit'
              disabled={saving}
              className='rounded-xl bg-[#A4FF00] px-5 py-3 text-sm font-semibold text-black transition hover:bg-[#CCFF00] disabled:cursor-not-allowed disabled:opacity-50'
            >
              {saving ? "Saving..." : "Save Goal"}
            </button>
          </form>
        </div>
      )}

      {goals.length === 0 ? (
        <div className='rounded-2xl border border-white/10 bg-[#111111] px-6 py-14 text-center'>
          <Target
            size={36}
            className='mx-auto mb-4 text-zinc-600'
          />
          <h3 className='text-lg font-semibold'>No goals yet</h3>
          <p className='mt-2 text-sm text-zinc-400'>
            Create your first fitness goal and start tracking your progress.
          </p>
        </div>
      ) : (
        <div className='grid gap-4'>
          {goals.map((goal) => (
            <div
              key={goal.id}
              className='rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6'
            >
              <div className='mb-4 flex items-start justify-between gap-4'>
                <div>
                  <h3 className='font-semibold'>{goal.title}</h3>
                  <p className='mt-1 text-xs capitalize text-zinc-500'>
                    {goal.goal_type.replace(/_/g, " ")}
                  </p>
                </div>

                <span className='rounded-full bg-white/5 px-3 py-1 text-xs capitalize text-zinc-400'>
                  {goal.status}
                </span>
              </div>

              {goal.target_value !== null && (
                <>
                  {goal.start_value === null ? (
                    <p className='text-sm text-amber-400'>
                      Baseline needed to calculate progress
                    </p>
                  ) : (
                    <>
                      <div className='mb-2 flex justify-between text-sm'>
                        <span className='text-zinc-400'>
                          {goal.current_value ?? 0} / {goal.target_value}{" "}
                          {goal.unit ?? ""}
                        </span>
                        <span className='font-medium text-[#A4FF00]'>
                          {Math.round(getProgress(goal))}%
                        </span>
                      </div>

                      <div className='h-2 overflow-hidden rounded-full bg-white/10'>
                        <div
                          className='h-full rounded-full bg-[#A4FF00] transition-all'
                          style={{ width: `${getProgress(goal)}%` }}
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              {goal.target_date && (
                <p className='mt-4 text-xs text-zinc-500'>
                  Target date:{" "}
                  {new Date(
                    `${goal.target_date}T00:00:00`,
                  ).toLocaleDateString()}
                </p>
              )}
              {goal.status === "active" && goal.target_value !== null && (
                <div className='mt-4'>
                  {updatingGoalId === goal.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleUpdateProgress(goal);
                      }}
                      className='space-y-3'
                    >
                      <label className='block text-sm text-zinc-300'>
                        Update Current Value ({goal.unit ?? "value"})
                      </label>

                      <input
                        type='number'
                        step='any'
                        min='0'
                        value={progressValue}
                        onChange={(e) => setProgressValue(e.target.value)}
                        className='w-full rounded-xl border border-white/10 bg-[#0A0A0A] px-4 py-3 text-sm text-white outline-none transition focus:border-[#A4FF00]'
                        required
                      />

                      {progressError && (
                        <p
                          role='alert'
                          className='text-sm text-red-400'
                        >
                          {progressError}
                        </p>
                      )}

                      <div className='flex gap-3'>
                        <button
                          type='submit'
                          disabled={saving}
                          className='rounded-xl bg-[#A4FF00] px-4 py-2 text-sm font-semibold text-black transition hover:bg-[#CCFF00] disabled:cursor-not-allowed disabled:opacity-50'
                        >
                          {saving ? "Saving..." : "Save Progress"}
                        </button>

                        <button
                          type='button'
                          onClick={() => {
                            setUpdatingGoalId(null);
                            setProgressValue("");
                            setProgressError("");
                          }}
                          className='rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-300 transition hover:bg-white/5'
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type='button'
                      onClick={() => {
                        setUpdatingGoalId(goal.id);
                        setProgressValue(String(goal.current_value ?? ""));
                        setProgressError("");
                      }}
                      className='rounded-xl border border-[#A4FF00]/30 px-4 py-2 text-sm font-medium text-[#A4FF00] transition hover:bg-[#A4FF00]/10'
                    >
                      Update Progress
                    </button>
                  )}
                </div>
              )}

              {goal.status === "completed" && (
                <div className='mt-4 flex items-center gap-2 text-sm text-[#A4FF00]'>
                  <CircleCheck size={16} />
                  Goal achieved
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
