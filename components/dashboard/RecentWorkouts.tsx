"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ChevronDown, Dumbbell, Loader2, Calendar } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type WorkoutSet = {
  id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  duration_seconds: number | null;
  distance_meters: number | null;
  is_completed: boolean;
};

type WorkoutExercise = {
  exercise_id: string;
  exercise_order: number;
  exercises:
    | {
        id: string;
        name: string;
        tracking_type: string | null;
      }
    | {
        id: string;
        name: string;
        tracking_type: string | null;
      }[]
    | null;
  workout_sets: WorkoutSet[];
};

type Workout = {
  id: string;
  name: string;
  workout_type: string | null;
  duration_seconds: number | null;
  completed_at: string;
  workout_exercises: WorkoutExercise[];
};

type RecentWorkoutsProps = {
  userId: string;
  initialWorkouts: Workout[];
};

type Metrics = {
  exercises: number;
  sets: number;
  volume: number;
  duration: number;
};

const chartColors = [
  "#BF8BFF",
  "#5E9BFF",
  "#FFB454",
  "#8B5CF6",
  "#FF6B8A",
  "#55D6BE",
  "#FACC15",
];

function getLocalDayStart(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    0,
    0,
    0,
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getMetrics(workout: Workout): Metrics {
  const completedExercises = workout.workout_exercises.filter((exercise) =>
    exercise.workout_sets.some((set) => set.is_completed),
  );

  const completedSets = workout.workout_exercises.flatMap((exercise) =>
    exercise.workout_sets.filter((set) => set.is_completed),
  );

  const volume = completedSets.reduce((total, set) => {
    if (set.weight_kg == null || set.reps == null) return total;
    return total + set.weight_kg * set.reps;
  }, 0);

  return {
    exercises: completedExercises.length,
    sets: completedSets.length,
    volume,
    duration: workout.duration_seconds ?? 0,
  };
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0) return `${hours}h ${remainingMinutes}m`;
  return `${minutes} min`;
}

function formatVolume(volume: number) {
  return `${Math.round(volume).toLocaleString()} kg`;
}

function getBestWeightsByReps(exercise: WorkoutExercise) {
  const bestWeights = new Map<number, number>();

  for (const set of exercise.workout_sets) {
    if (!set.is_completed || set.reps == null || set.weight_kg == null) {
      continue;
    }

    const currentBest = bestWeights.get(set.reps) ?? 0;

    if (set.weight_kg > currentBest) {
      bestWeights.set(set.reps, set.weight_kg);
    }
  }

  return bestWeights;
}

function getStrengthComparisons(current: Workout, previous: Workout) {
  const previousExercises = new Map(
    previous.workout_exercises.map((exercise) => [
      exercise.exercise_id,
      exercise,
    ]),
  );

  return current.workout_exercises.flatMap((exercise) => {
    const previousExercise = previousExercises.get(exercise.exercise_id);

    if (!previousExercise || !exercise.exercises) return [];

    const currentBest = getBestWeightsByReps(exercise);
    const previousBest = getBestWeightsByReps(previousExercise);

    const comparisons = [...currentBest.entries()]
      .filter(([reps]) => previousBest.has(reps))
      .map(([reps, currentWeight]) => {
        const previousWeight = previousBest.get(reps)!;

        return {
          id: `${exercise.exercise_id}-${reps}`,
          name: Array.isArray(exercise.exercises)
            ? (exercise.exercises[0]?.name ?? "Exercise")
            : (exercise.exercises?.name ?? "Exercise"),
          reps,
          currentWeight,
          previousWeight,
          difference: currentWeight - previousWeight,
        };
      });

    if (comparisons.length === 0) return [];

    return [
      comparisons.sort(
        (a, b) => Math.abs(b.difference) - Math.abs(a.difference),
      )[0],
    ];
  });
}

function getSetDistribution(workout: Workout) {
  return workout.workout_exercises
    .map((exercise) => ({
      name: Array.isArray(exercise.exercises)
        ? (exercise.exercises[0]?.name ?? "Exercise")
        : (exercise.exercises?.name ?? "Exercise"),
      sets: exercise.workout_sets.filter((set) => set.is_completed).length,
    }))
    .filter((exercise) => exercise.sets > 0);
}

function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className='flex min-h-[250px] flex-col rounded-2xl border border-white/10 bg-[#1C1C20] p-3 sm:min-h-[280px] sm:p-5 lg:p-6'>
      <h3 className='text-sm font-semibold text-white sm:text-base'>{title}</h3>
      <p className='mt-1 text-[10px] leading-snug text-white/50 sm:text-xs'>
        {description}
      </p>
      {children}
    </div>
  );
}

function WorkoutAnalytics({
  workout,
  previousWorkout,
}: {
  workout: Workout;
  previousWorkout: Workout | null;
}) {
  const current = getMetrics(workout);
  const previous = previousWorkout ? getMetrics(previousWorkout) : null;

  const strengthComparisons = previousWorkout
    ? getStrengthComparisons(workout, previousWorkout)
    : [];

  const setDistribution = getSetDistribution(workout);
  const totalSets = setDistribution.reduce(
    (total, exercise) => total + exercise.sets,
    0,
  );

  const strengthChartData = strengthComparisons.map((comparison) => ({
    name: `${comparison.name} (${comparison.reps})`,
    previous: comparison.previousWeight,
    current: comparison.currentWeight,
  }));

  const volumeChartData = previous
    ? [
        { name: "Previous", volume: previous.volume },
        { name: "Selected", volume: current.volume },
      ]
    : [];

  const metricCards = [
    { label: "Exercises", value: current.exercises },
    { label: "Completed sets", value: current.sets },
    { label: "Training volume", value: formatVolume(current.volume) },
    { label: "Duration", value: formatDuration(current.duration) },
  ];

  return (
    <div className='mt-4 space-y-5'>
      <div>
        <h4 className='text-base font-semibold text-white'>
          Workout Analytics
        </h4>
        <p className='mt-1 text-xs text-white/50'>
          Performance from {formatDate(workout.completed_at)}
        </p>
      </div>

      <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
        {metricCards.map((metric) => (
          <div
            key={metric.label}
            className='rounded-2xl border border-white/10 bg-[#1C1C20] p-3 sm:p-4'
          >
            <p className='text-lg font-semibold text-white tabular-nums'>
              {metric.value}
            </p>
            <p className='mt-1 text-xs text-white/50'>{metric.label}</p>
          </div>
        ))}
      </div>

      <div className='grid grid-cols-2 gap-3 sm:gap-4'>
        {/* SET DISTRIBUTION */}
        <ChartCard
          title='Set Distribution'
          description='Share of completed sets by exercise'
        >
          {totalSets > 0 ? (
            <>
              <div className='mt-3 h-36 sm:h-48 lg:h-56'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <PieChart>
                    <Pie
                      data={setDistribution}
                      dataKey='sets'
                      nameKey='name'
                      innerRadius={38}
                      outerRadius={55}
                      paddingAngle={3}
                      stroke='none'
                    >
                      {setDistribution.map((entry, index) => (
                        <Cell
                          key={`${entry.name}-${index}`}
                          fill={chartColors[index % chartColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1C1C20",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        color: "#fff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className='mt-3 grid grid-cols-2 gap-2'>
                {setDistribution.map((exercise, index) => (
                  <div
                    key={`${exercise.name}-${index}`}
                    className='flex min-w-0 items-center gap-2 text-xs'
                  >
                    <span
                      className='h-2 w-2 shrink-0 rounded-full'
                      style={{
                        backgroundColor:
                          chartColors[index % chartColors.length],
                      }}
                    />
                    <span className='truncate text-white/65'>
                      {exercise.name}
                    </span>
                    <span className='ml-auto text-white/40'>
                      {((exercise.sets / totalSets) * 100).toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className='flex h-64 items-center justify-center text-center text-sm text-white/40'>
              No completed sets were recorded for this workout.
            </div>
          )}
        </ChartCard>

        {/* STRENGTH PROGRESSION */}
        <ChartCard
          title='Strength Progression'
          description='Best weight at matching rep counts'
        >
          {strengthComparisons.length > 0 ? (
            <>
              <div className='mt-4'>
                <p
                  className={`text-3xl font-semibold ${
                    strengthComparisons.some(
                      (comparison) => comparison.difference > 0,
                    )
                      ? "text-[#5E9BFF]"
                      : "text-white"
                  }`}
                >
                  {(() => {
                    const totalDifference = strengthComparisons.reduce(
                      (total, comparison) => total + comparison.difference,
                      0,
                    );

                    return `${totalDifference > 0 ? "+" : ""}${totalDifference.toFixed(1)} kg`;
                  })()}
                </p>
                <p className='text-xs text-white/40'>
                  Combined weight difference across matched exercises
                </p>
              </div>

              <div className='mt-3 h-36 sm:h-44 lg:h-48'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart data={strengthChartData}>
                    <CartesianGrid
                      stroke='rgba(255,255,255,0.07)'
                      vertical={false}
                    />
                    <XAxis
                      dataKey='name'
                      tick={{ fill: "#8E8E93", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={["auto", "auto"]}
                      tick={{ fill: "#8E8E93", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      width={35}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1C1C20",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        color: "#fff",
                      }}
                      formatter={(value, name) => [
                        `${Number(value).toFixed(1)} kg`,
                        name === "current"
                          ? "Selected workout"
                          : "Previous workout",
                      ]}
                    />
                    <Line
                      type='monotone'
                      dataKey='previous'
                      stroke='#8E8E93'
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type='monotone'
                      dataKey='current'
                      stroke='#5E9BFF'
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className='mt-2 flex justify-center gap-4 text-[11px] text-white/45'>
                <span>Previous workout</span>
                <span className='text-[#5E9BFF]'>Selected workout</span>
              </div>
            </>
          ) : (
            <div className='flex h-64 items-center justify-center text-center text-sm text-white/40'>
              {previousWorkout
                ? "No matching exercises with the same rep count to compare."
                : "An earlier completed workout is needed for comparison."}
            </div>
          )}
        </ChartCard>

        {/* TRAINING VOLUME */}
        <ChartCard
          title='Training Volume'
          description='Resistance training workload (kg × reps)'
        >
          {previous && (
            <div className='mt-4'>
              <p className='text-3xl font-semibold text-[#FFB454]'>
                {current.volume - previous.volume > 0 ? "+" : ""}
                {Math.round(current.volume - previous.volume).toLocaleString()}
              </p>
              <p className='text-xs text-white/40'>
                Difference from previous workout
              </p>
            </div>
          )}

          {previous ? (
            <div className='mt-3 h-36 sm:h-48 lg:h-56'>
              <ResponsiveContainer
                width='100%'
                height='100%'
              >
                <BarChart data={volumeChartData}>
                  <CartesianGrid
                    stroke='rgba(255,255,255,0.07)'
                    vertical={false}
                  />
                  <XAxis
                    dataKey='name'
                    tick={{ fill: "#8E8E93", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#8E8E93", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                    tickFormatter={(value) => Number(value).toLocaleString()}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1C1C20",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "12px",
                      color: "#fff",
                    }}
                    formatter={(value) => [
                      `${Number(value).toLocaleString()} kg × reps`,
                      "Volume",
                    ]}
                  />
                  <Bar
                    dataKey='volume'
                    fill='#FFB454'
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className='flex h-64 items-center justify-center text-center text-sm text-white/40'>
              An earlier completed workout is needed for comparison.
            </div>
          )}
        </ChartCard>
      </div>

      {previousWorkout && (
        <p className='text-xs text-white/40'>
          Compared with {previousWorkout.name} ·{" "}
          {formatDate(previousWorkout.completed_at)}
        </p>
      )}

      {!previousWorkout && (
        <p className='border-t border-white/10 pt-4 text-sm text-white/40'>
          No completed workout from an earlier calendar day is available for
          comparison yet. Your selected workout analytics are still shown.
        </p>
      )}
    </div>
  );
}

export default function RecentWorkouts({
  userId,
  initialWorkouts,
}: RecentWorkoutsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(
    null,
  );
  const [previousWorkouts, setPreviousWorkouts] = useState<
    Record<string, Workout | null>
  >({});
  const [loadingWorkoutId, setLoadingWorkoutId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function toggleWorkout(workout: Workout, forceReload = false) {
    if (expandedWorkoutId === workout.id && !forceReload) {
      setExpandedWorkoutId(null);
      return;
    }

    setExpandedWorkoutId(workout.id);

    if (
      Object.prototype.hasOwnProperty.call(previousWorkouts, workout.id) &&
      !forceReload
    ) {
      return;
    }

    setLoadingWorkoutId(workout.id);
    setErrors((current) => {
      const next = { ...current };
      delete next[workout.id];
      return next;
    });

    try {
      const localStart = getLocalDayStart(new Date(workout.completed_at));

      const supabase = createClient();

      const { data, error } = await supabase
        .from("workouts")
        .select(
          `
          id,
          name,
          workout_type,
          duration_seconds,
          completed_at,
          workout_exercises (
            exercise_id,
            exercise_order,
            exercises (
              id,
              name,
              tracking_type
            ),
            workout_sets (
              id,
              set_number,
              reps,
              weight_kg,
              duration_seconds,
              distance_meters,
              is_completed
            )
          )
        `,
        )
        .eq("user_id", userId)
        .eq("status", "completed")
        .lt("completed_at", localStart.toISOString())
        .order("completed_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      console.log("WORKOUT DATA:", data);
      if (error) throw error;

      setPreviousWorkouts((current) => ({
        ...current,
        [workout.id]: data as Workout | null,
      }));
    } catch (error) {
      console.error("Unable to load workout comparison:", error);

      setErrors((current) => ({
        ...current,
        [workout.id]:
          "Unable to load the previous workout comparison. Please try again.",
      }));
    } finally {
      setLoadingWorkoutId(null);
    }
  }

  return (
    <section>
      <button
        type='button'
        onClick={() => setIsExpanded((current) => !current)}
        aria-expanded={isExpanded}
        className='flex w-full items-center justify-between rounded-2xl border border-white/10 bg-gradient-to-r from-[#1C1C20] to-[#141416] p-5 text-left transition hover:border-white/20'
      >
        <div className='flex min-w-0 items-center gap-4'>
          <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'>
            <Calendar
              size={24}
              className='text-white'
            />
          </div>

          <div className='min-w-0'>
            <h2 className='font-semibold text-white transition-colors'>
              Recent Workouts
            </h2>
            <p className='mt-1 text-xs text-zinc-500 sm:text-sm'>
              Displays last 5 workouts
            </p>
          </div>
        </div>

        <ChevronDown
          size={21}
          className={`text-zinc-400 transition-transform duration-200 ${
            isExpanded ? "rotate-180" : ""
          }`}
        />
      </button>

      {isExpanded && (
        <div className='mt-3 space-y-3'>
          {initialWorkouts.map((workout) => {
            const isWorkoutExpanded = expandedWorkoutId === workout.id;
            const isLoading = loadingWorkoutId === workout.id;

            return (
              <div
                key={workout.id}
                className='rounded-2xl border border-white/10 bg-gradient-to-r from-[#1C1C20] to-[#141416] p-4 sm:p-5'
              >
                <button
                  type='button'
                  onClick={() => toggleWorkout(workout)}
                  aria-expanded={isWorkoutExpanded}
                  className='flex w-full items-center gap-4 text-left'
                >
                  <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]'>
                    <Dumbbell
                      size={21}
                      className='text-white'
                    />
                  </div>

                  <div className='min-w-0 flex-1'>
                    <h3 className='truncate font-semibold text-white'>
                      {workout.name}
                    </h3>
                    <p className='mt-1 text-xs text-zinc-400'>
                      {formatDate(workout.completed_at)}
                      {" · "}
                      {workout.workout_type || "Workout"}
                      {" · "}
                      {formatDuration(workout.duration_seconds ?? 0)}
                    </p>
                  </div>

                  {isLoading ? (
                    <Loader2
                      size={19}
                      className='shrink-0 animate-spin text-zinc-400'
                    />
                  ) : (
                    <ChevronDown
                      size={19}
                      className={`shrink-0 text-zinc-400 transition-transform duration-200 ${
                        isWorkoutExpanded ? "rotate-180" : ""
                      }`}
                    />
                  )}
                </button>

                {isWorkoutExpanded && (
                  <>
                    {errors[workout.id] ? (
                      <div className='mt-4'>
                        <p className='text-sm text-red-400'>
                          {errors[workout.id]}
                        </p>
                        <button
                          type='button'
                          onClick={() => toggleWorkout(workout, true)}
                          className='mt-2 text-sm font-medium text-white underline underline-offset-4'
                        >
                          Retry
                        </button>
                      </div>
                    ) : isLoading ? (
                      <p className='mt-4 text-sm text-zinc-500'>
                        Loading workout comparison...
                      </p>
                    ) : (
                      <WorkoutAnalytics
                        workout={workout}
                        previousWorkout={previousWorkouts[workout.id] ?? null}
                      />
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
