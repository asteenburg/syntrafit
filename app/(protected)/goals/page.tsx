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
          className='flex items-center gap-3 rounded-xl border border-red-500/30 bg-gradient-to-r from-red-950/50 to-red-950/20 p-4 text-sm text-red-300'
        >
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
    <main className='relative mx-auto max-w-6xl px-4 py-8 text-white selection:bg-[#A4FF00] selection:text-black sm:px-8 lg:py-10'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] bg-[radial-gradient(ellipse_at_top,rgba(164,255,0,0.13),transparent_68%)]'
      />

      {/* PAGE HEADER */}

      <div className='mb-8'>
        <p className='mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#A4FF00] uppercase'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#A4FF00] shadow-[0_0_8px_#A4FF00]' />
          Performance
        </p>

        <h1 className='bg-gradient-to-r from-white via-white to-zinc-300 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl'>
          Your Goals
        </h1>

        <p className='mt-2 text-sm text-zinc-400'>
          Set targets, track your progress and celebrate your achievements.
        </p>
      </div>

      {/* GOAL SUMMARY */}

      <div className='mb-8 grid grid-cols-2 gap-3 lg:grid-cols-3'>
        <div className='group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A4FF00]/35'>
          <div className='mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#A4FF00]/20 bg-[#A4FF00]/10'>
            <Target
              size={20}
              className='text-[#A4FF00]'
            />
          </div>

          <p className='text-2xl font-extrabold text-white tabular-nums sm:text-3xl'>
            {activeGoals.length}
          </p>

          <p className='mt-2 text-xs font-medium text-zinc-400 sm:text-sm'>
            Active Goals
          </p>
        </div>

        <div className='group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-[#FACC15]/35'>
          <div className='mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#FACC15]/25 bg-[#FACC15]/10 shadow-[0_0_18px_-6px_rgba(250,204,21,0.35)]'>
            <Trophy
              size={20}
              className='text-[#FACC15]'
            />
          </div>

          <p className='text-2xl font-extrabold text-white tabular-nums sm:text-3xl'>
            {completedGoals.length}
          </p>

          <p className='mt-2 text-xs font-medium text-zinc-400 sm:text-sm'>
            Completed Goals
          </p>
        </div>

        <div className='group relative col-span-2 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A4FF00]/35 lg:col-span-1'>
          <div className='mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#A4FF00]/20 bg-[#A4FF00]/10'>
            <CalendarDays
              size={20}
              className='text-[#A4FF00]'
            />
          </div>

          <p className='text-2xl font-extrabold text-white tabular-nums sm:text-3xl'>
            {cancelledGoals.length}
          </p>

          <p className='mt-2 text-xs font-medium text-zinc-400 sm:text-sm'>
            Cancelled Goals
          </p>
        </div>
      </div>

      {/* SECTION HEADER */}

      <div className='mb-5 flex items-center justify-between gap-4'>
        <h2 className='text-xl font-bold tracking-tight text-white'>
          Your Goals
        </h2>

        <button
          type='button'
          onClick={() => {
            setFormError("");
            setShowCreateForm(true);
          }}
          className='rounded-xl border border-[#C6FF4D]/60 bg-gradient-to-b from-[#B8FF2C] to-[#94E800] px-4 py-2.5 text-sm font-bold text-black shadow-[0_8px_20px_-6px_rgba(164,255,0,0.48)] transition duration-150 hover:brightness-105'
        >
          + Create Goal
        </button>
      </div>

      {/* CREATE GOAL FORM */}

      {showCreateForm && (
        <div className='relative mb-6 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] sm:p-6'>
          <div className='mb-5 flex items-center justify-between'>
            <h3 className='text-lg font-bold text-white'>Create a New Goal</h3>

            <button
              type='button'
              onClick={() => {
                setShowCreateForm(false);
                setFormError("");
              }}
              className='rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-white/20 hover:text-white'
            >
              Cancel
            </button>
          </div>

          <form
            onSubmit={handleCreateGoal}
            className='space-y-4'
          >
            <div>
              <label className='mb-2 block text-sm font-medium text-zinc-300'>
                Goal Title
              </label>
              <input
                type='text'
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder='e.g. Reach my target weight'
                required
                className='w-full rounded-xl border border-white/10 bg-[#1B1D19] px-4 py-3 text-sm text-white placeholder-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
              />
            </div>

            <div>
              <label className='mb-2 block text-sm font-medium text-zinc-300'>
                Goal Category
              </label>
              <select
                value={goalType}
                onChange={(e) => {
                  setGoalType(e.target.value);
                  setUnit("");
                }}
                className='w-full rounded-xl border border-white/10 bg-[#1B1D19] px-4 py-3 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
              >
                <option
                  value='weight'
                  className='bg-[#141612] text-white'
                >
                  Weight
                </option>
                <option
                  value='strength'
                  className='bg-[#141612] text-white'
                >
                  Strength
                </option>
                <option
                  value='muscle_gain'
                  className='bg-[#141612] text-white'
                >
                  Muscle Gain
                </option>
                <option
                  value='endurance'
                  className='bg-[#141612] text-white'
                >
                  Endurance
                </option>
                <option
                  value='workout_frequency'
                  className='bg-[#141612] text-white'
                >
                  Workout Frequency
                </option>
                <option
                  value='custom'
                  className='bg-[#141612] text-white'
                >
                  Custom
                </option>
              </select>
            </div>

            <div className='grid gap-4 sm:grid-cols-2'>
              <div>
                <label className='mb-2 block text-sm font-medium text-zinc-300'>
                  Current Value
                </label>
                <input
                  type='number'
                  step='any'
                  min='0'
                  value={currentValue}
                  onChange={(e) => setCurrentValue(e.target.value)}
                  placeholder='Optional'
                  className='w-full rounded-xl border border-white/10 bg-[#1B1D19] px-4 py-3 text-sm text-white placeholder-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
                />
              </div>

              <div>
                <label className='mb-2 block text-sm font-medium text-zinc-300'>
                  Target Value
                </label>
                <input
                  type='number'
                  step='any'
                  min='0'
                  value={targetValue}
                  onChange={(e) => setTargetValue(e.target.value)}
                  placeholder='Optional'
                  className='w-full rounded-xl border border-white/10 bg-[#1B1D19] px-4 py-3 text-sm text-white placeholder-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
                />
              </div>
            </div>

            <div>
              <label className='mb-2 block text-sm font-medium text-zinc-300'>
                Unit
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className='w-full rounded-xl border border-white/10 bg-[#1B1D19] px-4 py-3 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
              >
                <option
                  value=''
                  className='bg-[#141612] text-white'
                >
                  Select a unit
                </option>
                {unitOptions[goalType]?.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                    className='bg-[#141612] text-white'
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className='mb-2 block text-sm font-medium text-zinc-300'>
                Target Date
              </label>
              <input
                type='date'
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className='w-full rounded-xl border border-white/10 bg-[#1B1D19] px-4 py-3 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
              />
            </div>

            {formError && (
              <div
                role='alert'
                className='flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-950/40 px-3.5 py-2.5 text-sm text-red-300'
              >
                <AlertCircle
                  size={16}
                  className='shrink-0 text-red-400'
                />
                {formError}
              </div>
            )}

            <button
              type='submit'
              disabled={saving}
              className='rounded-xl border border-[#C6FF4D]/60 bg-gradient-to-b from-[#B8FF2C] to-[#94E800] px-5 py-3 text-sm font-bold text-black shadow-[0_8px_20px_-6px_rgba(164,255,0,0.48)] transition duration-150 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {saving ? "Saving..." : "Save Goal"}
            </button>
          </form>
        </div>
      )}

      {/* GOALS LIST / EMPTY STATE */}

      {goals.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-white/15 bg-gradient-to-b from-[#161814] to-[#0E0F0D] px-6 py-14 text-center shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)]'>
          <div className='mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]'>
            <Target
              size={24}
              className='text-zinc-500'
            />
          </div>
          <h3 className='text-lg font-bold text-white'>No goals yet</h3>
          <p className='mt-2 text-sm text-zinc-400'>
            Create your first fitness goal and start tracking your progress.
          </p>
        </div>
      ) : (
        <div className='grid gap-4'>
          {goals.map((goal) => {
            const statusBadgeStyle =
              goal.status === "completed"
                ? "border-[#FACC15]/30 bg-[#FACC15]/10 text-[#FACC15]"
                : goal.status === "active"
                  ? "border-[#A4FF00]/30 bg-[#A4FF00]/10 text-[#A4FF00]"
                  : "border-white/10 bg-white/[0.04] text-zinc-400";

            return (
              <div
                key={goal.id}
                className={`rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 sm:p-6 ${
                  goal.status === "completed"
                    ? "hover:border-[#FACC15]/35"
                    : "hover:border-[#A4FF00]/30"
                }`}
              >
                <div className='mb-4 flex items-start justify-between gap-4'>
                  <div>
                    <h3 className='font-bold text-white'>{goal.title}</h3>
                    <p className='mt-1 text-xs capitalize text-zinc-400'>
                      {goal.goal_type.replace(/_/g, " ")}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusBadgeStyle}`}
                  >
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
                        <div className='mb-2 flex justify-between text-sm tabular-nums'>
                          <span className='text-zinc-300'>
                            {goal.current_value ?? 0} / {goal.target_value}{" "}
                            {goal.unit ?? ""}
                          </span>
                          <span
                            className={`font-bold ${
                              goal.status === "completed"
                                ? "text-[#FACC15]"
                                : "text-[#A4FF00]"
                            }`}
                          >
                            {Math.round(getProgress(goal))}%
                          </span>
                        </div>

                        <div className='h-2.5 overflow-hidden rounded-full border border-white/5 bg-[#1B1D19]'>
                          <div
                            className={`h-full rounded-full transition-all ${
                              goal.status === "completed"
                                ? "bg-gradient-to-r from-[#FACC15] to-[#FDE047] shadow-[0_0_12px_rgba(250,204,21,0.45)]"
                                : "bg-gradient-to-r from-[#94E800] to-[#C6FF4D] shadow-[0_0_12px_rgba(164,255,0,0.4)]"
                            }`}
                            style={{ width: `${getProgress(goal)}%` }}
                          />
                        </div>
                      </>
                    )}
                  </>
                )}

                {goal.target_date && (
                  <p className='mt-4 text-xs text-zinc-500 tabular-nums'>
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
                        className='space-y-3 rounded-xl border border-white/10 bg-[#1A1D17] p-4'
                      >
                        <label className='block text-sm font-medium text-zinc-300'>
                          Update Current Value ({goal.unit ?? "value"})
                        </label>

                        <input
                          type='number'
                          step='any'
                          min='0'
                          value={progressValue}
                          onChange={(e) => setProgressValue(e.target.value)}
                          className='w-full rounded-xl border border-white/10 bg-[#141612] px-4 py-3 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
                          required
                        />

                        {progressError && (
                          <div
                            role='alert'
                            className='flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-950/40 px-3.5 py-2.5 text-sm text-red-300'
                          >
                            <AlertCircle
                              size={16}
                              className='shrink-0 text-red-400'
                            />
                            {progressError}
                          </div>
                        )}

                        <div className='flex gap-3'>
                          <button
                            type='submit'
                            disabled={saving}
                            className='rounded-xl border border-[#C6FF4D]/60 bg-gradient-to-b from-[#B8FF2C] to-[#94E800] px-4 py-2 text-sm font-bold text-black shadow-[0_8px_20px_-6px_rgba(164,255,0,0.48)] transition duration-150 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50'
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
                            className='rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white'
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
                        className='rounded-xl border border-[#A4FF00]/30 bg-[#A4FF00]/10 px-4 py-2 text-sm font-semibold text-[#A4FF00] transition hover:border-[#A4FF00]/50 hover:bg-[#A4FF00]/15'
                      >
                        Update Progress
                      </button>
                    )}
                  </div>
                )}

                {goal.status === "completed" && (
                  <div className='mt-4 inline-flex items-center gap-2 rounded-full border border-[#FACC15]/25 bg-[#FACC15]/10 px-3 py-1 text-xs font-bold text-[#FACC15]'>
                    <CircleCheck size={15} />
                    Goal achieved
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
