"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toBlob, toPng } from "html-to-image";

import {
  Dumbbell,
  Trophy,
  Clock,
  Flame,
  Loader2,
  AlertCircle,
  Share2,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Brush,
  Bar,
  BarChart,
  ComposedChart,
  Cell,
  PieChart,
  Pie,
} from "recharts";

const supabase = createClient();

// TYPES
type DateRange = "7d" | "30d" | "90d" | "1y" | "all";
interface ProgressionSummary {
  startingValue: number;
  latestValue: number;
  absoluteChange: number;
  percentageChange: number;
  trend: "improving" | "declining" | "stable";
}
interface ProgressSummary {
  completedWorkouts: number;
  personalRecords: number;
  totalTrainingSeconds: number;
  currentStreak: number;
}

interface ExerciseHistory {
  id: string;
  name: string;
  muscle_group: string;
  tracking_type: "reps_weight" | "reps" | "duration" | "distance";
}

interface PerformanceHistory {
  workout_id: string;
  workout_exercise_id: string;
  workout_set_id: string;
  workout_completed_at: string | null;
  set_completed_at: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  duration_seconds: number | null;
  distance_meters: number | null;
}

interface CompletedWorkout {
  id: string;
  completed_at: string | null;
  duration_seconds: number | null;
}

interface AnalyticsPerformanceHistory extends PerformanceHistory {
  exercise_id: string;
  muscle_group: string;
  tracking_type: ExerciseHistory["tracking_type"];
}
interface PersonalRecord {
  user_id: string;
  exercise_id: string;
  workout_id: string;
  workout_exercise_id: string;
  workout_set_id: string;
  record_type:
    | "max_weight"
    | "max_reps"
    | "max_volume"
    | "estimated_1rm"
    | "max_duration"
    | "max_distance"
    | "best_pace";
  record_value: number;
  unit: string;
  achieved_at: string;
  previous_best: number | null;
  is_first_record: boolean;
  improvement_percentage: number | null;
}

// HELPER FUNCTIONS

function getErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "message" in error) {
    return String(error.message);
  }

  return fallback;
}

function formatTrainingTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m`;
}

function calculateWeeklyStreak(
  workouts: { completed_at: string | null }[],
): number {
  function getWeekStart(date: Date): Date {
    const start = new Date(date);
    const day = start.getDay();
    const difference = day === 0 ? 6 : day - 1;

    start.setDate(start.getDate() - difference);
    start.setHours(0, 0, 0, 0);

    return start;
  }

  const completedWeeks = new Set<number>();

  for (const workout of workouts) {
    if (!workout.completed_at) continue;

    const date = new Date(workout.completed_at);

    if (Number.isNaN(date.getTime())) continue;

    completedWeeks.add(getWeekStart(date).getTime());
  }

  const currentWeek = getWeekStart(new Date());

  // Preserve the streak if the current week has not
  // yet been completed.

  if (!completedWeeks.has(currentWeek.getTime())) {
    currentWeek.setDate(currentWeek.getDate() - 7);
  }

  let streak = 0;

  while (completedWeeks.has(currentWeek.getTime())) {
    streak++;
    currentWeek.setDate(currentWeek.getDate() - 7);
  }

  return streak;
}

// PROGRESS PAGE

export default function ProgressPage() {
  // SUMMARY STATE

  const [summary, setSummary] = useState<ProgressSummary>({
    completedWorkouts: 0,
    personalRecords: 0,
    totalTrainingSeconds: 0,
    currentStreak: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // HISTORICAL ANALYTICS STATE
  const [completedWorkouts, setCompletedWorkouts] = useState<
    CompletedWorkout[]
  >([]);
  const [analyticsHistory, setAnalyticsHistory] = useState<
    AnalyticsPerformanceHistory[]
  >([]);

  // EXERCISE HISTORY STATE

  const [exerciseHistory, setExerciseHistory] = useState<ExerciseHistory[]>([]);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("");
  const [eligibleExerciseIds, setEligibleExerciseIds] = useState<string[]>([]);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>("all");
  const [chartMetric, setChartMetric] = useState<
    "weight" | "reps" | "volume" | "estimated1RM"
  >("weight");

  // PERFORMANCE HISTORY STATE

  const [performanceHistory, setPerformanceHistory] = useState<
    PerformanceHistory[]
  >([]);
  const [personalRecords, setPersonalRecords] = useState<PersonalRecord[]>([]);

  const [performanceLoading, setPerformanceLoading] = useState(false);

  const [performanceError, setPerformanceError] = useState("");

  const [measurementSystem, setMeasurementSystem] = useState<
    "metric" | "imperial"
  >("imperial");

  const [showShareCard, setShowShareCard] = useState(false);
  const [shareError, setShareError] = useState("");
  const shareCardRef = useRef<HTMLDivElement>(null);

  const [shareOptions, setShareOptions] = useState({
    workouts: true,
    personalRecords: true,
    trainingTime: true,
    streak: true,
  });

  // DOWNLOAD SHARE CARD
  async function downloadShareCard() {
    if (!shareCardRef.current) return;

    try {
      const dataUrl = await toPng(shareCardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });

      const link = document.createElement("a");
      link.download = "syntrafit-progress.png";
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("Unable to download share card:", error);
      setShareError("Unable to create your progress image. Please try again.");
    }
  }

  // SHARE PROGRESS CARD
  async function shareProgressCard() {
    if (!shareCardRef.current) return;

    try {
      const blob = await toBlob(shareCardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });

      if (!blob) {
        throw new Error("Unable to generate image.");
      }

      const file = new File([blob], "syntrafit-progress.png", {
        type: "image/png",
      });

      if (
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: "My SyntraFit Progress",
          text: "Check out my training progress!",
          files: [file],
        });
      } else {
        await downloadShareCard();
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      console.error("Unable to share progress card:", error);
      setShareError(
        "Unable to share your progress. Please try downloading instead.",
      );
    }
  }

  // LOAD PROGRESS SUMMARY AND EXERCISE HISTORY

  useEffect(() => {
    let cancelled = false;

    async function loadProgress() {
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

        if (cancelled) return;

        const [
          workoutResult,
          recordsResult,
          exerciseHistoryResult,
          preferencesResult,
        ] = await Promise.all([
          supabase
            .from("workouts")
            .select("id, completed_at, duration_seconds")
            .eq("user_id", user.id)
            .eq("status", "completed")
            .order("completed_at", { ascending: false }),

          supabase.rpc("get_historical_personal_records"),

          supabase.rpc("get_exercise_history_list"),

          supabase
            .from("user_preferences")
            .select("measurement_system")
            .eq("user_id", user.id)
            .single(),
        ]);

        if (cancelled) return;

        if (workoutResult.error) {
          throw workoutResult.error;
        }

        if (recordsResult.error) {
          throw recordsResult.error;
        }

        if (exerciseHistoryResult.error) {
          throw exerciseHistoryResult.error;
        }

        const completedWorkouts = workoutResult.data ?? [];
        setCompletedWorkouts(completedWorkouts);

        const historicalRecords = recordsResult.data ?? [];
        setPersonalRecords(historicalRecords);

        console.log("Historical personal records:", historicalRecords);

        const availableExercises: ExerciseHistory[] =
          exerciseHistoryResult.data ?? [];

        const totalTrainingSeconds = completedWorkouts.reduce(
          (total, workout) => total + (workout.duration_seconds ?? 0),
          0,
        );

        const progressSummary: ProgressSummary = {
          completedWorkouts: completedWorkouts.length,
          personalRecords: historicalRecords.length,
          totalTrainingSeconds,
          currentStreak: calculateWeeklyStreak(completedWorkouts),
        };

        setSummary(progressSummary);
        setExerciseHistory(availableExercises);

        if (preferencesResult.error) {
          console.error(
            "Unable to load measurement preference:",
            preferencesResult.error,
          );
        } else {
          const preferredSystem =
            preferencesResult.data?.measurement_system === "metric"
              ? "metric"
              : "imperial";

          setMeasurementSystem(preferredSystem);

          console.log("Measurement system:", preferredSystem);
        }

        const firstExerciseId = availableExercises[0]?.id ?? "";

        setPerformanceLoading(Boolean(firstExerciseId));
        setSelectedExerciseId(firstExerciseId);

        console.log("Progress summary:", progressSummary);
        console.log("Exercise history:", availableExercises);
      } catch (err) {
        if (!cancelled) {
          console.error("Unable to load progress:", err);

          setError(getErrorMessage(err, "Unable to load your progress."));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);

          console.log("Progress loading finished");
        }
      }
    }

    loadProgress();

    return () => {
      cancelled = true;
    };
  }, []);

  // LOAD SELECTED EXERCISE PERFORMANCE

  useEffect(() => {
    if (!selectedExerciseId) {
      setPerformanceHistory([]);
      setPerformanceLoading(false);
      setPerformanceError("");

      return;
    }

    let cancelled = false;

    async function loadPerformanceHistory() {
      setPerformanceLoading(true);
      setPerformanceError("");
      setPerformanceHistory([]);

      try {
        const { data, error } = await supabase.rpc(
          "get_exercise_performance_history",
          {
            p_exercise_id: selectedExerciseId,
          },
        );

        if (error) throw error;

        if (!cancelled) {
          setPerformanceHistory(data ?? []);

          console.log("Performance history:", data);
          console.table(
            (data ?? []).map((set: PerformanceHistory) => ({
              workout_id: set.workout_id,
              workout_date: set.workout_completed_at,
              set_date: set.set_completed_at,
              duration: set.duration_seconds,
              weight: set.weight_kg,
              reps: set.reps,
              set_number: set.set_number,
            })),
          );
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Unable to load performance history:", err);

          setPerformanceError(
            getErrorMessage(err, "Unable to load performance history."),
          );
        }
      } finally {
        if (!cancelled) {
          setPerformanceLoading(false);
        }
      }
    }

    loadPerformanceHistory();

    return () => {
      cancelled = true;
    };
  }, [selectedExerciseId]);

  // LOAD EXERCISE ELIGIBILITY
  useEffect(() => {
    if (exerciseHistory.length === 0) {
      setEligibleExerciseIds([]);
      return;
    }

    let cancelled = false;

    async function loadEligibleExercises() {
      setEligibilityLoading(true);

      try {
        const cutoff = new Date();

        switch (dateRange) {
          case "7d":
            cutoff.setDate(cutoff.getDate() - 7);
            break;
          case "30d":
            cutoff.setDate(cutoff.getDate() - 30);
            break;
          case "90d":
            cutoff.setDate(cutoff.getDate() - 90);
            break;
          case "1y":
            cutoff.setFullYear(cutoff.getFullYear() - 1);
            break;
        }

        const results = await Promise.all(
          exerciseHistory.map(async (exercise) => {
            const { data, error } = await supabase.rpc(
              "get_exercise_performance_history",
              { p_exercise_id: exercise.id },
            );

            if (error) throw error;

            const qualifyingWorkouts = new Set<string>();

            for (const set of (data ?? []) as PerformanceHistory[]) {
              if (
                dateRange !== "all" &&
                new Date(set.set_completed_at).getTime() < cutoff.getTime()
              ) {
                continue;
              }

              let valid = false;

              switch (exercise.tracking_type) {
                case "reps_weight":
                  valid = Number(set.weight_kg) > 0 && Number(set.reps) > 0;
                  break;
                case "reps":
                  valid = Number(set.reps) > 0;
                  break;
                case "duration":
                  valid = Number(set.duration_seconds) > 0;
                  break;
                case "distance":
                  valid = Number(set.distance_meters) > 0;
                  break;
              }

              if (valid) {
                qualifyingWorkouts.add(set.workout_id);
              }
            }

            return {
              exerciseId: exercise.id,
              exercise,
              history: (data ?? []) as PerformanceHistory[],
              eligible: qualifyingWorkouts.size >= 2,
            };
          }),
        );

        if (!cancelled) {
          setEligibleExerciseIds(
            results
              .filter((result) => result.eligible)
              .map((result) => result.exerciseId),
          );

          setAnalyticsHistory(
            results.flatMap(({ exercise, history }) =>
              history
                .filter(
                  (set) =>
                    dateRange === "all" ||
                    new Date(set.set_completed_at).getTime() >=
                      cutoff.getTime(),
                )
                .map((set) => ({
                  ...set,
                  exercise_id: exercise.id,
                  muscle_group: exercise.muscle_group,
                  tracking_type: exercise.tracking_type,
                })),
            ),
          );
        }
      } catch (error) {
        console.error("Unable to filter eligible exercises:", error);
        if (!cancelled) setEligibleExerciseIds([]);
      } finally {
        if (!cancelled) setEligibilityLoading(false);
      }
    }

    loadEligibleExercises();

    return () => {
      cancelled = true;
    };
  }, [exerciseHistory, dateRange]);

  // KEEP SELECTED EXERCISE ELIGIBLE
  useEffect(() => {
    if (eligibilityLoading) return;

    if (eligibleExerciseIds.length === 0) {
      setSelectedExerciseId("");
      return;
    }

    if (!eligibleExerciseIds.includes(selectedExerciseId)) {
      setSelectedExerciseId(eligibleExerciseIds[0]);
    }
  }, [eligibilityLoading, eligibleExerciseIds, selectedExerciseId]);

  // TRAINING DISTRIBUTION
  const trainingDistribution = Object.entries(
    analyticsHistory.reduce<Record<string, number>>((groups, set) => {
      if (set.tracking_type === "reps_weight" || set.tracking_type === "reps") {
        if (Number(set.reps) > 0) {
          const group = set.muscle_group || "Other";
          groups[group] = (groups[group] ?? 0) + 1;
        }
      } else if (
        set.tracking_type === "duration" &&
        Number(set.duration_seconds) > 0
      ) {
        const group = set.muscle_group || "Other";
        groups[group] = (groups[group] ?? 0) + 1;
      } else if (
        set.tracking_type === "distance" &&
        Number(set.distance_meters) > 0
      ) {
        const group = set.muscle_group || "Other";
        groups[group] = (groups[group] ?? 0) + 1;
      }

      return groups;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  const totalDistributionSets = trainingDistribution.reduce(
    (total, group) => total + group.value,
    0,
  );

  // WEEKLY CONSISTENCY
  const weeklyConsistency = Array.from({ length: 4 }, (_, index) => {
    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);

    const day = weekStart.getDay();
    weekStart.setDate(
      weekStart.getDate() - (day === 0 ? 6 : day - 1) - 7 * (3 - index),
    );

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const workouts = completedWorkouts.filter((workout) => {
      if (!workout.completed_at) return false;

      const date = new Date(workout.completed_at);
      return date >= weekStart && date < weekEnd;
    }).length;

    return {
      week: weekStart.toLocaleDateString("en-CA", {
        month: "short",
        day: "numeric",
      }),
      workouts,
    };
  });

  // WEEKLY TRAINING VOLUME
  const weeklyTrainingVolume = Array.from({ length: 8 }, (_, index) => {
    const weekStart = new Date();
    weekStart.setHours(0, 0, 0, 0);

    const day = weekStart.getDay();
    weekStart.setDate(
      weekStart.getDate() - (day === 0 ? 6 : day - 1) - 7 * (7 - index),
    );

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const volume = analyticsHistory.reduce((total, set) => {
      if (set.tracking_type !== "reps_weight" || !set.set_completed_at) {
        return total;
      }

      const date = new Date(set.set_completed_at);

      if (date < weekStart || date >= weekEnd) return total;

      const weight = Number(set.weight_kg);
      const reps = Number(set.reps);

      if (!Number.isFinite(weight) || !Number.isFinite(reps)) return total;
      if (weight <= 0 || reps <= 0) return total;

      return total + weight * reps;
    }, 0);

    return {
      week: weekStart.toLocaleDateString("en-CA", {
        month: "short",
        day: "numeric",
      }),
      volume: Number(
        (volume * (measurementSystem === "imperial" ? 2.20462262 : 1)).toFixed(
          1,
        ),
      ),
    };
  });

  // STRENGTH PROGRESSION
  const strengthBaselines = analyticsHistory.reduce<
    Record<string, { date: number; value: number }>
  >((baselines, set) => {
    if (set.tracking_type !== "reps_weight" || !set.set_completed_at) {
      return baselines;
    }

    const weight = Number(set.weight_kg);
    const reps = Number(set.reps);
    const date = new Date(set.set_completed_at).getTime();

    if (
      !Number.isFinite(weight) ||
      !Number.isFinite(reps) ||
      weight <= 0 ||
      reps <= 0 ||
      reps > 30 ||
      !Number.isFinite(date)
    ) {
      return baselines;
    }

    const estimated1RM = weight * (1 + reps / 30);
    const existing = baselines[set.exercise_id];

    if (!existing || date < existing.date) {
      baselines[set.exercise_id] = {
        date,
        value: estimated1RM,
      };
    }

    return baselines;
  }, {});

  const strengthProgression = weeklyTrainingVolume.map((week) => {
    const weekStart = new Date(`${week.week} ${new Date().getFullYear()}`);

    // Match the actual calendar week using the volume chart's chronological position.
    const currentWeekStart = new Date();
    currentWeekStart.setHours(0, 0, 0, 0);
    const day = currentWeekStart.getDay();

    currentWeekStart.setDate(
      currentWeekStart.getDate() -
        (day === 0 ? 6 : day - 1) -
        7 * (7 - weeklyTrainingVolume.indexOf(week)),
    );

    const weekEnd = new Date(currentWeekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const weeklyBest: Record<string, number> = {};

    analyticsHistory.forEach((set) => {
      if (set.tracking_type !== "reps_weight" || !set.set_completed_at) {
        return;
      }

      const date = new Date(set.set_completed_at);
      const weight = Number(set.weight_kg);
      const reps = Number(set.reps);

      if (
        date < currentWeekStart ||
        date >= weekEnd ||
        weight <= 0 ||
        reps <= 0 ||
        reps > 30
      ) {
        return;
      }

      const estimated1RM = weight * (1 + reps / 30);

      weeklyBest[set.exercise_id] = Math.max(
        weeklyBest[set.exercise_id] ?? 0,
        estimated1RM,
      );
    });

    const relativeProgress = Object.entries(weeklyBest)
      .filter(([exerciseId]) => strengthBaselines[exerciseId]?.value > 0)
      .map(
        ([exerciseId, value]) =>
          (value / strengthBaselines[exerciseId].value) * 100,
      );

    return {
      week: week.week,
      strengthIndex:
        relativeProgress.length > 0
          ? Number(
              (
                relativeProgress.reduce((total, value) => total + value, 0) /
                relativeProgress.length
              ).toFixed(1),
            )
          : null,
    };
  });
  const latestStrengthIndex =
    [...strengthProgression]
      .reverse()
      .find((week) => week.strengthIndex !== null)?.strengthIndex ?? null;

  const strengthPercentageChange =
    latestStrengthIndex === null ? null : latestStrengthIndex - 100;
  // SELECTED EXERCISE

  const selectedExercise = exerciseHistory.find(
    (exercise) => exercise.id === selectedExerciseId,
  );

  // EXERCISE NAME LOOKUP

  function getExerciseName(exerciseId: string): string {
    return (
      exerciseHistory.find((exercise) => exercise.id === exerciseId)?.name ??
      "Unknown Exercise"
    );
  }

  // PERSONAL RECORD VALUE FORMATTER

  function formatRecordValue(value: number, unit: string): string {
    switch (unit) {
      case "kg": {
        const weight =
          measurementSystem === "imperial" ? value * 2.20462262 : value;

        return `${Number(weight.toFixed(2))} ${
          measurementSystem === "imperial" ? "lbs" : "kg"
        }`;
      }

      case "reps":
        return `${value} reps`;

      case "seconds": {
        const totalSeconds = Math.round(value);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        if (hours > 0) {
          return `${hours}h ${minutes}m ${seconds}s`;
        }

        if (minutes > 0) {
          return `${minutes}m ${seconds}s`;
        }

        return `${seconds}s`;
      }

      case "meters": {
        const distance =
          value / (measurementSystem === "imperial" ? 1609.344 : 1000);

        return `${Number(distance.toFixed(3))} ${
          measurementSystem === "imperial" ? "mi" : "km"
        }`;
      }

      case "seconds/km": {
        const totalSeconds = Math.round(
          value * (measurementSystem === "imperial" ? 1.609344 : 1),
        );

        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${minutes}:${String(seconds).padStart(2, "0")} ${
          measurementSystem === "imperial" ? "min/mi" : "min/km"
        }`;
      }

      default:
        return `${value} ${unit}`;
    }
  }

  // PERSONAL RECORD DISPLAY LABELS

  const recordLabels: Record<PersonalRecord["record_type"], string> = {
    max_weight: "Heaviest Weight",
    max_reps: "Most Repetitions",
    max_volume: "Highest Set Volume",
    estimated_1rm: "Estimated 1RM",
    max_duration: "Longest Duration",
    max_distance: "Longest Distance",
    best_pace: "Fastest Pace",
  };

  // RECENT PERSONAL RECORD ACHIEVEMENTS

  const recentAchievements = [...personalRecords]
    .sort(
      (a, b) =>
        new Date(b.achieved_at).getTime() - new Date(a.achieved_at).getTime(),
    )
    .slice(0, 5);

  // PERSONAL RECORD MATCHING

  function isPersonalRecord(
    setId: string,
    recordType: PersonalRecord["record_type"],
  ): boolean {
    return personalRecords.some(
      (record) =>
        record.workout_set_id === setId && record.record_type === recordType,
    );
  }

  // DATE RANGE FILTERING

  function isWithinDateRange(date: string): boolean {
    if (dateRange === "all") {
      return true;
    }

    const cutoff = new Date();

    switch (dateRange) {
      case "7d":
        cutoff.setDate(cutoff.getDate() - 7);
        break;

      case "30d":
        cutoff.setDate(cutoff.getDate() - 30);
        break;

      case "90d":
        cutoff.setDate(cutoff.getDate() - 90);
        break;

      case "1y":
        cutoff.setFullYear(cutoff.getFullYear() - 1);
        break;
    }

    return new Date(date).getTime() >= cutoff.getTime();
  }

  // CHRONOLOGICAL SET HISTORY

  const chronologicalHistory = performanceHistory
    .map((set, index) => ({
      ...set,
      performanceNumber: index + 1,
    }))
    .filter((set) => isWithinDateRange(set.set_completed_at));

  // DURATION CHART DATA

  const durationChartData = chronologicalHistory
    .filter((set) => set.duration_seconds !== null)
    .map((set) => ({
      performance: set.performanceNumber,
      setId: set.workout_set_id,
      date: set.set_completed_at,
      duration: set.duration_seconds,
      isPR: isPersonalRecord(set.workout_set_id, "max_duration"),
    }));

  // WEIGHT CHART DATA

  const weightUnit = measurementSystem === "imperial" ? "lbs" : "kg";

  const weightChartData = chronologicalHistory
    .filter((set) => set.weight_kg !== null)
    .map((set) => ({
      performance: set.performanceNumber,
      setId: set.workout_set_id,
      date: set.set_completed_at,
      weight: Number(
        (
          Number(set.weight_kg) *
          (measurementSystem === "imperial" ? 2.20462262 : 1)
        ).toFixed(2),
      ),
      isPR: isPersonalRecord(set.workout_set_id, "max_weight"),
    }));

  // REPETITION CHART DATA

  const repetitionChartData = chronologicalHistory
    .filter((set) => set.reps !== null)
    .map((set) => ({
      performance: set.performanceNumber,
      setId: set.workout_set_id,
      date: set.set_completed_at,
      reps: Number(set.reps),
      isPR: isPersonalRecord(set.workout_set_id, "max_reps"),
    }));

  // DISTANCE CHART DATA

  const distanceUnit = measurementSystem === "imperial" ? "mi" : "km";

  const distanceChartData = chronologicalHistory
    .filter((set) => set.distance_meters !== null)
    .map((set) => ({
      performance: set.performanceNumber,
      setId: set.workout_set_id,
      date: set.set_completed_at,
      distance: Number(
        (
          Number(set.distance_meters) /
          (measurementSystem === "imperial" ? 1609.344 : 1000)
        ).toFixed(3),
      ),
      isPR: isPersonalRecord(set.workout_set_id, "max_distance"),
    }));

  // PACE CHART DATA

  const paceUnit = measurementSystem === "imperial" ? "min/mi" : "min/km";

  const paceChartData = chronologicalHistory
    .filter(
      (set) =>
        set.distance_meters !== null &&
        set.distance_meters > 0 &&
        set.duration_seconds !== null &&
        set.duration_seconds > 0,
    )
    .map((set) => ({
      performance: set.performanceNumber,
      setId: set.workout_set_id,
      date: set.set_completed_at,
      pace:
        (Number(set.duration_seconds) / Number(set.distance_meters)) *
        (measurementSystem === "imperial" ? 1609.344 : 1000),
      isPR: isPersonalRecord(set.workout_set_id, "best_pace"),
    }));

  // VOLUME CHART DATA

  const volumeChartData = chronologicalHistory
    .filter(
      (set) =>
        set.weight_kg !== null &&
        set.weight_kg > 0 &&
        set.reps !== null &&
        set.reps > 0,
    )
    .map((set) => ({
      performance: set.performanceNumber,
      setId: set.workout_set_id,
      date: set.set_completed_at,
      volume: Number(
        (
          Number(set.weight_kg) *
          Number(set.reps) *
          (measurementSystem === "imperial" ? 2.20462262 : 1)
        ).toFixed(2),
      ),
      isPR: isPersonalRecord(set.workout_set_id, "max_volume"),
    }));

  // ESTIMATED 1RM CHART DATA

  const estimated1RMChartData = chronologicalHistory
    .filter(
      (set) =>
        set.weight_kg !== null &&
        set.weight_kg > 0 &&
        set.reps !== null &&
        set.reps >= 1 &&
        set.reps <= 10,
    )
    .map((set) => {
      const weight = Number(set.weight_kg);
      const reps = Number(set.reps);

      const estimated1RM = reps === 1 ? weight : weight * (1 + reps / 30);

      return {
        performance: set.performanceNumber,
        setId: set.workout_set_id,
        date: set.set_completed_at,
        estimated1RM: Number(
          (
            estimated1RM * (measurementSystem === "imperial" ? 2.20462262 : 1)
          ).toFixed(2),
        ),
        isPR: isPersonalRecord(set.workout_set_id, "estimated_1rm"),
      };
    });

  // PROGRESSION CALCULATION

  function calculateProgression(
    startingValue: number,
    latestValue: number,
    lowerIsBetter = false,
  ): ProgressionSummary | null {
    if (
      !Number.isFinite(startingValue) ||
      !Number.isFinite(latestValue) ||
      startingValue <= 0 ||
      latestValue <= 0
    ) {
      return null;
    }

    const absoluteChange = lowerIsBetter
      ? startingValue - latestValue
      : latestValue - startingValue;

    const percentageChange = (absoluteChange / startingValue) * 100;

    const trend: ProgressionSummary["trend"] =
      absoluteChange > 0
        ? "improving"
        : absoluteChange < 0
          ? "declining"
          : "stable";

    return {
      startingValue,
      latestValue,
      absoluteChange,
      percentageChange,
      trend,
    };
  }

  // WORKOUT-LEVEL PERFORMANCE

  function getWorkoutBestValues(
    getValue: (set: PerformanceHistory) => number | null,
    lowerIsBetter = false,
  ): number[] {
    const workoutValues = new Map<string, { value: number; date: number }>();

    for (const set of chronologicalHistory) {
      const value = getValue(set);

      if (value === null || !Number.isFinite(value) || value <= 0) {
        continue;
      }

      const existing = workoutValues.get(set.workout_id);

      const isBetter =
        !existing ||
        (lowerIsBetter ? value < existing.value : value > existing.value);

      if (isBetter) {
        workoutValues.set(set.workout_id, {
          value,
          date: new Date(
            set.workout_completed_at ?? set.set_completed_at,
          ).getTime(),
        });
      }
    }

    return Array.from(workoutValues.values())
      .sort((a, b) => a.date - b.date)
      .map((workout) => workout.value);
  }

  // WORKOUT PROGRESSION SUMMARY

  function getWorkoutProgression(
    getValue: (set: PerformanceHistory) => number | null,
    lowerIsBetter = false,
  ): ProgressionSummary | null {
    const workoutValues = getWorkoutBestValues(getValue, lowerIsBetter);

    if (workoutValues.length < 2) {
      return null;
    }

    return calculateProgression(
      workoutValues[0],
      workoutValues[workoutValues.length - 1],
      lowerIsBetter,
    );
  }

  // WEIGHT PROGRESSION

  const weightProgression =
    selectedExercise?.tracking_type === "reps_weight"
      ? getWorkoutProgression((set) =>
          set.weight_kg !== null ? Number(set.weight_kg) : null,
        )
      : null;

  // WORKOUT-TO-WORKOUT WEIGHT COMPARISON

  const strengthWorkoutComparisons = (() => {
    if (selectedExercise?.tracking_type !== "reps_weight") {
      return [];
    }

    const workoutValues = new Map<string, { weight: number; date: number }>();

    for (const set of chronologicalHistory) {
      const weight = Number(set.weight_kg);

      if (!Number.isFinite(weight) || weight <= 0) {
        continue;
      }

      const existing = workoutValues.get(set.workout_id);

      if (!existing || weight > existing.weight) {
        workoutValues.set(set.workout_id, {
          weight,
          date: new Date(
            set.workout_completed_at ?? set.set_completed_at,
          ).getTime(),
        });
      }
    }

    const workouts = Array.from(workoutValues.values()).sort(
      (a, b) => a.date - b.date,
    );

    return workouts.slice(1).map((workout, index) => {
      const previousWeight = workouts[index].weight;

      return {
        date: workout.date,
        previousWeight,
        currentWeight: workout.weight,
        change:
          workout.weight > previousWeight
            ? "increased"
            : workout.weight < previousWeight
              ? "decreased"
              : "no_change",
      };
    });
  })();

  // REPETITION PROGRESSION

  const repetitionProgression =
    selectedExercise?.tracking_type === "reps_weight" ||
    selectedExercise?.tracking_type === "reps"
      ? getWorkoutProgression((set) =>
          set.reps !== null ? Number(set.reps) : null,
        )
      : null;
  // TRAINING VOLUME PROGRESSION

  function getVolumeProgression(): ProgressionSummary | null {
    if (selectedExercise?.tracking_type !== "reps_weight") {
      return null;
    }

    const workoutVolumes = new Map<string, { value: number; date: number }>();

    for (const set of chronologicalHistory) {
      const weight = Number(set.weight_kg);
      const reps = Number(set.reps);

      if (
        !Number.isFinite(weight) ||
        !Number.isFinite(reps) ||
        weight <= 0 ||
        reps <= 0
      ) {
        continue;
      }

      const volume = weight * reps;
      const existing = workoutVolumes.get(set.workout_id);

      workoutVolumes.set(set.workout_id, {
        value: (existing?.value ?? 0) + volume,
        date: new Date(
          set.workout_completed_at ?? set.set_completed_at,
        ).getTime(),
      });
    }

    const volumes = Array.from(workoutVolumes.values())
      .sort((a, b) => a.date - b.date)
      .map((workout) => workout.value);

    if (volumes.length < 2) {
      return null;
    }

    return calculateProgression(volumes[0], volumes[volumes.length - 1]);
  }

  const volumeProgression = getVolumeProgression();

  // DURATION PROGRESSION

  const durationProgression =
    selectedExercise?.tracking_type === "duration" ||
    selectedExercise?.tracking_type === "distance"
      ? getWorkoutProgression((set) =>
          set.duration_seconds !== null ? Number(set.duration_seconds) : null,
        )
      : null;

  // PACE PROGRESSION

  const paceProgression =
    selectedExercise?.tracking_type === "distance"
      ? getWorkoutProgression((set) => {
          const duration = Number(set.duration_seconds);
          const distance = Number(set.distance_meters);

          if (
            !Number.isFinite(duration) ||
            !Number.isFinite(distance) ||
            duration <= 0 ||
            distance <= 0
          ) {
            return null;
          }

          return (duration / distance) * 1000;
        }, true)
      : null;

  // ESTIMATED 1RM PROGRESSION

  const estimated1RMProgression =
    selectedExercise?.tracking_type === "reps_weight"
      ? getWorkoutProgression((set) => {
          const weight = Number(set.weight_kg);
          const reps = Number(set.reps);

          if (
            !Number.isFinite(weight) ||
            !Number.isFinite(reps) ||
            weight <= 0 ||
            reps < 1 ||
            reps > 10
          ) {
            return null;
          }

          return reps === 1 ? weight : weight * (1 + reps / 30);
        })
      : null;

  // DISTANCE PROGRESSION

  const distanceProgression =
    selectedExercise?.tracking_type === "distance"
      ? getWorkoutProgression((set) =>
          set.distance_meters !== null ? Number(set.distance_meters) : null,
        )
      : null;

  // PROGRESSION DISPLAY METRICS

  const progressionMetrics = [
    {
      id: "weight",
      label: "Weight Progression",
      unit: "kg",
      progression: weightProgression,
    },
    {
      id: "repetitions",
      label: "Repetition Progression",
      unit: "reps",
      progression: repetitionProgression,
    },
    {
      id: "volume",
      label: "Training Volume Progression",
      unit: "kg",
      progression: volumeProgression,
    },
    {
      id: "duration",
      label: "Duration Progression",
      unit: "seconds",
      progression: durationProgression,
    },
    {
      id: "distance",
      label: "Distance Progression",
      unit: "meters",
      progression: distanceProgression,
    },
    {
      id: "pace",
      label: "Pace Progression",
      unit: "seconds/km",
      progression: paceProgression,
    },
    {
      id: "estimated_1rm",
      label: "Estimated 1RM Progression",
      unit: "kg",
      progression: estimated1RMProgression,
    },
  ].filter((metric) => metric.progression !== null);

  // ACTIVE PERFORMANCE CHART DATA
  let activeMetricLabel = "";
  let activeMetricUnit = "";
  let activeChartColor = "#3B82F6";
  let activeProgression: ProgressionSummary | null = null;

  let activeChartData: {
    performance: number;
    setId: string;
    date: string;
    value: number;
    isPR: boolean;
  }[] = [];

  if (selectedExercise?.tracking_type === "reps_weight") {
    if (chartMetric === "weight") {
      activeMetricLabel = "Weight";
      activeMetricUnit = weightUnit;
      activeChartColor = "#FACC15";
      activeProgression = weightProgression;

      activeChartData = weightChartData.map((item) => ({
        ...item,
        value: item.weight,
      }));
    } else if (chartMetric === "reps") {
      activeMetricLabel = "Repetitions";
      activeMetricUnit = "reps";
      activeChartColor = "#A78BFA";
      activeProgression = repetitionProgression;

      activeChartData = repetitionChartData.map((item) => ({
        ...item,
        value: item.reps,
      }));
    } else if (chartMetric === "volume") {
      activeMetricLabel = "Training Volume";
      activeMetricUnit = weightUnit;
      activeChartColor = "#22D3EE";
      activeProgression = volumeProgression;

      activeChartData = volumeChartData.map((item) => ({
        ...item,
        value: item.volume,
      }));
    } else if (chartMetric === "estimated1RM") {
      activeMetricLabel = "Estimated 1RM";
      activeMetricUnit = weightUnit;
      activeChartColor = "#F97316";
      activeProgression = estimated1RMProgression;

      activeChartData = estimated1RMChartData.map((item) => ({
        ...item,
        value: item.estimated1RM,
      }));
    }
  } else if (selectedExercise?.tracking_type === "reps") {
    activeMetricLabel = "Repetitions";
    activeMetricUnit = "reps";
    activeChartColor = "#A78BFA";
    activeProgression = repetitionProgression;

    activeChartData = repetitionChartData.map((item) => ({
      ...item,
      value: item.reps,
    }));
  } else if (selectedExercise?.tracking_type === "duration") {
    activeMetricLabel = "Duration";
    activeMetricUnit = "seconds";
    activeChartColor = "#22D3EE";
    activeProgression = durationProgression;

    activeChartData = durationChartData.map((item) => ({
      ...item,
      value: Number(item.duration),
    }));
  } else if (selectedExercise?.tracking_type === "distance") {
    activeMetricLabel = "Distance";
    activeMetricUnit = distanceUnit;
    activeChartColor = "#F97316";
    activeProgression = distanceProgression;

    activeChartData = distanceChartData.map((item) => ({
      ...item,
      value: item.distance,
    }));
  }

  // PERFORMANCE CHART SUMMARY
  const latestChartValue =
    activeChartData.length > 0
      ? activeChartData[activeChartData.length - 1].value
      : null;

  const bestChartValue =
    activeChartData.length > 0
      ? Math.max(...activeChartData.map((item) => item.value))
      : null;

  // THREE-PERFORMANCE MOVING AVERAGE
  const chartDisplayData = activeChartData.map((item, index, data) => {
    const windowStart = Math.max(0, index - 2);
    const recentValues = data
      .slice(windowStart, index + 1)
      .map((entry) => entry.value);

    const trendValue =
      recentValues.reduce((total, value) => total + value, 0) /
      recentValues.length;

    return {
      ...item,
      trendValue: Number(trendValue.toFixed(2)),
      formattedDate: `${new Date(item.date).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      })} · ${index + 1}`,
    };
  });

  // PROGRESSION DISPLAY FORMATTERS

  function formatProgressionPercentage(value: number): string {
    const rounded = Number(value.toFixed(2));

    return `${rounded > 0 ? "+" : ""}${rounded}%`;
  }

  function formatProgressionChange(value: number, unit: string): string {
    const sign = value > 0 ? "+" : value < 0 ? "-" : "";

    return `${sign}${formatRecordValue(Math.abs(value), unit)}`;
  }
  // EXERCISE CHANGE HANDLER

  function handleExerciseChange(exerciseId: string) {
    if (exerciseId === selectedExerciseId) return;

    setPerformanceHistory([]);
    setPerformanceError("");
    setPerformanceLoading(Boolean(exerciseId));
    setSelectedExerciseId(exerciseId);
  }

  // PAGE LOADING STATE

  if (loading) {
    return (
      <div
        role='status'
        aria-label='Loading progress'
        className='flex min-h-[70vh] items-center justify-center'
      >
        <Loader2
          size={32}
          className='animate-spin text-[#A4FF00]'
        />
      </div>
    );
  }

  // PAGE ERROR STATE

  if (error) {
    return (
      <main className='mx-auto max-w-6xl px-4 py-10'>
        <div
          role='alert'
          className='flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-red-400'
        >
          <AlertCircle
            size={20}
            className='shrink-0'
          />

          {error}
        </div>
      </main>
    );
  }

  // PAGE CONTENT

  return (
    <main className='mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10 '>
      {/* PAGE HEADER */}

      <div className='mb-8'>
        <p className='mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#8E8E93] uppercase'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#A4FF00]' />
          Performance
        </p>

        <h1 className='bg-gradient-to-r from-white via-white to-zinc-300 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl'>
          Your Progress
        </h1>

        <p className='mt-2 text-sm text-zinc-400'>
          Track your performance and celebrate your achievements.
        </p>
      </div>

      {/* TRAINING SUMMARY */}

      <div className='mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4'>
        {/* COMPLETED WORKOUTS */}

        <div className='group relative overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C20] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] hover:border-white/25'>
          <div className='mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#252529]'>
            <Dumbbell
              size={20}
              className='text-[#A4FF00]'
            />
          </div>

          <p className='text-2xl font-extrabold text-white tabular-nums sm:text-3xl'>
            {summary.completedWorkouts}
          </p>

          <p className='mt-2 text-xs font-medium text-zinc-400 sm:text-sm'>
            Completed Workouts
          </p>
        </div>

        {/* PERSONAL RECORDS */}

        <div className='group relative overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C20] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] hover:border-[#FACC15]/35'>
          <div className='mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#FACC15]/25 bg-[#FACC15]/10 shadow-[0_0_18px_-6px_rgba(250,204,21,0.35)]'>
            <Trophy
              size={20}
              className='text-[#FACC15]'
            />
          </div>

          <p className='text-2xl font-extrabold text-white tabular-nums sm:text-3xl'>
            {summary.personalRecords}
          </p>

          <p className='mt-2 text-xs font-medium text-zinc-400 sm:text-sm'>
            PR Achievements
          </p>
        </div>

        {/* TRAINING TIME */}

        <div className='group relative overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C20] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] hover:border-white/25'>
          <div className='mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#252529]'>
            <Clock
              size={20}
              className='text-[#A4FF00]'
            />
          </div>

          <p className='text-2xl font-extrabold text-white tabular-nums sm:text-3xl'>
            {formatTrainingTime(summary.totalTrainingSeconds)}
          </p>

          <p className='mt-2 text-xs font-medium text-zinc-400 sm:text-sm'>
            Total Training Time
          </p>
        </div>

        {/* WEEKLY STREAK */}

        <div className='group relative overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C20] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] hover:border-white/25'>
          <div className='mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#252529]'>
            <Flame
              size={20}
              className='text-[#A4FF00]'
            />
          </div>

          <p className='text-2xl font-extrabold text-white tabular-nums sm:text-3xl'>
            {summary.currentStreak}{" "}
            {summary.currentStreak === 1 ? "week" : "weeks"}
          </p>

          <p className='mt-2 text-xs font-medium text-zinc-400 sm:text-sm'>
            Current Streak
          </p>
        </div>
      </div>

      {/* HISTORICAL TRAINING ANALYTICS */}
      <section className='mt-8 space-y-4'>
        <div>
          <h2 className='text-xl font-semibold text-white'>
            Training Analytics
          </h2>
          <p className='mt-1 text-sm text-white/50'>
            Insights from your completed workout history.
          </p>
        </div>

        <div className='grid grid-cols-2 gap-3 sm:gap-4'>
          {/* TRAINING DISTRIBUTION */}
          <div className='flex min-h-[250px] flex-col rounded-2xl border border-white/10 bg-[#1C1C20] p-3 sm:min-h-[280px] sm:p-5 lg:p-6'>
            <h3 className='text-sm font-semibold text-white sm:text-base'>
              Training Distribution
            </h3>
            <p className='mt-1 text-[10px] leading-snug text-white/50 sm:text-xs'>
              Share of recorded sets by muscle group
            </p>

            {totalDistributionSets > 0 ? (
              <>
                <div className='mt-3 h-36 sm:h-48 lg:h-56'>
                  <ResponsiveContainer
                    width='100%'
                    height='100%'
                  >
                    <PieChart>
                      <Pie
                        data={trainingDistribution}
                        dataKey='value'
                        nameKey='name'
                        innerRadius={38}
                        outerRadius={55}
                        paddingAngle={3}
                        stroke='none'
                      >
                        {trainingDistribution.map((entry, index) => {
                          const colors = [
                            "#BF8BFF",
                            "#5E9BFF",
                            "#FFB454",
                            "#A4FF00",
                            "#FF6B8A",
                            "#55D6BE",
                            "#FACC15",
                          ];

                          return (
                            <Cell
                              key={entry.name}
                              fill={colors[index % colors.length]}
                            />
                          );
                        })}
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
                  {trainingDistribution.map((group, index) => {
                    const colors = [
                      "#BF8BFF",
                      "#5E9BFF",
                      "#FFB454",
                      "#A4FF00",
                      "#FF6B8A",
                      "#55D6BE",
                      "#FACC15",
                    ];

                    const percentage =
                      (group.value / totalDistributionSets) * 100;

                    return (
                      <div
                        key={group.name}
                        className='flex min-w-0 items-center gap-2 text-xs'
                      >
                        <span
                          className='h-2 w-2 shrink-0 rounded-full'
                          style={{
                            backgroundColor: colors[index % colors.length],
                          }}
                        />
                        <span className='truncate text-white/65'>
                          {group.name}
                        </span>
                        <span className='ml-auto text-white/40'>
                          {percentage.toFixed(0)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className='flex h-64 items-center justify-center text-center text-sm text-white/40'>
                Complete workouts with recorded sets to see your training
                distribution.
              </div>
            )}
          </div>

          {/* STRENGTH PROGRESSION */}
          <div className='flex min-h-[250px] flex-col rounded-2xl border border-white/10 bg-[#1C1C20] p-3 sm:min-h-[280px] sm:p-5 lg:p-6'>
            <h3 className='text-sm font-semibold text-white sm:text-base'>
              Strength Progression
            </h3>
            <p className='mt-1 text-[10px] leading-snug text-white/50 sm:text-xs'>
              Normalized estimated strength across exercises
            </p>

            {latestStrengthIndex !== null ? (
              <>
                <div className='mt-4'>
                  <p className='text-3xl font-semibold text-[#5E9BFF]'>
                    {strengthPercentageChange !== null
                      ? `${strengthPercentageChange >= 0 ? "+" : ""}${strengthPercentageChange.toFixed(1)}%`
                      : "—"}
                  </p>
                  <p className='text-xs text-white/40'>
                    Change from historical baseline
                  </p>
                </div>

                <div className='mt-3 h-36 sm:h-44 lg:h-48'>
                  <ResponsiveContainer
                    width='100%'
                    height='100%'
                  >
                    <LineChart data={strengthProgression}>
                      <CartesianGrid
                        stroke='rgba(255,255,255,0.07)'
                        vertical={false}
                      />
                      <XAxis
                        dataKey='week'
                        tick={{ fill: "#8E8E93", fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={["auto", "auto"]}
                        tick={{ fill: "#8E8E93", fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        width={42}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1C1C20",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: "12px",
                          color: "#fff",
                        }}
                        formatter={(value) => [
                          value === null
                            ? "No data"
                            : `${Number(value).toFixed(1)}`,
                          "Strength index",
                        ]}
                      />
                      <Line
                        type='monotone'
                        dataKey='strengthIndex'
                        stroke='#5E9BFF'
                        strokeWidth={2.5}
                        connectNulls={false}
                        dot={false}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className='mt-2 text-[11px] text-white/35'>
                  100 represents your first recorded estimated strength for each
                  exercise.
                </p>
              </>
            ) : (
              <div className='flex h-64 items-center justify-center text-center text-sm text-white/40'>
                More resistance training history is needed to show strength
                progression.
              </div>
            )}
          </div>

          {/* WEEKLY CONSISTENCY */}
          <div className='flex min-h-[250px] flex-col rounded-2xl border border-white/10 bg-[#1C1C20] p-3 sm:min-h-[280px] sm:p-5 lg:p-6'>
            <h3 className='text-sm font-semibold text-white sm:text-base'>
              Weekly Consistency
            </h3>
            <p className='mt-1 text-[10px] leading-snug text-white/50 sm:text-xs'>
              Completed workouts over the last four weeks
            </p>

            <div className='mt-3 h-36 sm:h-48 lg:h-56'>
              <ResponsiveContainer
                width='100%'
                height='100%'
              >
                <AreaChart data={weeklyConsistency}>
                  <defs>
                    <linearGradient
                      id='consistencyGradient'
                      x1='0'
                      y1='0'
                      x2='0'
                      y2='1'
                    >
                      <stop
                        offset='0%'
                        stopColor='#BF8BFF'
                        stopOpacity={0.4}
                      />
                      <stop
                        offset='95%'
                        stopColor='#BF8BFF'
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    stroke='rgba(255,255,255,0.07)'
                    vertical={false}
                  />
                  <XAxis
                    dataKey='week'
                    tick={{ fill: "#8E8E93", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, "auto"]}
                    tick={{ fill: "#8E8E93", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    width={28}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1C1C20",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "12px",
                      color: "#fff",
                    }}
                    formatter={(value) => [Number(value), "Workouts"]}
                  />
                  <Area
                    type='monotone'
                    dataKey='workouts'
                    stroke='#BF8BFF'
                    strokeWidth={2.5}
                    fill='url(#consistencyGradient)'
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* TRAINING VOLUME */}
          <div className='flex min-h-[250px] flex-col rounded-2xl border border-white/10 bg-[#1C1C20] p-3 sm:min-h-[280px] sm:p-5 lg:p-6'>
            <h3 className='text-sm font-semibold text-white sm:text-base'>
              Training Volume
            </h3>
            <p className='mt-1 text-[10px] leading-snug text-white/50 sm:text-xs'>
              Weekly resistance training workload (
              {measurementSystem === "imperial" ? "lb" : "kg"} × reps)
            </p>

            {weeklyTrainingVolume.some((week) => week.volume > 0) ? (
              <div className='mt-3 h-36 sm:h-48 lg:h-56'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <BarChart data={weeklyTrainingVolume}>
                    <CartesianGrid
                      stroke='rgba(255,255,255,0.07)'
                      vertical={false}
                    />
                    <XAxis
                      dataKey='week'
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
                        `${Number(value).toLocaleString()} ${measurementSystem === "imperial" ? "lb" : "kg"} × reps`,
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
                Complete resistance training sets to see your weekly volume.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SHARE MY PROGRESS */}
      <section className='mb-8 mt-8 rounded-2xl border border-white/10 bg-[#1C1C20] p-5 sm:p-6'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <div className='flex items-center gap-3'>
              <Share2
                size={22}
                className='text-white'
              />
              <h2 className='text-xl font-bold'>Share Progress</h2>
            </div>
            <p className='mt-2 text-sm text-zinc-400'>
              Celebrate training achievements and share your progress.
            </p>
          </div>

          <button
            type='button'
            onClick={() => setShowShareCard(!showShareCard)}
            className='inline-flex items-center justify-center gap-2 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-5 py-3 text-sm font-bold text-black transition hover:brightness-110'
          >
            <Share2 size={17} />
            {showShareCard ? "Close Share Options" : "Share Options"}
          </button>
        </div>

        {showShareCard && (
          <div className='mt-6 border-t border-white/10 pt-6'>
            <h3 className='mb-3 text-sm font-semibold text-white'>
              Choose what to share
            </h3>

            <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
              {(
                [
                  ["workouts", "Completed Workouts"],
                  ["personalRecords", "Personal Records"],
                  ["trainingTime", "Training Time"],
                  ["streak", "Weekly Streak"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className='flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-[#111113] p-3 text-sm text-zinc-300'
                >
                  <input
                    type='checkbox'
                    checked={shareOptions[key]}
                    onChange={(event) =>
                      setShareOptions((previous) => ({
                        ...previous,
                        [key]: event.target.checked,
                      }))
                    }
                    className='h-4 w-4 accent-[#A4FF00]'
                  />
                  {label}
                </label>
              ))}
            </div>

            <div
              ref={shareCardRef}
              className='relative mx-auto mt-6 flex aspect-[9/16] w-full max-w-[540px] flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#252529] via-[#111113] to-[#080808] p-8 sm:p-10 shadow-xl shadow-black/30'
            >
              <div className='flex items-center justify-between'>
                <p className='text-sm font-black uppercase tracking-[0.3em] text-white'>
                  SYNTRAFIT
                </p>
                <div className='h-1.5 w-12 rounded-full bg-[#8E8E93]' />
              </div>
              <h3 className='mt-4 text-4xl font-black leading-tight tracking-tight text-white'>
                MY TRAINING
                <span className='block text-white'>PROGRESS</span>
              </h3>
              <p className='mt-1 text-sm text-zinc-400'>
                Every workout counts.
              </p>

              <div className='my-auto grid grid-cols-2 gap-x-5 gap-y-10 py-10'>
                {shareOptions.workouts && (
                  <div>
                    <p className='text-5xl font-black tracking-tight text-white'>
                      {summary.completedWorkouts}
                    </p>
                    <p className='mt-2 text-sm font-semibold uppercase tracking-wider text-zinc-400'>
                      Completed Workouts
                    </p>
                  </div>
                )}

                {shareOptions.personalRecords && (
                  <div>
                    <p className='text-5xl font-black tracking-tight text-[#FACC15]'>
                      {summary.personalRecords}
                    </p>
                    <p className='mt-2 text-sm font-semibold uppercase tracking-wider text-zinc-400'>
                      Personal Records
                    </p>
                  </div>
                )}

                {shareOptions.trainingTime && (
                  <div>
                    <p className='text-5xl font-black tracking-tight text-white'>
                      {formatTrainingTime(summary.totalTrainingSeconds)}
                    </p>
                    <p className='mt-2 text-sm font-semibold uppercase tracking-wider text-zinc-400'>
                      Training Time
                    </p>
                  </div>
                )}

                {shareOptions.streak && (
                  <div>
                    <p className='text-5xl font-black tracking-tight text-white'>
                      {summary.currentStreak}
                    </p>
                    <p className='mt-2 text-sm font-semibold uppercase tracking-wider text-zinc-400'>
                      Week Streak
                    </p>
                  </div>
                )}
              </div>

              <div className='border-t border-white/10 pt-6'>
                <p className='text-lg font-bold text-white'>
                  STRONGER EVERY SESSION.
                </p>
                <p className='mt-2 text-xs font-medium uppercase tracking-[0.2em] text-[#8E8E93]'>
                  BUILT WITH SYNTRAFIT
                </p>
              </div>
            </div>

            {shareError && (
              <p className='mt-3 text-sm text-red-400'>{shareError}</p>
            )}

            <div className='mt-4 flex flex-col gap-3 sm:flex-row'>
              <button
                type='button'
                onClick={downloadShareCard}
                className='flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10'
              >
                Download PNG
              </button>

              <button
                type='button'
                onClick={shareProgressCard}
                className='flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-5 py-3 text-sm font-bold text-black transition hover:brightness-110'
              >
                <Share2 size={17} />
                Share Progress
              </button>
            </div>
          </div>
        )}
      </section>

      {/* EXERCISE PERFORMANCE */}

      <div className='mb-8 rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6'>
        <h2 className='text-xl font-bold'>Exercise Performance</h2>

        <p className='mt-1 text-sm text-zinc-400'>
          Track your performance over time.
        </p>

        {/* EXERCISE SELECTOR */}

        <div className='mt-5'>
          <label
            htmlFor='exercise-selector'
            className='mb-2 block text-sm font-medium text-zinc-400'
          >
            Select Exercise
          </label>

          <select
            id='exercise-selector'
            value={selectedExerciseId}
            onChange={(e) => handleExerciseChange(e.target.value)}
            disabled={eligibilityLoading || eligibleExerciseIds.length === 0}
            className='w-full rounded-xl border border-white/10 bg-[#1C1C20] px-4 py-3 text-sm text-white outline-none focus:border-white/30 disabled:opacity-50'
          >
            {eligibilityLoading && (
              <option value=''>Checking workout history...</option>
            )}

            {!eligibilityLoading && eligibleExerciseIds.length === 0 && (
              <option value=''>No exercises with enough history</option>
            )}

            {!eligibilityLoading &&
              exerciseHistory
                .filter((exercise) => eligibleExerciseIds.includes(exercise.id))
                .map((exercise) => (
                  <option
                    key={exercise.id}
                    value={exercise.id}
                  >
                    {exercise.name}
                  </option>
                ))}
          </select>
        </div>

        {/* DATE RANGE SELECTOR */}

        {exerciseHistory.length > 0 && (
          <div className='mt-5'>
            <p className='mb-2 text-sm font-medium text-zinc-400'>Date Range</p>

            <div className='grid grid-cols-5 gap-2'>
              {(
                [
                  { value: "7d", label: "7D" },
                  { value: "30d", label: "30D" },
                  { value: "90d", label: "90D" },
                  { value: "1y", label: "1Y" },
                  { value: "all", label: "All" },
                ] as { value: DateRange; label: string }[]
              ).map((range) => (
                <button
                  key={range.value}
                  type='button'
                  aria-pressed={dateRange === range.value}
                  onClick={() => setDateRange(range.value)}
                  className={`rounded-lg border px-2 py-2.5 text-sm font-semibold transition-colors ${
                    dateRange === range.value
                      ? "border-white/30 bg-[#252529] text-white"
                      : "border-white/10 bg-[#111113] text-zinc-400 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {!eligibilityLoading &&
          !performanceLoading &&
          exerciseHistory.length > 0 &&
          eligibleExerciseIds.length === 0 && (
            <div className='mt-5 rounded-xl border border-white/10 bg-[#080808] p-6 text-center'>
              <Clock
                size={28}
                className='mx-auto mb-3 text-zinc-500'
              />
              <p className='font-semibold text-white'>
                Not enough workout history
              </p>
              <p className='mt-2 text-sm text-zinc-400'>
                Select a wider date range. An exercise needs at least two
                completed workouts with valid performance data to display
                progression.
              </p>
            </div>
          )}

        {/* PERFORMANCE LOADING STATE */}

        {performanceLoading && (
          <div
            role='status'
            aria-label='Loading exercise performance'
            className='flex items-center justify-center py-8'
          >
            <Loader2
              size={24}
              className='animate-spin text-[#A4FF00]'
            />
          </div>
        )}

        {/* PERFORMANCE ERROR STATE */}

        {!performanceLoading && performanceError && (
          <div
            role='alert'
            className='mt-4 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400'
          >
            <AlertCircle
              size={20}
              className='shrink-0'
            />

            {performanceError}
          </div>
        )}

        {/* PERFORMANCE HISTORY COUNT */}

        {selectedExercise && !performanceLoading && !performanceError && (
          <p className='mt-3 text-sm text-zinc-400'>
            {chronologicalHistory.length} recorded{" "}
            {chronologicalHistory.length === 1 ? "set" : "sets"}
          </p>
        )}

        {/* EMPTY DATE RANGE STATE */}

        {selectedExercise &&
          !performanceLoading &&
          !performanceError &&
          chronologicalHistory.length === 0 && (
            <div className='mt-5 rounded-xl border border-white/10 bg-[#080808] p-6 text-center'>
              <Clock
                size={28}
                className='mx-auto mb-3 text-zinc-500'
              />

              <p className='font-semibold text-white'>No performance data</p>

              <p className='mt-2 text-sm text-zinc-400'>
                No recorded sets were found within the selected date range.
              </p>

              {dateRange !== "all" && (
                <button
                  type='button'
                  onClick={() => setDateRange("all")}
                  className='mt-4 text-sm font-semibold text-[#A4FF00] hover:underline'
                >
                  View all history
                </button>
              )}
            </div>
          )}

        {/* CONSOLIDATED PERFORMANCE CHART */}
        {selectedExercise &&
          !performanceLoading &&
          !performanceError &&
          activeChartData.length > 0 && (
            <div className='mt-6 rounded-2xl border border-white/10 bg-[#1C1C20] p-4 sm:p-6'>
              <div className='flex flex-wrap items-start justify-between gap-4'>
                <div>
                  <p className='text-sm text-zinc-400'>
                    Latest {activeMetricLabel}
                  </p>
                  <p className='mt-1 text-3xl font-bold tracking-tight text-white'>
                    {formatRecordValue(latestChartValue ?? 0, activeMetricUnit)}
                  </p>
                </div>

                <div className='text-right'>
                  <p className='text-xs text-zinc-500'>Personal best</p>
                  <p className='mt-1 text-lg font-semibold text-[#FACC15]'>
                    {formatRecordValue(bestChartValue ?? 0, activeMetricUnit)}
                  </p>
                </div>
              </div>

              {activeProgression && (
                <div className='mt-4 flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-3'>
                  <span className='text-sm text-zinc-400'>
                    Change over selected period
                  </span>
                  <span
                    className={`text-sm font-semibold ${
                      activeProgression.trend === "improving"
                        ? "text-[#34D399]"
                        : activeProgression.trend === "declining"
                          ? "text-[#F87171]"
                          : "text-zinc-300"
                    }`}
                  >
                    {formatProgressionPercentage(
                      activeProgression.percentageChange,
                    )}
                  </span>
                </div>
              )}

              {selectedExercise.tracking_type === "reps_weight" && (
                <div className='mt-5 grid grid-cols-4 gap-2'>
                  {(
                    [
                      { value: "weight", label: "Weight" },
                      { value: "reps", label: "Reps" },
                      { value: "volume", label: "Volume" },
                      { value: "estimated1RM", label: "Est. 1RM" },
                    ] as {
                      value: typeof chartMetric;
                      label: string;
                    }[]
                  ).map((metric) => (
                    <button
                      key={metric.value}
                      type='button'
                      onClick={() => setChartMetric(metric.value)}
                      aria-pressed={chartMetric === metric.value}
                      className={`rounded-lg border px-1 py-2 text-xs font-semibold transition-colors ${
                        chartMetric === metric.value
                          ? "border-white/30 bg-white/10 text-white"
                          : "border-white/10 bg-transparent text-zinc-500 hover:text-white"
                      }`}
                    >
                      {metric.label}
                    </button>
                  ))}
                </div>
              )}

              <div className='mt-6 h-[260px] w-full min-w-0'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <ComposedChart
                    data={chartDisplayData}
                    margin={{ top: 12, right: 4, left: -20, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient
                        id='weightAreaGradient'
                        x1='0'
                        y1='0'
                        x2='0'
                        y2='1'
                      >
                        <stop
                          offset='0%'
                          stopColor='#FACC15'
                          stopOpacity={0.4}
                        />
                        <stop
                          offset='95%'
                          stopColor='#FACC15'
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray='3 3'
                      stroke='rgba(255,255,255,0.07)'
                      vertical={false}
                    />
                    <XAxis
                      dataKey='formattedDate'
                      tick={{ fill: "#71717A", fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={24}
                    />
                    <YAxis
                      tick={{ fill: "#71717A", fontSize: 10 }}
                      tickLine={false}
                      axisLine={false}
                      width={42}
                      domain={["auto", "auto"]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#18181B",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                        fontSize: "12px",
                      }}
                      labelStyle={{ color: "#A1A1AA" }}
                      formatter={(value, name) => [
                        formatRecordValue(Number(value), activeMetricUnit),
                        name === "trendValue"
                          ? "Progression"
                          : activeMetricLabel,
                      ]}
                    />
                    {chartMetric === "weight" ? (
                      <Area
                        type='monotone'
                        dataKey='value'
                        name={activeMetricLabel}
                        stroke='#FACC15'
                        strokeWidth={2.5}
                        fill='url(#weightAreaGradient)'
                        activeDot={{
                          r: 5,
                          fill: "#FACC15",
                          stroke: "#18181B",
                          strokeWidth: 2,
                        }}
                        dot={false}
                      />
                    ) : (
                      <Bar
                        dataKey='value'
                        name={activeMetricLabel}
                        fill={activeChartColor}
                        radius={[4, 4, 0, 0]}
                        maxBarSize={28}
                        minPointSize={3}
                      >
                        {chartDisplayData.map((entry) => (
                          <Cell
                            key={entry.setId}
                            fill={entry.isPR ? "#FACC15" : activeChartColor}
                          />
                        ))}
                      </Bar>
                    )}
                    <Line
                      type='monotone'
                      dataKey='trendValue'
                      name='Progression'
                      stroke='#FFFFFF'
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{
                        r: 5,
                        fill: "#FFFFFF",
                        stroke: "#18181B",
                        strokeWidth: 2,
                      }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className='mt-2 flex items-center justify-center gap-5 text-xs text-zinc-500'>
                <span className='flex items-center gap-2'>
                  <span
                    className='h-2.5 w-2.5 rounded-sm'
                    style={{ backgroundColor: activeChartColor }}
                  />
                  Performance
                </span>
                <span className='flex items-center gap-2'>
                  <span className='h-2.5 w-2.5 rounded-sm bg-[#FACC15]' />
                  Personal record
                </span>
                <span className='flex items-center gap-2'>
                  <span className='h-0.5 w-4 bg-white' />
                  Progression
                </span>
              </div>
            </div>
          )}

        {/* NO EXERCISE HISTORY */}

        {exerciseHistory.length === 0 && (
          <div className='mt-5 rounded-xl border border-white/10 bg-[#080808] p-5 text-center'>
            <Dumbbell
              size={28}
              className='mx-auto mb-3 text-zinc-500'
            />

            <p className='text-sm font-medium text-zinc-300'>
              No exercise history yet
            </p>

            <p className='mt-1 text-xs text-zinc-500'>
              Complete a workout to start tracking your performance.
            </p>
          </div>
        )}
      </div>

      {/* RECENT PERSONAL RECORD ACHIEVEMENTS */}

      <details className='group mb-8 rounded-2xl border border-white/10 bg-[#1C1C20] p-5 sm:p-6'>
        <summary className='flex cursor-pointer list-none items-center gap-3'>
          <Trophy
            size={24}
            className='text-[#FACC15]'
          />

          <h2 className='text-xl font-bold'>Recent Achievements</h2>

          <span className='ml-auto text-sm text-zinc-500 transition-transform group-open:rotate-180'>
            ▼
          </span>
        </summary>

        <p className='mt-2 text-sm text-zinc-400'>
          Celebrate your latest personal records.
        </p>

        {recentAchievements.length > 0 ? (
          <div className='mt-5 space-y-3'>
            {recentAchievements.map((record) => (
              <div
                key={`${record.workout_set_id}-${record.record_type}`}
                className='rounded-xl border border-white/10 bg-[#080808] p-4'
              >
                <div className='flex items-center justify-between gap-3'>
                  <div className='flex min-w-0 items-center gap-3'>
                    <Trophy
                      size={20}
                      className='shrink-0 text-[#FACC15]'
                    />

                    <div>
                      <h3 className='font-semibold text-white'>
                        {getExerciseName(record.exercise_id)}
                      </h3>

                      <p className='mt-2 text-sm font-semibold uppercase tracking-wider text-zinc-400'>
                        {recordLabels[record.record_type]}
                      </p>
                    </div>
                  </div>

                  <span className='shrink-0 text-lg font-bold text-[#FACC15]'>
                    {formatRecordValue(record.record_value, record.unit)}
                  </span>
                </div>

                <div className='mt-3 flex flex-wrap items-center justify-between gap-2'>
                  {record.is_first_record ? (
                    <span className='text-xs font-semibold text-[#FACC15]'>
                      First Personal Record
                    </span>
                  ) : (
                    <>
                      {record.previous_best !== null && (
                        <span className='text-xs text-zinc-400'>
                          Previous best:{" "}
                          {formatRecordValue(record.previous_best, record.unit)}
                        </span>
                      )}

                      {record.improvement_percentage !== null && (
                        <span className='text-xs font-semibold text-[#30D158]'>
                          +{record.improvement_percentage}% improvement
                        </span>
                      )}
                    </>
                  )}
                </div>

                <p className='mt-3 text-xs text-zinc-500'>
                  {new Date(record.achieved_at).toLocaleDateString("en-CA", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className='mt-5 rounded-xl border border-white/10 bg-[#080808] p-6 text-center'>
            <Trophy
              size={28}
              className='mx-auto mb-3 text-zinc-500'
            />

            <p className='font-semibold text-white'>No personal records yet</p>

            <p className='mt-2 text-sm text-zinc-400'>
              Complete workouts to establish your personal records and track
              your improvements.
            </p>
          </div>
        )}
      </details>
    </main>
  );
}
