"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Dumbbell,
  Clock,
  Layers,
  Loader2,
  AlertCircle,
  Pencil,
  ChevronDown,
} from "lucide-react";

const supabase = createClient();

interface Workout {
  id: string;
  name: string;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
}

interface WorkoutSet {
  id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  duration_seconds: number | null;
  distance_meters: number | null;
  is_completed: boolean;
}

interface WorkoutExercise {
  id: string;
  exercise_order: number;
  target_sets: number | null;
  target_reps: number | null;
  target_duration_seconds: number | null;
  target_distance_meters: number | null;
  rest_seconds: number | null;
  exercises: {
    id: string;
    name: string;
    muscle_group: string;
    equipment: string;
    tracking_type: string;
  };
  workout_sets: WorkoutSet[];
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

const cardClass = "rounded-2xl border border-white/15 bg-[#141416] p-5 sm:p-6";

export default function WorkoutTrackerPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const workoutId = params.id;

  const [workout, setWorkout] = useState<Workout | null>(null);
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);
  const [expandedExerciseId, setExpandedExerciseId] = useState<string | null>(
    null,
  );
  const [measurementSystem, setMeasurementSystem] = useState("imperial");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [savingSetId, setSavingSetId] = useState<string | null>(null);
  const [editingSetId, setEditingSetId] = useState<string | null>(null);
  const [finishingWorkout, setFinishingWorkout] = useState(false);
  const [startingWorkout, setStartingWorkout] = useState(false);
  const [cancellingWorkout, setCancellingWorkout] = useState(false);
  const [deletingWorkout, setDeletingWorkout] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [restSecondsRemaining, setRestSecondsRemaining] = useState(0);
  const [restTotalSeconds, setRestTotalSeconds] = useState(0);
  const [isRestTimerActive, setIsRestTimerActive] = useState(false);
  const [isRestTimerPaused, setIsRestTimerPaused] = useState(false);

  const [setInputs, setSetInputs] = useState<
    Record<
      string,
      {
        weight: string;
        reps: string;
        duration: string;
        distance: string;
      }
    >
  >({});

  useEffect(() => {
    async function loadWorkout() {
      setLoading(true);
      setError("");

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("User not authenticated.");

        const [workoutResult, exercisesResult, preferencesResult] =
          await Promise.all([
            supabase
              .from("workouts")
              .select("*")
              .eq("id", workoutId)
              .eq("user_id", user.id)
              .single(),

            supabase
              .from("workout_exercises")
              .select(
                `
              id,
              exercise_order,
              target_sets,
              target_reps,
              target_duration_seconds,
              target_distance_meters,
              rest_seconds,
              exercises (
                id,
                name,
                muscle_group,
                equipment,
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
            `,
              )
              .eq("workout_id", workoutId)
              .eq("user_id", user.id)
              .order("exercise_order", {
                ascending: true,
              }),

            supabase
              .from("user_preferences")
              .select("measurement_system")
              .eq("user_id", user.id)
              .single(),
          ]);

        if (workoutResult.error) {
          throw workoutResult.error;
        }

        if (exercisesResult.error) {
          throw exercisesResult.error;
        }

        if (preferencesResult.error) {
          throw preferencesResult.error;
        }

        const loadedExercises = (exercisesResult.data ??
          []) as unknown as WorkoutExercise[];

        setWorkout(workoutResult.data);
        // Retrieve historical personal records for this workout.

        setExercises(
          loadedExercises.map((item) => ({
            ...item,
            workout_sets: [...item.workout_sets].sort(
              (a, b) => a.set_number - b.set_number,
            ),
          })),
        );

        const system = preferencesResult.data.measurement_system ?? "imperial";

        setMeasurementSystem(system);

        const initialInputs: Record<
          string,
          {
            weight: string;
            reps: string;
            duration: string;
            distance: string;
          }
        > = {};

        loadedExercises.forEach((item) => {
          item.workout_sets.forEach((set) => {
            initialInputs[set.id] = {
              weight:
                set.weight_kg !== null
                  ? String(
                      system === "imperial"
                        ? Number((set.weight_kg * 2.20462262).toFixed(2))
                        : set.weight_kg,
                    )
                  : "",

              reps: String(set.reps ?? item.target_reps ?? ""),

              duration: String(
                set.duration_seconds ?? item.target_duration_seconds ?? "",
              ),

              distance:
                set.distance_meters !== null ||
                item.target_distance_meters !== null
                  ? String(
                      Number(
                        (
                          (set.distance_meters ??
                            item.target_distance_meters ??
                            0) / (system === "imperial" ? 1609.344 : 1000)
                        ).toFixed(3),
                      ),
                    )
                  : "",
            };
          });
        });

        setSetInputs(initialInputs);
      } catch (err) {
        const message =
          err && typeof err === "object" && "message" in err
            ? String(err.message)
            : "Unable to load workout.";

        setError(message);
      } finally {
        setLoading(false);
      }
    }

    loadWorkout();
  }, [workoutId]);
  useEffect(() => {
    if (!workout) return;

    if (workout.status === "completed") {
      setElapsedSeconds(workout.duration_seconds ?? 0);
      return;
    }

    if (workout.status !== "in_progress" || !workout.started_at) {
      setElapsedSeconds(0);
      return;
    }

    const startedAt = new Date(workout.started_at).getTime();

    function updateTimer() {
      const elapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));

      setElapsedSeconds(elapsed);
    }

    updateTimer();

    const interval = window.setInterval(updateTimer, 1000);

    return () => window.clearInterval(interval);
  }, [workout]);
  useEffect(() => {
    if (!isRestTimerActive || isRestTimerPaused) return;

    if (restSecondsRemaining <= 0) {
      setIsRestTimerActive(false);
      setIsRestTimerPaused(false);
      return;
    }

    const timeout = window.setTimeout(() => {
      setRestSecondsRemaining((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [isRestTimerActive, isRestTimerPaused, restSecondsRemaining]);
  const totalSets = exercises.reduce(
    (total, item) => total + item.workout_sets.length,
    0,
  );

  const completedSets = exercises.reduce(
    (total, item) =>
      total + item.workout_sets.filter((set) => set.is_completed).length,
    0,
  );

  const progress =
    totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
  function updateSetInput(
    setId: string,
    field: "weight" | "reps" | "duration" | "distance",
    value: string,
  ) {
    setSetInputs((previous) => ({
      ...previous,
      [setId]: {
        ...previous[setId],
        [field]: value,
      },
    }));
  }
  async function handleCompleteSet(item: WorkoutExercise, set: WorkoutSet) {
    if (
      savingSetId ||
      cancellingWorkout ||
      finishingWorkout ||
      set.is_completed ||
      workout?.status !== "in_progress"
    ) {
      return;
    }

    setActionError("");

    const inputs = setInputs[set.id];

    if (!inputs) return;

    const trackingType = item.exercises.tracking_type;

    function parseInput(value: string): number | null {
      if (value.trim() === "") return null;

      const number = Number(value);

      return Number.isFinite(number) && number >= 0 ? number : null;
    }

    const weight = parseInput(inputs.weight);
    const reps = parseInput(inputs.reps);
    const duration = parseInput(inputs.duration);
    const distance = parseInput(inputs.distance);

    // Validate required performance values.

    if (trackingType === "reps_weight") {
      if (weight === null || weight <= 0) {
        setActionError("Enter a weight greater than zero.");
        return;
      }
    }

    if (trackingType === "reps_weight" || trackingType === "reps") {
      if (reps === null || !Number.isInteger(reps) || reps <= 0) {
        setActionError("Enter a valid number of repetitions.");
        return;
      }
    }

    if (trackingType === "duration" || trackingType === "distance") {
      if (duration === null || !Number.isInteger(duration) || duration <= 0) {
        setActionError("Enter a valid duration in seconds.");
        return;
      }
    }

    if (trackingType === "distance") {
      if (distance === null || distance <= 0) {
        setActionError("Enter a valid distance.");
        return;
      }
    }

    // Convert measurements to database units.

    const weightKg =
      trackingType === "reps_weight" && weight !== null
        ? Number(
            (measurementSystem === "imperial"
              ? weight / 2.20462262
              : weight
            ).toFixed(4),
          )
        : null;

    const distanceMeters =
      trackingType === "distance" && distance !== null
        ? Number(
            (
              distance * (measurementSystem === "imperial" ? 1609.344 : 1000)
            ).toFixed(2),
          )
        : null;

    const updatedValues = {
      weight_kg: weightKg,

      reps:
        trackingType === "reps_weight" || trackingType === "reps" ? reps : null,

      duration_seconds:
        trackingType === "duration" || trackingType === "distance"
          ? duration
          : null,

      distance_meters: distanceMeters,

      is_completed: true,

      completed_at: new Date().toISOString(),
    };

    setSavingSetId(set.id);

    try {
      const { data, error: updateError } = await supabase
        .from("workout_sets")
        .update(updatedValues)
        .eq("id", set.id)
        .eq("workout_exercise_id", item.id)
        .eq("is_completed", false)
        .select()
        .single();

      if (updateError) throw updateError;

      if (!data) {
        throw new Error("Unable to confirm set completion.");
      }
      // Start the rest countdown after successful set completion
      const restDuration = item.rest_seconds ?? 60;

      setRestTotalSeconds(restDuration);
      setRestSecondsRemaining(restDuration);
      setIsRestTimerPaused(false);
      setIsRestTimerActive(restDuration > 0);
      setExercises((previous) =>
        previous.map((exercise) =>
          exercise.id === item.id
            ? {
                ...exercise,
                workout_sets: exercise.workout_sets.map((existingSet) =>
                  existingSet.id === set.id
                    ? {
                        ...existingSet,
                        ...data,
                      }
                    : existingSet,
                ),
              }
            : exercise,
        ),
      );
      // Refresh provisional personal records after completing a set.
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to save completed set.";

      setActionError(message);
    } finally {
      setSavingSetId(null);
    }
  }

  async function handleSaveSetEdit(item: WorkoutExercise, set: WorkoutSet) {
    if (
      savingSetId ||
      cancellingWorkout ||
      finishingWorkout ||
      !set.is_completed ||
      workout?.status !== "in_progress"
    ) {
      return;
    }

    setActionError("");

    const inputs = setInputs[set.id];

    if (!inputs) return;

    const trackingType = item.exercises.tracking_type;

    function parseInput(value: string): number | null {
      if (value.trim() === "") return null;

      const number = Number(value);

      return Number.isFinite(number) && number >= 0 ? number : null;
    }

    const weight = parseInput(inputs.weight);
    const reps = parseInput(inputs.reps);
    const duration = parseInput(inputs.duration);
    const distance = parseInput(inputs.distance);

    if (trackingType === "reps_weight") {
      if (weight === null || weight <= 0) {
        setActionError("Enter a weight greater than zero.");
        return;
      }
    }

    if (trackingType === "reps_weight" || trackingType === "reps") {
      if (reps === null || !Number.isInteger(reps) || reps <= 0) {
        setActionError("Enter a valid number of repetitions.");
        return;
      }
    }

    if (trackingType === "duration" || trackingType === "distance") {
      if (duration === null || !Number.isInteger(duration) || duration <= 0) {
        setActionError("Enter a valid duration in seconds.");
        return;
      }
    }

    if (trackingType === "distance") {
      if (distance === null || distance <= 0) {
        setActionError("Enter a valid distance.");
        return;
      }
    }

    const weightKg =
      trackingType === "reps_weight" && weight !== null
        ? Number(
            (measurementSystem === "imperial"
              ? weight / 2.20462262
              : weight
            ).toFixed(4),
          )
        : null;

    const distanceMeters =
      trackingType === "distance" && distance !== null
        ? Number(
            (
              distance * (measurementSystem === "imperial" ? 1609.344 : 1000)
            ).toFixed(2),
          )
        : null;

    const updatedValues = {
      weight_kg: weightKg,
      reps:
        trackingType === "reps_weight" || trackingType === "reps" ? reps : null,
      duration_seconds:
        trackingType === "duration" || trackingType === "distance"
          ? duration
          : null,
      distance_meters: distanceMeters,
    };

    setSavingSetId(set.id);

    try {
      const { data, error: updateError } = await supabase
        .from("workout_sets")
        .update(updatedValues)
        .eq("id", set.id)
        .eq("workout_exercise_id", item.id)
        .eq("is_completed", true)
        .select()
        .single();

      if (updateError) throw updateError;

      if (!data) {
        throw new Error("Unable to confirm set changes.");
      }

      setExercises((previous) =>
        previous.map((exercise) =>
          exercise.id === item.id
            ? {
                ...exercise,
                workout_sets: exercise.workout_sets.map((existingSet) =>
                  existingSet.id === set.id
                    ? {
                        ...existingSet,
                        ...data,
                      }
                    : existingSet,
                ),
              }
            : exercise,
        ),
      );

      setEditingSetId(null);
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to save set changes.";

      setActionError(message);
    } finally {
      setSavingSetId(null);
    }
  }

  function handleCancelSetEdit(item: WorkoutExercise, set: WorkoutSet) {
    setSetInputs((previous) => ({
      ...previous,
      [set.id]: {
        weight:
          set.weight_kg !== null
            ? String(
                Number(
                  (measurementSystem === "imperial"
                    ? set.weight_kg * 2.20462262
                    : set.weight_kg
                  ).toFixed(2),
                ),
              )
            : "",
        reps: String(set.reps ?? ""),
        duration: String(set.duration_seconds ?? ""),
        distance:
          set.distance_meters !== null
            ? String(
                Number(
                  (
                    set.distance_meters /
                    (measurementSystem === "imperial" ? 1609.344 : 1000)
                  ).toFixed(3),
                ),
              )
            : "",
      },
    }));

    setEditingSetId(null);
  }

  async function handleAddSet(item: WorkoutExercise) {
    if (
      savingSetId ||
      cancellingWorkout ||
      finishingWorkout ||
      workout?.status !== "in_progress"
    ) {
      return;
    }

    setActionError("");
    setSavingSetId(`new-${item.id}`);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("User not authenticated.");

      const nextSetNumber =
        Math.max(0, ...item.workout_sets.map((set) => set.set_number)) + 1;

      const { data, error: insertError } = await supabase
        .from("workout_sets")
        .insert({
          user_id: user.id,
          workout_exercise_id: item.id,
          set_number: nextSetNumber,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      if (!data) throw new Error("Unable to create the new set.");

      const newSet = data as WorkoutSet;

      setExercises((previous) =>
        previous.map((exercise) =>
          exercise.id === item.id
            ? {
                ...exercise,
                target_sets: exercise.workout_sets.length + 1,
                workout_sets: [...exercise.workout_sets, newSet],
              }
            : exercise,
        ),
      );

      setSetInputs((previous) => ({
        ...previous,
        [newSet.id]: {
          weight: "",
          reps: String(item.target_reps ?? ""),
          duration: String(item.target_duration_seconds ?? ""),
          distance:
            item.target_distance_meters !== null
              ? String(
                  Number(
                    (
                      item.target_distance_meters /
                      (measurementSystem === "imperial" ? 1609.344 : 1000)
                    ).toFixed(3),
                  ),
                )
              : "",
        },
      }));
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to add set.";

      setActionError(message);
    } finally {
      setSavingSetId(null);
    }
  }

  async function handleRemoveSet(item: WorkoutExercise) {
    if (
      savingSetId ||
      cancellingWorkout ||
      finishingWorkout ||
      workout?.status !== "in_progress"
    ) {
      return;
    }

    const pendingSets = item.workout_sets
      .filter((set) => !set.is_completed)
      .sort((a, b) => b.set_number - a.set_number);

    const setToRemove = pendingSets[0];

    if (!setToRemove) {
      setActionError("There are no incomplete sets to remove.");
      return;
    }

    setActionError("");
    setSavingSetId(setToRemove.id);

    try {
      const { error: deleteError } = await supabase
        .from("workout_sets")
        .delete()
        .eq("id", setToRemove.id)
        .eq("workout_exercise_id", item.id)
        .eq("is_completed", false);

      if (deleteError) throw deleteError;

      const remainingSets = item.workout_sets.filter(
        (set) => set.id !== setToRemove.id,
      );

      setExercises((previous) =>
        previous.map((exercise) =>
          exercise.id === item.id
            ? {
                ...exercise,
                target_sets: remainingSets.length,
                workout_sets: remainingSets,
              }
            : exercise,
        ),
      );
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to remove set.";

      setActionError(message);
    } finally {
      setSavingSetId(null);
    }
  }

  function toggleRestTimerPause() {
    setIsRestTimerPaused((previous) => !previous);
  }

  function adjustRestTimer(seconds: number) {
    const nextRemaining = Math.max(0, restSecondsRemaining + seconds);

    setRestSecondsRemaining(nextRemaining);

    setRestTotalSeconds((previous) => Math.max(previous, nextRemaining));

    if (nextRemaining === 0) {
      setIsRestTimerActive(false);
      setIsRestTimerPaused(false);
    }
  }

  function skipRestTimer() {
    setRestSecondsRemaining(0);
    setRestTotalSeconds(0);
    setIsRestTimerActive(false);
    setIsRestTimerPaused(false);
  }
  async function handleStartWorkout() {
    if (
      !workout ||
      workout.status !== "planned" ||
      startingWorkout ||
      deletingWorkout
    ) {
      return;
    }

    setActionError("");
    setStartingWorkout(true);

    try {
      const startedAt = new Date().toISOString();

      const { data, error: startError } = await supabase
        .from("workouts")
        .update({
          status: "in_progress",
          started_at: startedAt,
          updated_at: startedAt,
        })
        .eq("id", workout.id)
        .eq("status", "planned")
        .select()
        .single();

      if (startError) throw startError;

      if (!data) {
        throw new Error("Unable to confirm workout start.");
      }

      setWorkout(data);
      setElapsedSeconds(0);
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to start workout.";

      setActionError(message);
    } finally {
      setStartingWorkout(false);
    }
  }
  async function handleDeleteWorkout() {
    if (
      !workout ||
      !["planned", "completed", "cancelled"].includes(workout.status) ||
      deletingWorkout ||
      startingWorkout ||
      cancellingWorkout ||
      finishingWorkout ||
      savingSetId
    ) {
      return;
    }

    setActionError("");
    setDeletingWorkout(true);

    try {
      const { data, error: deleteError } = await supabase
        .from("workouts")
        .delete()
        .eq("id", workout.id)
        .in("status", ["planned", "completed", "cancelled"])
        .select("id")
        .single();

      if (deleteError) throw deleteError;

      if (!data) {
        throw new Error("Unable to confirm workout deletion.");
      }

      router.replace("/workouts");
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to delete workout.";

      setActionError(message);
      setDeletingWorkout(false);
    }
  }
  async function handleCancelWorkout() {
    if (
      !workout ||
      workout.status !== "in_progress" ||
      cancellingWorkout ||
      finishingWorkout ||
      savingSetId
    ) {
      return;
    }

    setActionError("");
    setCancellingWorkout(true);

    try {
      const cancelledAt = new Date().toISOString();

      const { data, error: cancelError } = await supabase
        .from("workouts")
        .update({
          status: "cancelled",
          updated_at: cancelledAt,
        })
        .eq("id", workout.id)
        .eq("status", "in_progress")
        .select()
        .single();

      if (cancelError) throw cancelError;

      if (!data) {
        throw new Error("Unable to confirm workout cancellation.");
      }

      setWorkout(data);
      skipRestTimer();
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to cancel workout.";

      setActionError(message);
    } finally {
      setCancellingWorkout(false);
    }
  }
  async function handleFinishWorkout() {
    if (
      !workout ||
      workout.status !== "in_progress" ||
      finishingWorkout ||
      cancellingWorkout ||
      savingSetId
    ) {
      return;
    }

    setActionError("");

    if (completedSets === 0) {
      setActionError("Complete at least one set before finishing.");
      return;
    }

    setFinishingWorkout(true);

    try {
      const completedAt = new Date();

      const durationSeconds = workout.started_at
        ? Math.max(
            0,
            Math.floor(
              (completedAt.getTime() - new Date(workout.started_at).getTime()) /
                1000,
            ),
          )
        : elapsedSeconds;

      const { data, error: finishError } = await supabase
        .from("workouts")
        .update({
          status: "completed",
          completed_at: completedAt.toISOString(),
          duration_seconds: durationSeconds,
          updated_at: completedAt.toISOString(),
        })
        .eq("id", workout.id)
        .eq("status", "in_progress")
        .select()
        .single();

      if (finishError) throw finishError;

      if (!data) {
        throw new Error("Unable to confirm workout completion.");
      }

      setWorkout(data);
      setElapsedSeconds(durationSeconds);
      skipRestTimer();
      // Retrieve newly confirmed personal records.
      const { data: confirmedRecords, error: recordsError } =
        await supabase.rpc("get_historical_personal_records", {
          p_workout_id: workoutId,
        });

      if (recordsError) {
        console.error("Unable to refresh personal records:", recordsError);
      } else {
        for (const record of (confirmedRecords ?? []) as PersonalRecord[]) {
          const matchingExercise = exercises.find(
            (item) => item.exercises.id === record.exercise_id,
          );

          if (!matchingExercise) continue;

          const previousBestMessage =
            record.previous_best === null
              ? "First recorded achievement!"
              : `Previous best: ${formatRecordValue(
                  record.previous_best,
                  record.unit,
                )}`;

          const { error: notificationError } = await supabase
            .from("user_notifications")
            .insert({
              user_id: record.user_id,
              type: "personal_record",
              title: "New Personal Record!",
              message: `${matchingExercise.exercises.name}: ${formatLabel(
                record.record_type,
              )} — ${formatRecordValue(record.record_value, record.unit)}. ${previousBestMessage}`,
              data: {
                workout_id: record.workout_id,
                workout_set_id: record.workout_set_id,
                exercise_id: record.exercise_id,
                record_type: record.record_type,
                record_value: record.record_value,
                unit: record.unit,
                previous_best: record.previous_best,
                is_first_record: record.is_first_record,
                improvement_percentage: record.improvement_percentage,
                achieved_at: record.achieved_at,
              },
            });

          if (notificationError && notificationError.code !== "23505") {
            console.error(
              "Unable to create PR notification:",
              notificationError,
            );
          }
        }
      }
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String(err.message)
          : "Unable to finish workout.";

      setActionError(message);
    } finally {
      setFinishingWorkout(false);
    }
  }
  function formatLabel(value: string) {
    return value
      .replace(/_/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
  function formatRecordValue(value: number, unit: string) {
    const isImperial = measurementSystem === "imperial";

    function round(number: number) {
      return Number(number.toFixed(2));
    }

    switch (unit) {
      case "kg":
        return isImperial
          ? `${round(value * 2.20462262)} lbs`
          : `${round(value)} kg`;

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

      case "meters":
        return isImperial
          ? `${round(value / 1609.344)} mi`
          : `${round(value / 1000)} km`;

      case "seconds/km": {
        const pace = Math.round(isImperial ? value * 1.609344 : value);

        const minutes = Math.floor(pace / 60);
        const seconds = String(pace % 60).padStart(2, "0");

        return `${minutes}:${seconds} /${isImperial ? "mi" : "km"}`;
      }

      default:
        return `${round(value)} ${unit}`;
    }
  }
  if (loading) {
    return (
      <div className='flex min-h-[70vh] items-center justify-center'>
        <Loader2
          size={32}
          className='animate-spin text-[#A4FF00]'
        />
      </div>
    );
  }

  if (error || !workout) {
    return (
      <main className='mx-auto max-w-5xl px-4 py-10'>
        <div className='flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-red-400'>
          <AlertCircle size={20} />
          {error || "Workout not found."}
        </div>
      </main>
    );
  }

  return (
    <main className='mx-auto max-w-5xl px-4 py-8 sm:px-8 lg:py-10'>
      {/* PAGE HEADER */}

      <div className='mb-8'>
        <p className='mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#8E8E93]'>
          Workout Tracker
        </p>

        <h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
          {workout.name}
        </h1>

        <p className='mt-2 text-sm text-[#8E8E93]'>
          {formatLabel(workout.status)}
        </p>
      </div>

      {/* START SAVED WORKOUT */}
      {workout.status === "planned" && (
        <div className='mb-6 rounded-2xl border border-[#A4FF00]/25 bg-[#141416] p-5'>
          <h2 className='text-lg font-semibold'>Ready to Train?</h2>

          <p className='mt-2 text-sm text-[#8E8E93]'>
            Your workout is saved and ready to begin. Start your session to
            track your performance.
          </p>

          <button
            type='button'
            disabled={startingWorkout || deletingWorkout}
            onClick={handleStartWorkout}
            className='mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#A4FF00] px-4 py-4 font-bold text-black transition hover:bg-[#A4FF00]/90 disabled:opacity-50'
          >
            {startingWorkout ? (
              <>
                <Loader2
                  size={20}
                  className='animate-spin'
                />
                Starting Workout...
              </>
            ) : (
              <>
                <Dumbbell size={20} />
                Start Workout
              </>
            )}
          </button>
        </div>
      )}

      {/* CANCELLED WORKOUT NOTICE */}
      {workout.status === "cancelled" && (
        <div className='mb-6 rounded-2xl border border-red-500/25 bg-red-500/5 p-5'>
          <div className='flex items-center gap-3'>
            <AlertCircle
              size={24}
              className='text-red-400'
            />

            <h2 className='text-lg font-semibold text-red-400'>
              Workout Cancelled
            </h2>
          </div>

          <p className='mt-3 text-sm leading-relaxed text-[#8E8E93]'>
            This workout has been cancelled. Any previously recorded sets have
            been preserved, but this session will not count toward your
            completed workout statistics.
          </p>
        </div>
      )}

      {/* ELAPSED WORKOUT TIMER */}
      <div className='mb-6 rounded-2xl border border-white/15 bg-[#1C1C20] p-5'>
        <div className='flex items-center gap-4'>
          <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-[#A4FF00]/10'>
            <Clock
              size={24}
              className='text-[#A4FF00]'
            />
          </div>

          <div>
            <p className='text-xs font-medium uppercase tracking-wider text-[#8E8E93]'>
              Elapsed Workout Time
            </p>

            <p className='mt-1 text-3xl font-bold tabular-nums text-[#A4FF00]'>
              {String(Math.floor(elapsedSeconds / 3600)).padStart(2, "0")}:
              {String(Math.floor((elapsedSeconds % 3600) / 60)).padStart(
                2,
                "0",
              )}
              :{String(elapsedSeconds % 60).padStart(2, "0")}
            </p>
          </div>
        </div>
      </div>

      {/* WORKOUT SUMMARY */}

      <section className={cardClass}>
        <div className='grid grid-cols-3 gap-3'>
          <div className='rounded-xl bg-[#1C1C20]  p-4'>
            <Dumbbell
              size={20}
              className='mb-3 text-[#FFFFFF]'
            />

            <p className='text-2xl font-bold'>{exercises.length}</p>

            <p className='text-xs text-[#8E8E93]'>Exercises</p>
          </div>

          <div className='rounded-xl bg-[#1C1C20]  p-4'>
            <Layers
              size={20}
              className='mb-3 text-[#FFFFFF]'
            />

            <p className='text-2xl font-bold'>
              {completedSets}/{totalSets}
            </p>

            <p className='text-xs text-[#8E8E93]'>Sets completed</p>
          </div>

          <div className='rounded-xl bg-[#1C1C20]  p-4'>
            <Clock
              size={20}
              className='mb-3 text-[#FFFFFF]'
            />

            <p className='text-2xl font-bold'>{progress}%</p>

            <p className='text-xs text-[#8E8E93]'>Progress</p>
          </div>
        </div>

        <div className='mt-6'>
          <div className='mb-2 flex justify-between text-xs'>
            <span className='text-[#8E8E93]'>Workout progress</span>

            <span className='text-[#A4FF00]'>{progress}%</span>
          </div>

          <div className='h-2 overflow-hidden rounded-full bg-white/10'>
            <div
              className='h-full rounded-full bg-gradient-to-r from-[#8CE800] to-[#A4FF00] shadow-[0_0_12px_rgba(164,255,0,0.35)] transition-all duration-300'
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </section>

      {/* EXERCISES */}

      <div className='mt-6 space-y-5'>
        {exercises.map((item, index) => (
          <section
            key={item.id}
            className={cardClass}
          >
            <button
              type='button'
              onClick={() =>
                setExpandedExerciseId(
                  expandedExerciseId === item.id ? null : item.id,
                )
              }
              className='flex w-full items-start justify-between gap-4 text-left'
            >
              <div className='flex items-start gap-4'>
                <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#A4FF00]/10 font-bold text-white'>
                  {String(index + 1).padStart(2, "0")}
                </div>

                <div>
                  <h2 className='text-lg font-semibold'>
                    {item.exercises.name}
                  </h2>

                  <p className='mt-1 text-xs text-[#8E8E93]'>
                    {formatLabel(item.exercises.muscle_group)}
                    {" · "}
                    {formatLabel(item.exercises.equipment)}
                  </p>
                </div>
              </div>

              <ChevronDown
                className={`mt-2 h-5 w-5 shrink-0 text-[#8E8E93] transition-transform ${
                  expandedExerciseId === item.id ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* EXERCISE TARGETS */}

            <div className='mt-5 grid grid-cols-3 gap-2'>
              <div className='rounded-xl bg-[#1C1C20]  p-3 text-center'>
                <p className='font-bold text-[#FFFFFF]'>
                  {item.workout_sets.length}
                </p>

                <p className='text-xs text-[#8E8E93]'>Target sets</p>
              </div>

              <div className='rounded-xl bg-[#1C1C20]  p-3 text-center'>
                <p className='font-bold text-[#8E8E93]'>
                  {item.target_duration_seconds !== null
                    ? `${item.target_duration_seconds}s`
                    : item.target_distance_meters !== null
                      ? `${item.target_distance_meters}m`
                      : (item.target_reps ?? "—")}
                </p>

                <p className='text-xs text-[#8E8E93]'>
                  {item.target_duration_seconds !== null
                    ? "Duration"
                    : item.target_distance_meters !== null
                      ? "Distance"
                      : "Target reps"}
                </p>
              </div>

              <div className='rounded-xl bg-[#1C1C20]  p-3 text-center'>
                <p className='font-bold text-[#8E8E93]'>
                  {item.rest_seconds ?? 0}s
                </p>

                <p className='text-xs text-[#8E8E93]'>Rest</p>
              </div>
            </div>

            {/* SAVED SETS */}

            {expandedExerciseId === item.id && (
              <>
                <div className='mt-5 flex items-center justify-between gap-3'>
                  <p className='text-xs font-semibold uppercase tracking-wider text-[#8E8E93]'>
                    Saved Sets ({item.workout_sets.length})
                  </p>

                  {workout.status === "in_progress" && (
                    <div className='flex items-center gap-2'>
                      <button
                        type='button'
                        disabled={
                          savingSetId !== null ||
                          cancellingWorkout ||
                          finishingWorkout ||
                          !item.workout_sets.some((set) => !set.is_completed)
                        }
                        onClick={() => handleRemoveSet(item)}
                        className='rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-[#8E8E93] transition hover:border-red-500/40 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-40'
                      >
                        Remove Set
                      </button>

                      <button
                        type='button'
                        disabled={
                          savingSetId !== null ||
                          cancellingWorkout ||
                          finishingWorkout
                        }
                        onClick={() => handleAddSet(item)}
                        className='rounded-xl border border-[#A4FF00]/30 bg-[#A4FF00]/10 px-3 py-2 text-xs font-semibold text-[#A4FF00] transition hover:bg-[#A4FF00]/20 disabled:cursor-not-allowed disabled:opacity-40'
                      >
                        Add Set
                      </button>
                    </div>
                  )}
                </div>

                <div className='mt-5 space-y-3'>
                  {item.workout_sets.map((set) => {
                    const trackingType = item.exercises.tracking_type;
                    const inputs = setInputs[set.id] ?? {
                      weight: "",
                      reps: "",
                      duration: "",
                      distance: "",
                    };

                    const isEditing = editingSetId === set.id;

                    const disabled =
                      (set.is_completed ? !isEditing : editingSetId !== null) ||
                      savingSetId !== null ||
                      cancellingWorkout ||
                      finishingWorkout ||
                      workout.status !== "in_progress";

                    const inputClass =
                      "w-full min-w-0 rounded-lg border border-white/15 bg-[#101010] px-3 py-3 text-sm text-white outline-none focus:border-[#A4FF00] disabled:opacity-50";

                    return (
                      <div
                        key={set.id}
                        className={`rounded-xl border p-4 transition ${
                          set.is_completed
                            ? "border-[#A4FF00]/30 bg-[#A4FF00]/5"
                            : "border-white/15 bg-[#181818]"
                        }`}
                      >
                        {/* SET HEADER */}

                        <div className='mb-4 flex items-center justify-between'>
                          <div className='flex items-center gap-2'>
                            <span className='text-sm font-semibold'>
                              Set {set.set_number}
                            </span>
                          </div>

                          <div className='flex items-center gap-2'>
                            {set.is_completed && !isEditing && (
                              <button
                                type='button'
                                disabled={
                                  savingSetId !== null ||
                                  editingSetId !== null ||
                                  cancellingWorkout ||
                                  finishingWorkout ||
                                  workout.status !== "in_progress"
                                }
                                onClick={() => setEditingSetId(set.id)}
                                className='flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/10 disabled:opacity-50'
                              >
                                <Pencil size={14} />
                              </button>
                            )}

                            <span
                              className={`text-xs ${
                                set.is_completed
                                  ? "text-[#A4FF00]"
                                  : "text-[#8E8E93]"
                              }`}
                            >
                              {set.is_completed ? "Completed" : "Pending"}
                            </span>
                          </div>
                        </div>

                        {/* PERFORMANCE INPUTS */}

                        <div className='grid grid-cols-2 gap-3'>
                          {trackingType === "reps_weight" && (
                            <div>
                              <label className='mb-2 block text-xs text-[#8E8E93]'>
                                Weight (
                                {measurementSystem === "imperial"
                                  ? "lbs"
                                  : "kg"}
                                )
                              </label>

                              <input
                                type='number'
                                min='0'
                                step='any'
                                inputMode='decimal'
                                placeholder='0'
                                value={inputs.weight}
                                disabled={disabled}
                                onChange={(e) =>
                                  updateSetInput(
                                    set.id,
                                    "weight",
                                    e.target.value,
                                  )
                                }
                                className={inputClass}
                              />
                            </div>
                          )}

                          {(trackingType === "reps_weight" ||
                            trackingType === "reps") && (
                            <div>
                              <label className='mb-2 block text-xs text-[#8E8E93]'>
                                Repetitions
                              </label>

                              <input
                                type='number'
                                min='1'
                                step='1'
                                inputMode='numeric'
                                value={inputs.reps}
                                disabled={disabled}
                                onChange={(e) =>
                                  updateSetInput(set.id, "reps", e.target.value)
                                }
                                className={inputClass}
                              />
                            </div>
                          )}

                          {(trackingType === "duration" ||
                            trackingType === "distance") && (
                            <div>
                              <label className='mb-2 block text-xs text-[#8E8E93]'>
                                Duration (seconds)
                              </label>

                              <input
                                type='number'
                                min='1'
                                step='1'
                                inputMode='numeric'
                                value={inputs.duration}
                                disabled={disabled}
                                onChange={(e) =>
                                  updateSetInput(
                                    set.id,
                                    "duration",
                                    e.target.value,
                                  )
                                }
                                className={inputClass}
                              />
                            </div>
                          )}

                          {trackingType === "distance" && (
                            <div>
                              <label className='mb-2 block text-xs text-[#8E8E93]'>
                                Distance (
                                {measurementSystem === "imperial" ? "mi" : "km"}
                                )
                              </label>

                              <input
                                type='number'
                                min='0'
                                step='any'
                                inputMode='decimal'
                                value={inputs.distance}
                                disabled={disabled}
                                onChange={(e) =>
                                  updateSetInput(
                                    set.id,
                                    "distance",
                                    e.target.value,
                                  )
                                }
                                className={inputClass}
                              />
                            </div>
                          )}
                        </div>

                        {/* COMPLETE SET BUTTON */}

                        {/* SET ACTION BUTTONS */}

                        {isEditing ? (
                          <div className='mt-4 grid grid-cols-2 gap-2'>
                            <button
                              type='button'
                              disabled={savingSetId !== null}
                              onClick={() => handleSaveSetEdit(item, set)}
                              className='flex w-full items-center justify-center gap-2 rounded-xl bg-[#A4FF00] px-4 py-3 text-sm font-bold text-black transition hover:bg-[#A4FF00]/90 disabled:opacity-50'
                            >
                              {savingSetId === set.id ? (
                                <>
                                  <Loader2
                                    size={18}
                                    className='animate-spin'
                                  />
                                  Saving...
                                </>
                              ) : (
                                "Save Changes"
                              )}
                            </button>

                            <button
                              type='button'
                              disabled={savingSetId !== null}
                              onClick={() => handleCancelSetEdit(item, set)}
                              className='w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-[#8E8E93] transition hover:bg-white/10 disabled:opacity-50'
                            >
                              Cancel
                            </button>
                          </div>
                        ) : !set.is_completed ? (
                          <button
                            type='button'
                            disabled={disabled}
                            onClick={() => handleCompleteSet(item, set)}
                            className='mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#A4FF00]/50 bg-gradient-to-r from-[#A4FF00] via-[#A4FF00] to-[#A4FF00] px-4 py-3 text-sm font-bold text-black transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-8px_rgba(164,255,0,0.58)] disabled:opacity-50'
                          >
                            {savingSetId === set.id ? (
                              <>
                                <Loader2
                                  size={18}
                                  className='animate-spin'
                                />
                                Saving...
                              </>
                            ) : (
                              "Complete Set"
                            )}
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        ))}
      </div>

      <p className='mt-6 text-center text-xs text-[#8E8E93]'>
        Measurement system: {formatLabel(measurementSystem)}
      </p>

      {/* FINISH WORKOUT BUTTON */}
      {workout.status === "in_progress" && (
        <div className='mt-8 rounded-2xl border border-white/15 bg-[#1C1C20] p-5'>
          <h2 className='text-lg font-semibold'>Finish Workout</h2>

          <p className='mt-2 text-sm text-[#8E8E93]'>
            You have completed {completedSets} of {totalSets} sets. Your
            recorded performance will be saved.
          </p>

          <button
            type='button'
            disabled={
              finishingWorkout ||
              cancellingWorkout ||
              savingSetId !== null ||
              completedSets === 0
            }
            onClick={() => {
              if (
                window.confirm("Are you sure you want to finish this workout?")
              ) {
                handleFinishWorkout();
              }
            }}
            className='mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#A4FF00]/50 bg-gradient-to-r from-[#A4FF00] via-[#A4FF00] to-[#A4FF00] px-4 py-4 font-bold text-black transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-8px_rgba(164,255,0,0.58)] disabled:opacity-50'
          >
            {finishingWorkout ? (
              <>
                <Loader2
                  size={20}
                  className='animate-spin'
                />
                Finishing Workout...
              </>
            ) : (
              "Finish Workout"
            )}
          </button>
        </div>
      )}

      {/* CANCEL WORKOUT BUTTON */}
      {workout.status === "in_progress" && (
        <div className='mt-4'>
          <button
            type='button'
            disabled={
              cancellingWorkout || finishingWorkout || savingSetId !== null
            }
            onClick={() => {
              if (
                window.confirm(
                  "Are you sure you want to cancel this workout? Your recorded sets will be preserved, but this workout will not count toward your completed workout statistics.",
                )
              ) {
                handleCancelWorkout();
              }
            }}
            className='flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50'
          >
            {cancellingWorkout ? (
              <>
                <Loader2
                  size={18}
                  className='animate-spin'
                />
                Cancelling Workout...
              </>
            ) : (
              "Cancel Workout"
            )}
          </button>
        </div>
      )}

      {/* DELETE WORKOUT BUTTON */}
      {["planned", "completed", "cancelled"].includes(workout.status) && (
        <div className='mt-6'>
          <button
            type='button'
            disabled={deletingWorkout || startingWorkout}
            onClick={() => {
              if (
                window.confirm(
                  "Are you sure you want to permanently delete this workout? All associated exercises and recorded sets will be deleted. This action cannot be undone.",
                )
              ) {
                handleDeleteWorkout();
              }
            }}
            className='flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10 disabled:opacity-50'
          >
            {deletingWorkout ? (
              <>
                <Loader2
                  size={18}
                  className='animate-spin'
                />
                Deleting Workout...
              </>
            ) : (
              "Delete Workout"
            )}
          </button>
        </div>
      )}

      {/* ACTION ERROR NOTIFICATION */}
      {actionError && (
        <div
          role='alert'
          className='fixed inset-x-4 top-4 z-[1000] sm:inset-x-auto sm:right-6 sm:w-96'
        >
          <div className='flex items-start gap-3 rounded-xl border border-red-500/30 bg-[#251515] p-4 shadow-xl'>
            <AlertCircle
              size={20}
              className='mt-0.5 shrink-0 text-red-400'
            />

            <div className='flex-1'>
              <p className='text-sm font-semibold text-red-400'>
                Unable to complete set
              </p>

              <p className='mt-1 text-sm text-red-300'>{actionError}</p>
            </div>

            <button
              type='button'
              aria-label='Dismiss error'
              onClick={() => setActionError("")}
              className='text-xl leading-none text-red-400 hover:text-white'
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* FLOATING REST TIMER */}
      {isRestTimerActive && (
        <div className='fixed inset-x-4 bottom-24 z-999 sm:inset-x-auto sm:right-6 sm:w-80 lg:bottom-6'>
          <div className='rounded-2xl border border-[#A4FF00]/30 bg-[#1C1C20] p-5 shadow-2xl'>
            {/* HEADER */}
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <Clock
                  size={20}
                  className='text-[#FFFFFF]'
                />
                <h3 className='font-semibold text-white'>Rest Timer</h3>
              </div>

              <span className='text-xs text-[#8E8E93]'>
                {isRestTimerPaused ? "Paused" : "Recover"}
              </span>
            </div>

            {/* COUNTDOWN */}
            <div className='my-5 text-center'>
              <p className='text-5xl font-bold tabular-nums text-[#A4FF00]'>
                {String(Math.floor(restSecondsRemaining / 60)).padStart(2, "0")}
                :{String(restSecondsRemaining % 60).padStart(2, "0")}
              </p>

              <p className='mt-2 text-xs uppercase tracking-widest text-[#8E8E93]'>
                Rest Remaining
              </p>
            </div>

            {/* PROGRESS BAR */}
            <div className='mb-5 h-2 overflow-hidden rounded-full bg-white/10'>
              <div
                className='h-full rounded-full bg-[#A4FF00] transition-all duration-500'
                style={{
                  width: `${
                    restTotalSeconds > 0
                      ? (restSecondsRemaining / restTotalSeconds) * 100
                      : 0
                  }%`,
                }}
              />
            </div>

            {/* TIMER CONTROLS */}
            <div className='grid grid-cols-3 gap-2'>
              <button
                type='button'
                onClick={() => adjustRestTimer(-15)}
                className='rounded-xl border border-white/10 bg-white/[0.04] py-3 text-sm font-semibold text-white transition hover:border-white/25 hover:bg-white/[0.10]'
              >
                -15 sec
              </button>

              <button
                type='button'
                onClick={toggleRestTimerPause}
                className='rounded-xl bg-white/10 py-3 text-sm font-semibold text-white hover:bg-white/20'
              >
                {isRestTimerPaused ? "Resume" : "Pause"}
              </button>

              <button
                type='button'
                onClick={() => adjustRestTimer(15)}
                className='rounded-xl border border-white/10 bg-white/[0.04] py-3 text-sm font-semibold text-white transition hover:border-white/25 hover:bg-white/[0.10]'
              >
                +15 sec
              </button>
            </div>

            {/* SKIP REST */}
            <button
              type='button'
              onClick={skipRestTimer}
              className='mt-3 w-full rounded-xl border border-[#A4FF00]/50 bg-gradient-to-r from-[#A4FF00] via-[#A4FF00] to-[#A4FF00] py-3 text-sm font-bold text-black transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-8px_rgba(164,255,0,0.58)]'
            >
              Skip Rest
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
