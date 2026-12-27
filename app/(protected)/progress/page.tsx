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

  // EXERCISE HISTORY STATE

  const [exerciseHistory, setExerciseHistory] = useState<ExerciseHistory[]>([]);

  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("");
  const [eligibleExerciseIds, setEligibleExerciseIds] = useState<string[]>([]);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>("all");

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
              completed: set.set_number,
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

            return qualifyingWorkouts.size >= 2 ? exercise.id : null;
          }),
        );

        if (!cancelled) {
          setEligibleExerciseIds(
            results.filter((id): id is string => id !== null),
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

      {/* SHARE MY PROGRESS */}
      <section className='mb-8 rounded-2xl border border-white/10 bg-[#1C1C20] p-5 sm:p-6'>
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

        {/* PERFORMANCE CHART LEGEND */}

        {selectedExercise &&
          !performanceLoading &&
          !performanceError &&
          chronologicalHistory.length > 0 && (
            <div className='mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-white/10 bg-[#080808] px-4 py-3'>
              <div className='flex items-center gap-2'>
                <span className='h-3 w-3 rounded-full bg-[#FACC15]' />

                <span className='text-xs text-zinc-400'>Personal Record</span>
              </div>

              <div className='flex items-center gap-2'>
                <span className='h-2 w-2 rounded-full bg-[#A4FF00]' />

                <span className='text-xs text-zinc-400'>
                  Regular Performance
                </span>
              </div>
            </div>
          )}

        {/* DURATION PERFORMANCE CHART */}

        {(selectedExercise?.tracking_type === "duration" ||
          selectedExercise?.tracking_type === "distance") &&
          !performanceLoading &&
          !performanceError &&
          durationChartData.length > 0 && (
            <div className='mt-6'>
              <h3 className='mb-4 text-sm font-semibold text-white'>
                Duration Progress
              </h3>

              <div className='h-[280px] w-full min-w-0'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart
                    data={durationChartData}
                    margin={{
                      top: 10,
                      right: 15,
                      left: 0,
                      bottom: 10,
                    }}
                  >
                    <CartesianGrid
                      stroke='#292929'
                      strokeDasharray='3 3'
                      vertical={false}
                    />

                    <XAxis
                      dataKey='performance'
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value: number) => {
                        const minutes = Math.floor(value / 60);
                        const seconds = Math.floor(value % 60);

                        return `${minutes}:${String(seconds).padStart(2, "0")}`;
                      }}
                    />

                    <Tooltip
                      cursor={{
                        stroke: "#A4FF00",
                        strokeWidth: 1,
                        strokeDasharray: "4 4",
                      }}
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid #333333",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                      }}
                      labelFormatter={(value, payload) => {
                        const date = payload?.[0]?.payload?.date;

                        if (!date) return `Set ${value}`;

                        const formattedDate = new Date(date).toLocaleString(
                          "en-CA",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          },
                        );

                        return `Set ${value} — ${formattedDate}`;
                      }}
                      formatter={(value, _name, item) => {
                        const totalSeconds = Number(value);
                        const minutes = Math.floor(totalSeconds / 60);
                        const seconds = Math.floor(totalSeconds % 60);

                        const isPR = item?.payload?.isPR === true;

                        return [
                          `${minutes}m ${seconds}s`,
                          isPR ? "Duration — New PR 🏆" : "Duration",
                        ];
                      }}
                    />

                    <Line
                      type='monotone'
                      dataKey='duration'
                      name='Duration (seconds)'
                      stroke='#8E8E93'
                      strokeWidth={3}
                      dot={({ cx, cy, payload }) => {
                        const isPR = payload?.isPR === true;

                        return (
                          <circle
                            key={payload?.setId}
                            cx={cx}
                            cy={cy}
                            r={isPR ? 6 : 4}
                            fill={isPR ? "#FFD60A" : "#8E8E93"}
                            stroke={isPR ? "#FFD60A" : "none"}
                            strokeWidth={isPR ? 1 : 0}
                          />
                        );
                      }}
                      activeDot={{
                        r: 7,
                        fill: "#A4FF00",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

        {/* WEIGHT PERFORMANCE CHART */}

        {selectedExercise?.tracking_type === "reps_weight" &&
          !performanceLoading &&
          !performanceError &&
          weightChartData.length > 0 && (
            <div className='mt-6'>
              <h3 className='mb-4 text-sm font-semibold text-white'>
                Weight Progress
              </h3>

              <div className='h-[280px] w-full min-w-0'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart
                    data={weightChartData}
                    margin={{ top: 10, right: 15, left: 0, bottom: 10 }}
                  >
                    <defs>
                      <linearGradient
                        id='weightGradient'
                        x1='0'
                        y1='0'
                        x2='0'
                        y2='1'
                      >
                        <stop
                          offset='0%'
                          stopColor='#A4FF00'
                          stopOpacity={0.35}
                        />
                        <stop
                          offset='100%'
                          stopColor='#A4FF00'
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke='#292929'
                      strokeDasharray='3 3'
                      vertical={false}
                    />

                    <XAxis
                      dataKey='performance'
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                      unit={` ${weightUnit}`}
                      width={65}
                    />

                    <Tooltip
                      cursor={{
                        stroke: "#A4FF00",
                        strokeWidth: 1,
                        strokeDasharray: "4 4",
                      }}
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid #333333",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                      }}
                      labelFormatter={(value, payload) => {
                        const date = payload?.[0]?.payload?.date;

                        if (!date) return `Set ${value}`;

                        const formattedDate = new Date(date).toLocaleString(
                          "en-CA",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          },
                        );

                        return `Set ${value} — ${formattedDate}`;
                      }}
                      formatter={(value, _name, item) => {
                        const isPR = item?.payload?.isPR === true;

                        return [
                          `${value} ${weightUnit}`,
                          isPR ? "Weight — New PR 🏆" : "Weight",
                        ];
                      }}
                    />

                    <Brush
                      dataKey='performance'
                      height={5}
                      stroke='#5E9EFF'
                      fill='#181818'
                      travellerWidth={10}
                      gap={1}
                    />

                    <Area
                      type='monotone'
                      dataKey='weight'
                      baseValue={0}
                      stroke='none'
                      fill='#A4FF00'
                      fillOpacity={0.25}
                      isAnimationActive={false}
                    />

                    <Line
                      type='monotone'
                      dataKey='weight'
                      name='Weight'
                      stroke='#8E8E93'
                      strokeWidth={3}
                      dot={({ cx, cy, payload }) => {
                        const isPR = payload?.isPR === true;

                        return (
                          <circle
                            key={payload?.setId}
                            cx={cx}
                            cy={cy}
                            r={isPR ? 6 : 4}
                            fill={isPR ? "#FFD60A" : "#A4FF00"}
                            stroke={isPR ? "#FFD60A" : "none"}
                            strokeWidth={isPR ? 1 : 0}
                          />
                        );
                      }}
                      activeDot={{
                        r: 7,
                        fill: "#A4FF00",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

        {/* REPETITION PERFORMANCE CHART */}

        {(selectedExercise?.tracking_type === "reps_weight" ||
          selectedExercise?.tracking_type === "reps") &&
          !performanceLoading &&
          !performanceError &&
          repetitionChartData.length > 0 && (
            <div className='mt-6'>
              <h3 className='mb-4 text-sm font-semibold text-white'>
                Repetition Progress
              </h3>

              <div className='h-[280px] w-full min-w-0'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart
                    data={repetitionChartData}
                    margin={{ top: 10, right: 15, left: 0, bottom: 10 }}
                  >
                    <CartesianGrid
                      stroke='#292929'
                      strokeDasharray='3 3'
                      vertical={false}
                    />

                    <XAxis
                      dataKey='performance'
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                      allowDecimals={false}
                      unit=' reps'
                      width={65}
                    />

                    <Tooltip
                      cursor={{
                        stroke: "#A4FF00",
                        strokeWidth: 1,
                        strokeDasharray: "4 4",
                      }}
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid #333333",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                      }}
                      labelFormatter={(value, payload) => {
                        const date = payload?.[0]?.payload?.date;

                        if (!date) return `Set ${value}`;

                        const formattedDate = new Date(date).toLocaleString(
                          "en-CA",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          },
                        );

                        return `Set ${value} — ${formattedDate}`;
                      }}
                      formatter={(value, _name, item) => {
                        const isPR = item?.payload?.isPR === true;

                        return [
                          `${value} reps`,
                          isPR ? "Repetitions — New PR 🏆" : "Repetitions",
                        ];
                      }}
                    />

                    <Brush
                      dataKey='performance'
                      height={5}
                      stroke='#5E9EFF'
                      fill='#181818'
                      travellerWidth={10}
                      gap={1}
                    />

                    <Line
                      type='monotone'
                      dataKey='reps'
                      name='Repetitions'
                      stroke='#8E8E93'
                      strokeWidth={3}
                      dot={({ cx, cy, payload }) => {
                        const isPR = payload?.isPR === true;

                        return (
                          <circle
                            key={payload?.setId}
                            cx={cx}
                            cy={cy}
                            r={isPR ? 6 : 4}
                            fill={isPR ? "#FFD60A" : "#A4FF00"}
                            stroke={isPR ? "#FFD60A" : "none"}
                            strokeWidth={isPR ? 1 : 0}
                          />
                        );
                      }}
                      activeDot={{
                        r: 7,
                        fill: "#A4FF00",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

        {/* DISTANCE PERFORMANCE CHART */}

        {selectedExercise?.tracking_type === "distance" &&
          !performanceLoading &&
          !performanceError &&
          distanceChartData.length > 0 && (
            <div className='mt-6'>
              <h3 className='mb-4 text-sm font-semibold text-white'>
                Distance Progress
              </h3>

              <div className='h-[280px] w-full min-w-0'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart
                    data={distanceChartData}
                    margin={{ top: 10, right: 15, left: 0, bottom: 10 }}
                  >
                    <CartesianGrid
                      stroke='#292929'
                      strokeDasharray='3 3'
                      vertical={false}
                    />

                    <XAxis
                      dataKey='performance'
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                      unit={` ${distanceUnit}`}
                      width={65}
                    />

                    <Tooltip
                      cursor={{
                        stroke: "#A4FF00",
                        strokeWidth: 1,
                        strokeDasharray: "4 4",
                      }}
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid #333333",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                      }}
                      labelFormatter={(value, payload) => {
                        const date = payload?.[0]?.payload?.date;

                        if (!date) return `Set ${value}`;

                        const formattedDate = new Date(date).toLocaleString(
                          "en-CA",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          },
                        );

                        return `Set ${value} — ${formattedDate}`;
                      }}
                      formatter={(value, _name, item) => {
                        const isPR = item?.payload?.isPR === true;

                        return [
                          `${value} ${distanceUnit}`,
                          isPR ? "Distance — New PR 🏆" : "Distance",
                        ];
                      }}
                    />

                    <Brush
                      dataKey='performance'
                      height={5}
                      stroke='#5E9EFF'
                      fill='#181818'
                      travellerWidth={10}
                      gap={1}
                    />

                    <Line
                      type='monotone'
                      dataKey='reps'
                      name='Repetitions'
                      stroke='#8E8E93'
                      strokeWidth={3}
                      dot={({ cx, cy, payload }) => {
                        const isPR = payload?.isPR === true;

                        return (
                          <circle
                            key={payload?.setId}
                            cx={cx}
                            cy={cy}
                            r={isPR ? 6 : 4}
                            stroke={isPR ? "#FFD60A" : "none"}
                            strokeWidth={isPR ? 1 : 0}
                          />
                        );
                      }}
                      activeDot={{
                        r: 7,
                        fill: "#A4FF00",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

        {/* PACE PERFORMANCE CHART */}

        {selectedExercise?.tracking_type === "distance" &&
          !performanceLoading &&
          !performanceError &&
          paceChartData.length > 0 && (
            <div className='mt-6'>
              <h3 className='mb-4 text-sm font-semibold text-white'>
                Pace Progress
              </h3>

              <div className='h-[280px] w-full min-w-0'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart
                    data={paceChartData}
                    margin={{ top: 10, right: 15, left: 0, bottom: 10 }}
                  >
                    <CartesianGrid
                      stroke='#292929'
                      strokeDasharray='3 3'
                      vertical={false}
                    />

                    <XAxis
                      dataKey='performance'
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                      width={85}
                      reversed
                      tickFormatter={(value: number) => {
                        const totalSeconds = Math.round(value);
                        const minutes = Math.floor(totalSeconds / 60);
                        const seconds = totalSeconds % 60;

                        return `${minutes}:${String(seconds).padStart(2, "0")} ${paceUnit}`;
                      }}
                    />

                    <Tooltip
                      cursor={{
                        stroke: "#A4FF00",
                        strokeWidth: 1,
                        strokeDasharray: "4 4",
                      }}
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid #333333",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                      }}
                      labelFormatter={(value, payload) => {
                        const date = payload?.[0]?.payload?.date;

                        if (!date) return `Set ${value}`;

                        const formattedDate = new Date(date).toLocaleString(
                          "en-CA",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          },
                        );

                        return `Set ${value} — ${formattedDate}`;
                      }}
                      formatter={(value, _name, item) => {
                        const totalSeconds = Math.round(Number(value));
                        const minutes = Math.floor(totalSeconds / 60);
                        const seconds = totalSeconds % 60;

                        const isPR = item?.payload?.isPR === true;

                        return [
                          `${minutes}:${String(seconds).padStart(2, "0")} ${paceUnit}`,
                          isPR ? "Average Pace — New PR 🏆" : "Average Pace",
                        ];
                      }}
                    />

                    <Brush
                      dataKey='performance'
                      height={5}
                      stroke='#5E9EFF'
                      fill='#181818'
                      travellerWidth={10}
                      gap={1}
                    />

                    <Line
                      type='monotone'
                      dataKey='reps'
                      name='Repetitions'
                      stroke='#8E8E93'
                      strokeWidth={3}
                      dot={({ cx, cy, payload }) => {
                        const isPR = payload?.isPR === true;

                        return (
                          <circle
                            key={payload?.setId}
                            cx={cx}
                            cy={cy}
                            r={isPR ? 6 : 4}
                            stroke={isPR ? "#FFD60A" : "none"}
                            strokeWidth={isPR ? 1 : 0}
                          />
                        );
                      }}
                      activeDot={{
                        r: 7,
                        fill: "#A4FF00",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <p className='mt-2 text-xs text-zinc-500'>
                A lower pace indicates faster performance.
              </p>
            </div>
          )}

        {/* VOLUME PERFORMANCE CHART */}

        {selectedExercise?.tracking_type === "reps_weight" &&
          !performanceLoading &&
          !performanceError &&
          volumeChartData.length > 0 && (
            <div className='mt-6'>
              <h3 className='mb-4 text-sm font-semibold text-white'>
                Training Volume Progress
              </h3>

              <div className='h-[280px] w-full min-w-0'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart
                    data={volumeChartData}
                    margin={{ top: 10, right: 15, left: 0, bottom: 10 }}
                  >
                    <CartesianGrid
                      stroke='#292929'
                      strokeDasharray='3 3'
                      vertical={false}
                    />

                    <XAxis
                      dataKey='performance'
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                      unit={` ${weightUnit}`}
                      width={80}
                    />

                    <Tooltip
                      cursor={{
                        stroke: "#A4FF00",
                        strokeWidth: 1,
                        strokeDasharray: "4 4",
                      }}
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid #333333",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                      }}
                      labelFormatter={(value, payload) => {
                        const date = payload?.[0]?.payload?.date;

                        if (!date) return `Set ${value}`;

                        const formattedDate = new Date(date).toLocaleString(
                          "en-CA",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          },
                        );

                        return `Set ${value} — ${formattedDate}`;
                      }}
                      formatter={(value, _name, item) => {
                        const isPR = item?.payload?.isPR === true;

                        return [
                          `${value} ${weightUnit}`,
                          isPR ? "Set Volume — New PR 🏆" : "Set Volume",
                        ];
                      }}
                    />

                    <Brush
                      dataKey='performance'
                      height={5}
                      stroke='#5E9EFF'
                      fill='#181818'
                      travellerWidth={10}
                      gap={1}
                    />

                    <Line
                      type='monotone'
                      dataKey='volume'
                      name='Set Volume'
                      stroke='#8E8E93'
                      strokeWidth={3}
                      dot={({ cx, cy, payload }) => {
                        const isPR = payload?.isPR === true;

                        return (
                          <circle
                            key={payload?.setId}
                            cx={cx}
                            cy={cy}
                            r={isPR ? 6 : 4}
                            fill={isPR ? "#FFD60A" : "#A4FF00"}
                            stroke={isPR ? "#FFD60A" : "none"}
                            strokeWidth={isPR ? 1 : 0}
                          />
                        );
                      }}
                      activeDot={{
                        r: 7,
                        fill: "#A4FF00",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <p className='mt-2 text-xs text-zinc-500'>
                Set volume is calculated by multiplying weight by repetitions.
              </p>
            </div>
          )}

        {/* ESTIMATED 1RM PERFORMANCE CHART */}

        {selectedExercise?.tracking_type === "reps_weight" &&
          !performanceLoading &&
          !performanceError &&
          estimated1RMChartData.length > 0 && (
            <div className='mt-6'>
              <h3 className='mb-4 text-sm font-semibold text-white'>
                Estimated 1RM Progress
              </h3>

              <div className='h-[280px] w-full min-w-0'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart
                    data={estimated1RMChartData}
                    margin={{ top: 10, right: 15, left: 0, bottom: 10 }}
                  >
                    <CartesianGrid
                      stroke='#292929'
                      strokeDasharray='3 3'
                      vertical={false}
                    />

                    <XAxis
                      dataKey='performance'
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                    />

                    <YAxis
                      stroke='#71717A'
                      tick={{ fontSize: 12 }}
                      unit={` ${weightUnit}`}
                      width={65}
                    />

                    <Tooltip
                      cursor={{
                        stroke: "#A4FF00",
                        strokeWidth: 1,
                        strokeDasharray: "4 4",
                      }}
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid #333333",
                        borderRadius: "12px",
                        color: "#FFFFFF",
                      }}
                      labelFormatter={(value, payload) => {
                        const date = payload?.[0]?.payload?.date;

                        if (!date) return `Set ${value}`;

                        const formattedDate = new Date(date).toLocaleString(
                          "en-CA",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                          },
                        );

                        return `Set ${value} — ${formattedDate}`;
                      }}
                      formatter={(value, _name, item) => {
                        const isPR = item?.payload?.isPR === true;

                        return [
                          `${value} ${weightUnit}`,
                          isPR ? "Estimated 1RM — New PR 🏆" : "Estimated 1RM",
                        ];
                      }}
                    />

                    <Brush
                      dataKey='performance'
                      height={5}
                      stroke='#5E9EFF'
                      fill='#181818'
                      travellerWidth={10}
                      gap={1}
                    />

                    <Line
                      type='monotone'
                      dataKey='estimated1RM'
                      name='Estimated 1RM'
                      stroke='#8E8E93'
                      strokeWidth={3}
                      dot={({ cx, cy, payload }) => {
                        const isPR = payload?.isPR === true;

                        return (
                          <circle
                            key={payload?.setId}
                            cx={cx}
                            cy={cy}
                            r={isPR ? 6 : 4}
                            fill={isPR ? "#FFD60A" : "#A4FF00"}
                            stroke={isPR ? "#FFD60A" : "none"}
                            strokeWidth={isPR ? 1 : 0}
                          />
                        );
                      }}
                      activeDot={{
                        r: 7,
                        fill: "#A4FF00",
                        stroke: "#FFFFFF",
                        strokeWidth: 2,
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <p className='mt-2 text-xs text-zinc-500'>
                Estimated maximum lifting strength based on sets of 1–10
                repetitions.
              </p>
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

      {/* PROGRESSIVE OVERLOAD */}

      {selectedExercise && !performanceLoading && !performanceError && (
        <section className='mb-8 rounded-2xl border border-white/10 bg-[#1C1C20] p-5 sm:p-6'>
          <h2 className='text-xl font-bold'>Progressive Overload</h2>

          <p className='mt-1 text-sm text-zinc-400'>
            Compare your first and latest workout performance within the
            selected date range.
          </p>

          <p className='mt-3 text-sm font-semibold text-white'>
            {selectedExercise.name}
          </p>

          {progressionMetrics.length > 0 ? (
            <div className='mt-5 grid grid-cols-1 gap-4 md:grid-cols-2'>
              {progressionMetrics.map((metric) => {
                const progression = metric.progression;

                if (!progression) return null;

                const trendColor =
                  progression.trend === "improving"
                    ? "text-[#30D158]"
                    : progression.trend === "declining"
                      ? "text-red-400"
                      : "text-zinc-400";

                return (
                  <div
                    key={metric.id}
                    className='rounded-xl border border-white/10 bg-[#080808] p-4'
                  >
                    <h3 className='font-semibold text-white'>{metric.label}</h3>

                    <div className='mt-4 grid grid-cols-2 gap-3'>
                      <div>
                        <p className='text-xs text-zinc-400'>
                          Starting Performance
                        </p>

                        <p className='mt-1 text-lg font-bold'>
                          {formatRecordValue(
                            progression.startingValue,
                            metric.unit,
                          )}
                        </p>
                      </div>

                      <div>
                        <p className='text-xs text-zinc-400'>
                          Latest Performance
                        </p>

                        <p className='mt-1 text-lg font-bold'>
                          {formatRecordValue(
                            progression.latestValue,
                            metric.unit,
                          )}
                        </p>
                      </div>

                      <div>
                        <p className='text-xs text-zinc-400'>
                          Percentage Change
                        </p>

                        <p className={`mt-1 text-xl font-bold ${trendColor}`}>
                          {formatProgressionPercentage(
                            progression.percentageChange,
                          )}
                        </p>
                      </div>

                      <div>
                        <p className='text-xs text-zinc-400'>Absolute Change</p>

                        <p className={`mt-1 text-lg font-bold ${trendColor}`}>
                          {formatProgressionChange(
                            progression.absoluteChange,
                            metric.unit,
                          )}
                        </p>
                      </div>
                    </div>

                    <div className='mt-4 border-t border-white/10 pt-3'>
                      <p className={`text-sm font-medium ${trendColor}`}>
                        {progression.trend === "improving"
                          ? "Improving performance"
                          : progression.trend === "declining"
                            ? "Declining performance"
                            : "Stable performance"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className='mt-5 rounded-xl border border-white/10 bg-[#080808] p-6 text-center'>
              <Dumbbell
                size={28}
                className='mx-auto mb-3 text-zinc-500'
              />

              <p className='font-semibold text-white'>
                Not enough workout history
              </p>

              <p className='mt-2 text-sm text-zinc-400'>
                At least two qualifying workouts within the selected date range
                are required to calculate performance progression.
              </p>
            </div>
          )}
        </section>
      )}

      {/* RECENT PERSONAL RECORD ACHIEVEMENTS */}

      <section className='mb-8 rounded-2xl border border-white/10 bg-[#1C1C20] p-5 sm:p-6'>
        <div className='flex items-center gap-3'>
          <Trophy
            size={24}
            className='text-[#FACC15]'
          />

          <h2 className='text-xl font-bold'>Recent Achievements</h2>
        </div>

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
      </section>
    </main>
  );
}
