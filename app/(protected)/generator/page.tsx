"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  generateWorkout,
  replaceWorkoutExercise,
  type Exercise,
  type FitnessGoal,
  type ExperienceLevel,
  type TrainingFocus,
  type GeneratedWorkout,
} from "@/lib/workout-generator";

import {
  Zap,
  Dumbbell,
  Target,
  Clock,
  Loader2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Layers,
  Timer,
  PersonStanding,
  Footprints,
  ArrowUp,
  ArrowDown,
  HeartPulse,
  Flame,
  SlidersHorizontal,
} from "lucide-react";

interface ExercisePerformance {
  exerciseId: string;
  workoutId: string;
  weightKg: number | null;
  reps: number | null;
  durationSeconds: number | null;
  distanceMeters: number | null;
  completedAt: string;
}

const supabase = createClient();

const GOALS: { value: FitnessGoal; label: string }[] = [
  { value: "build_muscle", label: "Build Muscle" },
  { value: "increase_strength", label: "Increase Strength" },
  { value: "lose_weight", label: "Lose Weight" },
  { value: "improve_endurance", label: "Improve Endurance" },
  { value: "general_fitness", label: "General Fitness" },
];

const FOCUS_OPTIONS = [
  { value: "full_body", label: "Full Body", icon: PersonStanding },
  { value: "upper_body", label: "Upper Body", icon: Dumbbell },
  { value: "lower_body", label: "Lower Body", icon: Footprints },
  { value: "push", label: "Push", icon: ArrowUp },
  { value: "pull", label: "Pull", icon: ArrowDown },
  { value: "core", label: "Core", icon: Target },
  { value: "cardio", label: "Cardio", icon: HeartPulse },
  { value: "conditioning", label: "Conditioning", icon: Flame },
  { value: "custom", label: "Custom", icon: SlidersHorizontal },
] as const;

const EQUIPMENT = [
  "Bodyweight",
  "Dumbbells",
  "Barbells",
  "Kettlebells",
  "Cable Machines",
  "Gym Machines",
  "Resistance Bands",
  "Pull-up Bar",
  "Bench",
  "Treadmill",
  "Rowing Machine",
  "Stationary Bike",
  "Squat Rack",
  "Dip Station",
];

const MUSCLE_GROUPS = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Quadriceps",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Core",
];

const DURATIONS = [15, 20, 30, 45, 60, 75, 90];

const cardClass =
  "relative overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C20] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] sm:p-6";

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#111113] px-4 py-3 text-sm text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15";

export default function GeneratorPage() {
  const router = useRouter();
  const [exercises, setExercises] = useState<Exercise[]>([]);

  const [recentExerciseIds, setRecentExerciseIds] = useState<string[]>([]);
  const [performanceHistory, setPerformanceHistory] = useState<
    ExercisePerformance[]
  >([]);

  const [goal, setGoal] = useState<FitnessGoal>("general_fitness");

  const [hasDefinedGoal, setHasDefinedGoal] = useState(false);

  const [experience, setExperience] = useState<ExperienceLevel>("beginner");

  const [duration, setDuration] = useState(45);

  const [focus, setFocus] = useState<TrainingFocus>("full_body");

  const [equipment, setEquipment] = useState<string[]>([]);

  const [muscleGroups, setMuscleGroups] = useState<string[]>([]);

  const [workout, setWorkout] = useState<GeneratedWorkout | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedWorkoutId, setSavedWorkoutId] = useState<string | null>(null);

  useEffect(() => {
    async function loadGenerator() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("User not authenticated.");

        const [preferencesResult, exercisesResult, recentWorkoutsResult] =
          await Promise.all([
            supabase
              .from("user_preferences")
              .select("*")
              .eq("user_id", user.id)
              .single(),
            supabase
              .from("exercises")
              .select(
                "id,name,muscle_group,secondary_muscles,equipment,difficulty,category,tracking_type",
              )
              .eq("is_active", true),
            supabase
              .from("workouts")
              .select("id, completed_at")
              .eq("user_id", user.id)
              .eq("status", "completed")
              .order("completed_at", { ascending: false })
              .limit(10),
          ]);

        if (preferencesResult.error) {
          throw preferencesResult.error;
        }

        if (exercisesResult.error) {
          throw exercisesResult.error;
        }
        if (recentWorkoutsResult.error) {
          throw recentWorkoutsResult.error;
        }

        const recentWorkoutIds = (recentWorkoutsResult.data ?? []).map(
          (workout) => workout.id,
        );

        if (recentWorkoutIds.length > 0) {
          const { data: recentExerciseRows, error: recentExercisesError } =
            await supabase
              .from("workout_exercises")
              .select(
                `
  exercise_id,
  workout_id,
  workout_sets (
    reps,
    weight_kg,
    duration_seconds,
    distance_meters,
    is_completed
  )
`,
              )
              .eq("user_id", user.id)
              .in("workout_id", recentWorkoutIds);

          if (recentExercisesError) throw recentExercisesError;

          const repetitionWorkoutIds = new Set(recentWorkoutIds.slice(0, 3));

          setRecentExerciseIds([
            ...new Set(
              (recentExerciseRows ?? [])
                .filter((row) => repetitionWorkoutIds.has(row.workout_id))
                .map((row) => row.exercise_id),
            ),
          ]);

          const workoutDates = new Map(
            (recentWorkoutsResult.data ?? []).map((item) => [
              item.id,
              item.completed_at,
            ]),
          );

          setPerformanceHistory(
            (recentExerciseRows ?? []).flatMap((row) =>
              (row.workout_sets ?? [])
                .filter((set) => set.is_completed)
                .map((set) => ({
                  exerciseId: row.exercise_id,
                  workoutId: row.workout_id,
                  weightKg: set.weight_kg,
                  reps: set.reps,
                  durationSeconds: set.duration_seconds,
                  distanceMeters: set.distance_meters,
                  completedAt: workoutDates.get(row.workout_id) ?? "",
                })),
            ),
          );
        } else {
          setRecentExerciseIds([]);
          setPerformanceHistory([]);
        }
        const preferences = preferencesResult.data;

        if (GOALS.some((item) => item.value === preferences.fitness_goal)) {
          setGoal(preferences.fitness_goal as FitnessGoal);
          setHasDefinedGoal(true);
        }

        if (
          ["beginner", "intermediate", "advanced"].includes(
            preferences.experience_level,
          )
        ) {
          setExperience(preferences.experience_level as ExperienceLevel);
        }

        setDuration(
          DURATIONS.includes(preferences.preferred_duration)
            ? preferences.preferred_duration
            : 45,
        );

        setEquipment(preferences.available_equipment ?? []);

        setMuscleGroups(preferences.preferred_muscle_groups ?? []);

        setExercises((exercisesResult.data ?? []) as Exercise[]);

        setProfileLoaded(true);
      } catch (err) {
        const message =
          err && typeof err === "object" && "message" in err
            ? String(err.message)
            : "Unable to load the workout generator.";

        setError(message);
      } finally {
        setLoading(false);
      }
    }

    loadGenerator();
  }, []);

  function toggleEquipment(item: string) {
    setEquipment((previous) =>
      previous.includes(item)
        ? previous.filter((value) => value !== item)
        : [...previous, item],
    );
  }

  function toggleMuscleGroup(item: string) {
    setMuscleGroups((previous) =>
      previous.includes(item)
        ? previous.filter((value) => value !== item)
        : [...previous, item],
    );
  }

  function handleGenerate() {
    if (saving) return;

    setError("");

    if (exercises.length === 0) {
      setError("No exercises are available.");
      return;
    }

    if (focus === "custom" && muscleGroups.length === 0) {
      setError("Select at least one muscle group.");
      return;
    }

    const result = generateWorkout(exercises, {
      goal: hasDefinedGoal ? goal : undefined,
      experience,
      duration,
      focus,
      equipment,
      muscleGroups,
      recentExerciseIds,
      performanceHistory,
    });

    setSavedWorkoutId(null);
    setWorkout(result);
  }

  function handleSwapExercise(index: number) {
    if (!workout || saving) return;

    setError("");

    const updatedWorkout = replaceWorkoutExercise(workout, index, exercises, {
      goal: hasDefinedGoal ? goal : undefined,
      experience,
      duration,
      focus,
      equipment,
      muscleGroups,
      recentExerciseIds,
    });

    if (!updatedWorkout) {
      setError(
        "No suitable alternative exercise is available for this slot with your current settings.",
      );
      return;
    }

    setWorkout(updatedWorkout);
    setSavedWorkoutId(null);
  }

  async function handleSaveWorkout(startNow: boolean) {
    if (
      !workout ||
      workout.exercises.length === 0 ||
      saving ||
      savedWorkoutId
    ) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      const { data, error: saveError } = await supabase.rpc(
        "create_generated_workout",
        {
          p_name: workout.name,
          p_workout_type: workout.focus,
          p_start_now: startNow,
          p_exercises: workout.exercises.map((item) => ({
            exercise_id: item.exercise.id,
            target_sets: item.sets,
            target_reps: item.reps,
            rest_seconds: item.restSeconds,
            target_duration_seconds: item.durationSeconds,
            target_distance_meters: item.distanceMeters,
          })),
        },
      );

      if (saveError) throw saveError;

      if (!data) {
        throw new Error("No workout ID was returned.");
      }

      setSavedWorkoutId(data);

      if (startNow) {
        router.push(`/workouts/${data}`);
      }
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to save workout.";

      setError(message);
    } finally {
      setSaving(false);
    }
  }

  function formatMuscleGroup(value: string) {
    return value
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function formatTime(seconds: number) {
    if (seconds < 60) return `${seconds} sec`;

    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;

    return remainder ? `${minutes}m ${remainder}s` : `${minutes} min`;
  }

  if (loading) {
    return (
      <div className='flex min-h-[70vh] items-center justify-center'>
        <div className='flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] shadow-[0_0_28px_rgba(164,255,0,0.18)]'>
          <Loader2
            size={30}
            className='animate-spin text-[#A4FF00]'
          />
        </div>
      </div>
    );
  }

  return (
    <main className='relative mx-auto max-w-7xl px-4 py-8 text-white selection:bg-[#A4FF00] selection:text-black sm:px-8 lg:py-10'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] bg-[radial-gradient(ellipse_at_top,rgba(164,255,0,0.13),transparent_68%)]'
      />

      {/* PAGE HEADER */}

      <div className='mb-8'>
        <p className='mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#8E8E93] uppercase'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#A4FF00]' /> Account
          Settings
        </p>

        <h1 className='bg-gradient-to-r from-white via-white to-zinc-300 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl'>
          Generate Workout
        </h1>

        <p className='mt-2 text-sm text-[#8E8E93]'>
          Personalized training. Built around you.
        </p>
      </div>

      {error && (
        <div className='mb-6 flex items-center gap-3 rounded-xl border border-red-500/30 bg-gradient-to-r from-red-950/50 to-red-950/20 p-4 text-sm text-red-300 shadow-[0_10px_24px_-14px_rgba(239,68,68,0.45)]'>
          <AlertCircle
            size={20}
            className='shrink-0 text-red-400'
          />
          {error}
        </div>
      )}

      {profileLoaded && hasDefinedGoal && (
        <div className='mb-6 flex items-start gap-3 rounded-xl border border-white/15 bg-gradient-to-r from-[#252529] via-[#1C1C20] to-[#141416] p-4'>
          <div className='mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05]'>
            <Sparkles
              size={16}
              className='text-white'
            />
          </div>

          <div>
            <p className='font-semibold text-white transition-colors group-hover:text-white'>
              Personalized for you
            </p>

            <p className='mt-1 text-xs text-[#8E8E93] sm:text-sm'>
              Your saved fitness preferences have been loaded. Changes made here
              apply only to this workout.
            </p>
          </div>
        </div>
      )}

      <div className='grid items-start gap-6 xl:grid-cols-2'>
        {/* GENERATOR SETTINGS */}

        <div className='space-y-6'>
          {/* GOAL AND EXPERIENCE */}

          <section className={cardClass}>
            <div className='mb-5 flex items-center gap-3'>
              <div className='flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
                <Target
                  size={19}
                  className='text-white'
                />
              </div>
              <h2 className='font-semibold text-white'>Training Settings</h2>
            </div>

            <div className='space-y-5'>
              <div>
                <label className='mb-2 block text-sm font-medium text-zinc-300'>
                  Fitness Goal
                </label>

                <select
                  className={inputClass}
                  value={hasDefinedGoal ? goal : ""}
                  onChange={(e) => {
                    if (e.target.value === "") {
                      setHasDefinedGoal(false);
                      return;
                    }

                    setGoal(e.target.value as FitnessGoal);
                    setHasDefinedGoal(true);
                  }}
                >
                  <option
                    value=''
                    className='bg-[#1C1C20] text-white'
                  >
                    No Goal Selected
                  </option>

                  {GOALS.map((item) => (
                    <option
                      key={item.value}
                      value={item.value}
                      className='bg-[#1C1C20] text-white'
                    >
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className='mb-2 block text-sm font-medium text-zinc-300'>
                  Experience Level
                </label>

                <div className='grid grid-cols-3 gap-2'>
                  {(["beginner", "intermediate", "advanced"] as const).map(
                    (level) => (
                      <button
                        key={level}
                        type='button'
                        aria-pressed={experience === level}
                        onClick={() => setExperience(level)}
                        className={`rounded-xl border px-2 py-3 text-xs font-semibold capitalize transition duration-150 sm:text-sm ${
                          experience === level
                            ? "border-[#A4FF00]/70 bg-gradient-to-b from-[#A4FF00]/20 to-[#A4FF00]/10 text-[#A4FF00] shadow-[0_0_20px_-6px_rgba(164,255,0,0.45)]"
                            : "border-white/10 bg-[#1C1C20] text-[#8E8E93] hover:border-white/20 hover:bg-[#252529] hover:text-[#8E8E93]"
                        }`}
                      >
                        {level}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* WORKOUT DURATION */}

          <section className={cardClass}>
            <div className='mb-5 flex items-center gap-3'>
              <div className='flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
                <Clock
                  size={19}
                  className='text-white'
                />
              </div>
              <h2 className='font-semibold text-white'>Workout Duration</h2>
            </div>

            <div className='grid grid-cols-4 gap-2'>
              {DURATIONS.map((minutes) => (
                <button
                  key={minutes}
                  type='button'
                  aria-pressed={duration === minutes}
                  onClick={() => setDuration(minutes)}
                  className={`rounded-xl border py-3 transition duration-150 ${
                    duration === minutes
                      ? "border-[#A4FF00]/70 bg-gradient-to-b from-[#A4FF00]/20 to-[#A4FF00]/10 text-[#A4FF00] shadow-[0_0_20px_-6px_rgba(164,255,0,0.45)]"
                      : "border-white/10 bg-[#1C1C20] text-[#8E8E93] hover:border-[#A4FF00]/35 hover:bg-[#252529]"
                  }`}
                >
                  <p className='text-xl font-extrabold tabular-nums'>
                    {minutes}
                  </p>

                  <p className='text-xs font-medium opacity-65'>min</p>
                </button>
              ))}
            </div>
          </section>

          {/* TRAINING FOCUS */}

          <section className={cardClass}>
            <div className='mb-5 flex items-center gap-3'>
              <div className='flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
                <Dumbbell
                  size={19}
                  className='text-white'
                />
              </div>
              <h2 className='font-semibold text-white'>Training Focus</h2>
            </div>

            <div className='grid grid-cols-3 gap-2'>
              {FOCUS_OPTIONS.map((item) => {
                const Icon = item.icon;
                const selected = focus === item.value;

                return (
                  <button
                    key={item.value}
                    type='button'
                    aria-pressed={selected}
                    onClick={() => setFocus(item.value)}
                    className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border p-3 transition duration-150 ${
                      selected
                        ? "border-[#A4FF00]/70 bg-gradient-to-b from-[#A4FF00]/20 to-[#A4FF00]/10 text-[#A4FF00] shadow-[0_0_20px_-6px_rgba(164,255,0,0.45)]"
                        : "border-white/10 bg-[#1C1C20] text-[#8E8E93] hover:border-white/20 hover:bg-[#252529] hover:text-white"
                    }`}
                  >
                    <Icon size={23} />

                    <span className='text-center text-xs font-semibold'>
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {focus === "custom" && (
              <div className='mt-5 border-t border-white/10 pt-5'>
                <p className='mb-3 text-sm font-medium text-[#8E8E93]'>
                  Select target muscle groups
                </p>

                <div className='flex flex-wrap gap-2'>
                  {MUSCLE_GROUPS.map((group) => (
                    <button
                      key={group}
                      type='button'
                      aria-pressed={muscleGroups.includes(group)}
                      onClick={() => toggleMuscleGroup(group)}
                      className={`rounded-full border px-3.5 py-2 text-xs font-medium transition duration-150 ${
                        muscleGroups.includes(group)
                          ? "border-[#A4FF00]/70 bg-[#A4FF00]/15 text-[#A4FF00] shadow-[0_0_14px_-4px_rgba(164,255,0,0.4)]"
                          : "border-white/10 bg-[#1C1C20] text-[#8E8E93] hover:border-white/20 hover:text-[#8E8E93]"
                      }`}
                    >
                      {group}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* AVAILABLE EQUIPMENT */}

          <section className={cardClass}>
            <div className='mb-2 flex items-center gap-3'>
              <div className='flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
                <Layers
                  size={19}
                  className='text-white'
                />
              </div>
              <h2 className='font-semibold text-white'>Available Equipment</h2>
            </div>

            <p className='mb-5 text-xs text-[#8E8E93]'>
              Select the equipment available for this workout. Bodyweight
              exercises are always eligible.
            </p>

            <div className='grid grid-cols-2 gap-2'>
              {EQUIPMENT.map((item) => {
                const selected = equipment.includes(item);

                return (
                  <button
                    key={item}
                    type='button'
                    aria-pressed={selected}
                    onClick={() => toggleEquipment(item)}
                    className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-xs font-medium transition duration-150 sm:text-sm ${
                      selected
                        ? "border-[#A4FF00]/65 bg-gradient-to-r from-[#A4FF00]/15 to-[#A4FF00]/[0.06] text-[#A4FF00]"
                        : "border-white/10 bg-[#1C1C20] text-[#8E8E93] hover:border-white/20 hover:bg-[#252529] hover:text-[#8E8E93]"
                    }`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                        selected
                          ? "border-[#A4FF00] bg-[#A4FF00] text-xs font-bold text-black"
                          : "border-zinc-600 bg-black/20"
                      }`}
                    >
                      {selected ? "✓" : ""}
                    </span>

                    {item}
                  </button>
                );
              })}
            </div>
          </section>

          {/* GENERATE BUTTON */}

          <button
            type='button'
            onClick={handleGenerate}
            disabled={!profileLoaded || exercises.length === 0}
            className='group flex w-full items-center justify-center gap-3 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-6 py-4 font-extrabold text-black transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0'
          >
            {workout ? (
              <RefreshCw
                size={20}
                className='transition-transform duration-300 group-hover:rotate-90'
              />
            ) : (
              <Zap size={20} />
            )}

            {workout ? "Regenerate Workout" : "Generate My Workout"}
          </button>

          <p className='text-center text-xs text-[#8E8E93]'>
            <span className='font-semibold text-[#8E8E93] tabular-nums'>
              {exercises.length}
            </span>{" "}
            exercises in the SyntraFit library
          </p>
        </div>

        {/* GENERATED WORKOUT */}

        <div className='space-y-6 xl:sticky xl:top-6'>
          {!workout ? (
            <section className='relative flex min-h-96 flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-white/15 bg-gradient-to-b from-[#1C1C20] to-[#111113] p-8 text-center shadow-[0_14px_32px_-16px_rgba(0,0,0,0.9)]'>
              <div
                aria-hidden='true'
                className='pointer-events-none absolute top-1/3 h-40 w-40 rounded-full bg-[#A4FF00]/[0.07] blur-2xl'
              />

              <div className='relative mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] shadow-[0_0_30px_rgba(164,255,0,0.16)]'>
                <Zap
                  size={36}
                  className='text-[#A4FF00]'
                />
              </div>

              <h2 className='relative text-xl font-bold text-white'>
                Your Next Workout
              </h2>

              <p className='relative mt-3 max-w-xs text-sm leading-relaxed text-[#8E8E93]'>
                Choose your training preferences and generate a personalized
                workout using the SyntraFit intelligent training engine.
              </p>
            </section>
          ) : (
            <>
              {/* WORKOUT SUMMARY */}

              <section className='relative overflow-hidden rounded-2xl border border-[#A4FF00]/35 bg-gradient-to-br from-[#1C1C20] via-[#161618] to-[#111113] p-5 shadow-[0_16px_38px_-14px_rgba(164,255,0,0.2)] sm:p-6'>
                <div
                  aria-hidden='true'
                  className='pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#A4FF00]/10 blur-2xl'
                />

                <div className='relative mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-bold tracking-wider text-[#A4FF00] uppercase'>
                  <Sparkles size={14} />
                  Generated Workout
                </div>

                <h2 className='relative text-2xl font-extrabold tracking-tight text-white'>
                  {workout.name}
                </h2>

                <div className='relative mt-6 grid grid-cols-3 gap-2'>
                  <div className='rounded-xl border border-white/10 bg-[#1C1C20]/90 p-3'>
                    <Clock
                      size={18}
                      className='mb-2 text-white'
                    />
                    <p className='text-2xl font-extrabold text-white tabular-nums'>
                      {workout.estimatedMinutes}
                    </p>
                    <p className='text-xs text-[#8E8E93]'>Est. minutes</p>
                  </div>

                  <div className='rounded-xl border border-white/10 bg-[#1C1C20]/90 p-3'>
                    <Dumbbell
                      size={18}
                      className='mb-2 text-white'
                    />
                    <p className='text-2xl font-extrabold text-white tabular-nums'>
                      {workout.exercises.length}
                    </p>
                    <p className='text-xs text-[#8E8E93]'>Exercises</p>
                  </div>

                  <div className='rounded-xl border border-white/10 bg-[#1C1C20]/90 p-3'>
                    <Layers
                      size={18}
                      className='mb-2 text-[#A4FF00]'
                    />
                    <p className='text-2xl font-extrabold text-white tabular-nums'>
                      {workout.totalSets}
                    </p>
                    <p className='text-xs text-[#8E8E93]'>Total sets</p>
                  </div>
                </div>

                {workout.muscleGroups.length > 0 && (
                  <div className='relative mt-5'>
                    <p className='mb-3 text-xs font-medium text-[#8E8E93]'>
                      Targeted Muscle Groups
                    </p>

                    <div className='flex flex-wrap gap-2'>
                      {workout.muscleGroups.map((group) => (
                        <span
                          key={group}
                          className='rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-[#A4FF00]'
                        >
                          {formatMuscleGroup(group)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* WARNINGS */}

              {workout.warnings.map((warning, index) => (
                <div
                  key={index}
                  className='flex items-start gap-3 rounded-xl border border-amber-400/30 bg-gradient-to-r from-amber-950/45 to-amber-950/15 p-4 text-sm text-amber-300'
                >
                  <AlertCircle
                    size={18}
                    className='mt-0.5 shrink-0 text-amber-400'
                  />
                  {warning}
                </div>
              ))}

              {/* EXERCISE LIST */}

              {workout.exercises.length > 0 && (
                <section className={cardClass}>
                  <h2 className='mb-5 font-semibold text-white'>
                    Workout Plan
                  </h2>

                  <div className='mb-4 flex items-center gap-3 rounded-xl border border-white/10 bg-[#1C1C20] p-4'>
                    <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#A4FF00]/20 bg-[#A4FF00]/10'>
                      <Timer
                        size={18}
                        className='text-[#A4FF00]'
                      />
                    </div>

                    <div>
                      <p className='text-sm font-semibold text-white'>
                        Warm-up
                      </p>

                      <p className='text-xs text-[#8E8E93]'>
                        3 minutes of light activity
                      </p>
                    </div>
                  </div>

                  <div className='space-y-3'>
                    {workout.exercises.map((item, index) => (
                      <div
                        key={item.exercise.id}
                        className='group rounded-xl border border-white/10 bg-[#1C1C20]p-4 transition duration-150 hover:border-[#A4FF00]/35'
                      >
                        <div className='flex items-start gap-3'>
                          <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-sm font-extrabold text-[#A4FF00] tabular-nums'>
                            {String(index + 1).padStart(2, "0")}
                          </div>

                          <div className='min-w-0 flex-1'>
                            <h3 className='text-sm font-semibold text-white transition-colors group-hover:text-[#A4FF00]'>
                              {item.exercise.name}
                            </h3>

                            <p className='mt-1 text-xs text-[#8E8E93]'>
                              {formatMuscleGroup(item.exercise.muscle_group)}
                              {" · "}
                              {formatMuscleGroup(item.exercise.equipment)}
                            </p>

                            <button
                              type='button'
                              disabled={saving}
                              onClick={() => handleSwapExercise(index)}
                              className='mt-3 inline-flex items-center gap-2 rounded-lg border border-[#A4FF00]/25 bg-[#A4FF00]/[0.06] px-3 py-2 text-xs font-semibold text-[#A4FF00] transition hover:border-[#A4FF00]/60 hover:bg-[#A4FF00]/15 disabled:cursor-not-allowed disabled:opacity-50'
                            >
                              <RefreshCw size={13} />
                              Swap Exercise
                            </button>
                          </div>
                        </div>

                        <div className='mt-4 grid grid-cols-3 gap-2'>
                          <div className='rounded-lg border border-white/[0.06] bg-[#111113] p-2.5 text-center'>
                            <p className='font-bold text-white tabular-nums'>
                              {item.sets}
                            </p>
                            <p className='text-xs text-[#8E8E93]'>Sets</p>
                          </div>

                          <div className='rounded-lg border border-white/[0.06] bg-[#111113] p-2.5 text-center'>
                            <p className='font-bold text-[#A4FF00] tabular-nums'>
                              {item.durationSeconds !== null
                                ? formatTime(item.durationSeconds)
                                : item.distanceMeters !== null
                                  ? `${item.distanceMeters}m`
                                  : (item.reps ?? "—")}
                            </p>

                            <p className='text-xs text-[#8E8E93]'>
                              {item.durationSeconds !== null
                                ? "Duration"
                                : item.distanceMeters !== null
                                  ? "Distance"
                                  : "Reps"}
                            </p>
                          </div>

                          <div className='rounded-lg border border-white/[0.06] bg-[#111113] p-2.5 text-center'>
                            <p className='font-bold text-white tabular-nums'>
                              {item.restSeconds > 0
                                ? formatTime(item.restSeconds)
                                : "—"}
                            </p>

                            <p className='text-xs text-[#8E8E93]'>Rest</p>
                          </div>
                        </div>

                        {item.exercise.tracking_type === "reps_weight" && (
                          <p className='mt-3 text-xs text-[#8E8E93]'>
                            Choose a manageable weight that allows controlled
                            repetitions and proper form.
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className='mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-[#1C1C20] p-4'>
                    <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#A4FF00]/20 bg-[#A4FF00]/10'>
                      <Timer
                        size={18}
                        className='text-[#A4FF00]'
                      />
                    </div>

                    <div>
                      <p className='text-sm font-semibold text-white'>
                        Cool-down
                      </p>

                      <p className='text-xs text-[#8E8E93]'>
                        2 minutes of light recovery activity
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {workout.exercises.length > 0 && (
                <section className={cardClass}>
                  {savedWorkoutId ? (
                    <div className='rounded-xl border border-[#A4FF00]/30 bg-gradient-to-r from-[#A4FF00]/15 to-[#A4FF00]/[0.04] p-4 shadow-[0_0_24px_-8px_rgba(164,255,0,0.3)]'>
                      <p className='font-bold text-[#A4FF00]'>
                        Workout saved successfully
                      </p>

                      <p className='mt-2 text-xs text-[#8E8E93]'>
                        Your workout and exercise targets have been saved to
                        your account.
                      </p>

                      <p className='mt-3 text-xs break-all text-[#8E8E93] tabular-nums'>
                        Workout ID: {savedWorkoutId}
                      </p>
                    </div>
                  ) : (
                    <div className='space-y-3'>
                      <button
                        type='button'
                        disabled={saving}
                        onClick={() => handleSaveWorkout(true)}
                        className='flex w-full items-center justify-center gap-3 rounded-xl border border-[#A4FF00]/50 bg-gradient-to-r from-[#A4FF00] via-[#A4FF00] to-[#A4FF00] px-6 py-4 font-extrabold text-black shadow-[0_14px_32px_-8px_rgba(164,255,0,0.42)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-8px_rgba(164,255,0,0.58)] disabled:opacity-50 disabled:hover:translate-y-0'
                      >
                        {saving ? (
                          <Loader2
                            size={20}
                            className='animate-spin'
                          />
                        ) : (
                          <Zap size={20} />
                        )}

                        {saving ? "Saving Workout..." : "Start Workout"}
                      </button>

                      <button
                        type='button'
                        disabled={saving}
                        onClick={() => handleSaveWorkout(false)}
                        className='flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-[#1C1C20] px-6 py-4 font-semibold text-white transition duration-150 hover:border-[#A4FF00]/35 hover:bg-[#252529] disabled:opacity-50'
                      >
                        <Layers
                          size={20}
                          className='text-[#A4FF00]'
                        />
                        Save for Later
                      </button>
                    </div>
                  )}
                </section>
              )}

              <p className='text-xs leading-relaxed text-[#8E8E93]'>
                Workout durations are estimates. Adjust resistance, rest periods
                and exercise volume according to your ability.
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
