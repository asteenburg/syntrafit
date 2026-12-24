"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Loader2,
  AlertCircle,
  Ruler,
  Scale,
  CalendarDays,
  Trash2,
} from "lucide-react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const supabase = createClient();

type MeasurementSystem = "imperial" | "metric";

interface BodyMeasurement {
  id: string;
  user_id: string;
  weight_kg: number | null;
  body_fat_percentage: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  arms_cm: number | null;
  thighs_cm: number | null;
  notes: string | null;
  measured_at: string;
  created_at: string;
}

type MeasurementFormData = {
  weight: string;
  bodyFat: string;
  chest: string;
  waist: string;
  hips: string;
  arms: string;
  thighs: string;
  notes: string;
};

const initialMeasurementForm: MeasurementFormData = {
  weight: "",
  bodyFat: "",
  chest: "",
  waist: "",
  hips: "",
  arms: "",
  thighs: "",
  notes: "",
};

function MeasurementLineChart({
  title,
  unit,
  data,
  color,
}: {
  title: string;
  unit: string;
  data: { date: string; value: number | null }[];
  color: string;
}) {
  const populatedData = data.filter((item) => item.value !== null);

  return (
    <div className='rounded-2xl border border-white/10 bg-[#1C1C20] p-5 sm:p-6'>
      <div className='mb-5'>
        <h3 className='font-semibold text-white'>{title}</h3>
        <p className='mt-1 text-xs text-zinc-500'>{unit}</p>
      </div>

      {populatedData.length < 2 ? (
        <div className='flex h-64 items-center justify-center text-center text-sm text-zinc-500'>
          Record at least two {title.toLowerCase()} measurements to see your
          progress.
        </div>
      ) : (
        <div className='h-72 w-full'>
          <ResponsiveContainer
            width='100%'
            height='100%'
          >
            <LineChart
              data={populatedData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray='3 3'
                stroke='rgba(255,255,255,0.08)'
              />

              <XAxis
                dataKey='date'
                stroke='#8E8E93'
                tick={{ fill: "#8E8E93", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                stroke='#8E8E93'
                tick={{ fill: "#8E8E93", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                domain={["auto", "auto"]}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#1C1C20",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  color: "#fff",
                }}
                formatter={(value) => [
                  `${Number(value).toFixed(1)} ${unit}`,
                  title,
                ]}
              />

              <Line
                type='monotone'
                dataKey='value'
                stroke={color}
                strokeWidth={2.5}
                dot={{ r: 4, fill: color, strokeWidth: 0 }}
                activeDot={{ r: 6 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export default function MeasurementsPage() {
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [measurementSystem, setMeasurementSystem] =
    useState<MeasurementSystem>("imperial");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState<MeasurementFormData>(
    initialMeasurementForm,
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  async function handleSaveMeasurement() {
    setFormError("");
    setFormSuccess("");

    const fields = [
      formData.weight,
      formData.bodyFat,
      formData.chest,
      formData.waist,
      formData.hips,
      formData.arms,
      formData.thighs,
    ];

    if (fields.every((value) => value.trim() === "")) {
      setFormError("Enter at least one measurement before saving.");
      return;
    }

    const numericValues = fields.map((value) =>
      value.trim() === "" ? null : Number(value),
    );

    if (
      numericValues.some(
        (value) => value !== null && (!Number.isFinite(value) || value < 0),
      )
    ) {
      setFormError("Measurements must be valid non-negative numbers.");
      return;
    }

    const bodyFat = numericValues[1];

    if (bodyFat !== null && bodyFat > 100) {
      setFormError("Body-fat percentage must be between 0 and 100.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("You must be signed in to save measurements.");

      const toKg = (value: number | null) =>
        value === null
          ? null
          : measurementSystem === "imperial"
            ? value / 2.20462
            : value;

      const toCm = (value: number | null) =>
        value === null
          ? null
          : measurementSystem === "imperial"
            ? value * 2.54
            : value;

      const { data, error: insertError } = await supabase
        .from("body_measurements")
        .insert({
          user_id: user.id,
          weight_kg: toKg(numericValues[0]),
          body_fat_percentage: numericValues[1],
          chest_cm: toCm(numericValues[2]),
          waist_cm: toCm(numericValues[3]),
          hips_cm: toCm(numericValues[4]),
          arms_cm: toCm(numericValues[5]),
          thighs_cm: toCm(numericValues[6]),
          notes: formData.notes.trim() || null,
        })
        .select(
          "id, user_id, weight_kg, body_fat_percentage, chest_cm, waist_cm, hips_cm, arms_cm, thighs_cm, notes, measured_at, created_at",
        )
        .single();

      if (insertError) throw insertError;

      setMeasurements((previous) =>
        [data as BodyMeasurement, ...previous].sort(
          (a, b) =>
            new Date(b.measured_at).getTime() -
            new Date(a.measured_at).getTime(),
        ),
      );

      setFormData(initialMeasurementForm);
      setFormSuccess("Measurement saved successfully.");
    } catch (err) {
      console.error("Error saving measurement:", err);
      setFormError(
        err instanceof Error ? err.message : "Unable to save your measurement.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMeasurement() {
    if (!deleteId) return;

    setDeleting(true);
    setDeleteError("");

    try {
      const { error } = await supabase
        .from("body_measurements")
        .delete()
        .eq("id", deleteId);

      if (error) throw error;

      setMeasurements((previous) =>
        previous.filter((measurement) => measurement.id !== deleteId),
      );

      setDeleteId(null);
    } catch (err) {
      console.error("Error deleting measurement:", err);
      setDeleteError(
        err instanceof Error ? err.message : "Unable to delete measurement.",
      );
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    async function loadMeasurements() {
      try {
        setLoading(true);
        setError("");

        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (!user) {
          setError("You must be signed in to view your measurements.");
          return;
        }

        const [measurementResult, preferenceResult] = await Promise.all([
          supabase
            .from("body_measurements")
            .select(
              "id, user_id, weight_kg, body_fat_percentage, chest_cm, waist_cm, hips_cm, arms_cm, thighs_cm, notes, measured_at, created_at",
            )
            .eq("user_id", user.id)
            .order("measured_at", { ascending: false }),

          supabase
            .from("user_preferences")
            .select("measurement_system")
            .eq("user_id", user.id)
            .maybeSingle(),
        ]);

        if (measurementResult.error) throw measurementResult.error;

        setMeasurements(measurementResult.data ?? []);

        if (
          preferenceResult.data?.measurement_system === "metric" ||
          preferenceResult.data?.measurement_system === "imperial"
        ) {
          setMeasurementSystem(preferenceResult.data.measurement_system);
        }
      } catch (err) {
        console.error("Error loading measurements:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your measurements.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadMeasurements();
  }, []);

  function formatWeight(weightKg: number | null): string {
    if (weightKg === null) return "—";

    if (measurementSystem === "imperial") {
      return `${(weightKg * 2.20462).toFixed(1)} lb`;
    }

    return `${weightKg.toFixed(1)} kg`;
  }

  const latestWeightMeasurement =
    measurements.find((measurement) => measurement.weight_kg !== null) ?? null;

  const latestBodyFatMeasurement =
    measurements.find(
      (measurement) => measurement.body_fat_percentage !== null,
    ) ?? null;

  const latestMeasurement = measurements[0] ?? null;
  const chartData = useMemo(() => {
    return [...measurements].reverse().map((measurement) => ({
      date: new Date(measurement.measured_at).toLocaleDateString("en-CA", {
        month: "short",
        day: "numeric",
      }),
      weight:
        measurement.weight_kg !== null
          ? Number(
              (measurementSystem === "imperial"
                ? measurement.weight_kg * 2.20462
                : measurement.weight_kg
              ).toFixed(1),
            )
          : null,
      bodyFat:
        measurement.body_fat_percentage !== null
          ? Number(measurement.body_fat_percentage)
          : null,
      waist:
        measurement.waist_cm !== null
          ? Number(
              (measurementSystem === "imperial"
                ? measurement.waist_cm / 2.54
                : measurement.waist_cm
              ).toFixed(1),
            )
          : null,
      chest:
        measurement.chest_cm !== null
          ? Number(
              (measurementSystem === "imperial"
                ? measurement.chest_cm / 2.54
                : measurement.chest_cm
              ).toFixed(1),
            )
          : null,
      hips:
        measurement.hips_cm !== null
          ? Number(
              (measurementSystem === "imperial"
                ? measurement.hips_cm / 2.54
                : measurement.hips_cm
              ).toFixed(1),
            )
          : null,
      arms:
        measurement.arms_cm !== null
          ? Number(
              (measurementSystem === "imperial"
                ? measurement.arms_cm / 2.54
                : measurement.arms_cm
              ).toFixed(1),
            )
          : null,
      thighs:
        measurement.thighs_cm !== null
          ? Number(
              (measurementSystem === "imperial"
                ? measurement.thighs_cm / 2.54
                : measurement.thighs_cm
              ).toFixed(1),
            )
          : null,
    }));
  }, [measurements, measurementSystem]);

  if (loading) {
    return (
      <div
        role='status'
        aria-label='Loading measurements'
        className='flex min-h-[70vh] items-center justify-center'
      >
        <Loader2
          size={32}
          className='animate-spin text-[#A4FF00]'
        />
      </div>
    );
  }

  if (error) {
    return (
      <main className='mx-auto max-w-6xl px-4 py-10 sm:px-8'>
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

  return (
    <main className='mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10'>
      {/* PAGE HEADER */}

      <div className='mb-8'>
        <p className='mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#8E8E93] uppercase'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#A4FF00]' />
          Body Tracking
        </p>

        <h1 className='bg-gradient-to-r from-white via-white to-zinc-300 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl'>
          Measurements
        </h1>

        <p className='mt-2 text-sm text-zinc-400'>
          Track your body measurements and monitor changes over time.
        </p>
      </div>

      {/* MEASUREMENT OVERVIEW */}

      <section className='mb-8'>
        <div className='mb-4 flex items-center justify-between'>
          <h2 className='text-xl font-bold text-white'>Overview</h2>

          <span className='rounded-lg border border-white/10 bg-[#1C1C20] px-3 py-1.5 text-xs font-medium text-zinc-400'>
            {measurementSystem === "imperial" ? "Imperial" : "Metric"}
          </span>
        </div>

        {latestMeasurement ? (
          <>
            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2'>
              {/* LATEST WEIGHT */}

              <div className='rounded-2xl border border-white/10 bg-[#1C1C20] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)]'>
                <div className='mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#252529]'>
                  <Scale
                    size={20}
                    className='text-[#A4FF00]'
                  />
                </div>

                <p className='text-3xl font-extrabold tracking-tight text-white tabular-nums sm:text-4xl'>
                  {formatWeight(latestWeightMeasurement?.weight_kg ?? null)}
                </p>

                <p className='mt-2 text-sm font-medium text-zinc-400'>
                  Latest Weight
                </p>
              </div>

              {/* BODY FAT */}

              <div className='rounded-2xl border border-white/10 bg-[#1C1C20] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)]'>
                <div className='mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#252529]'>
                  <Ruler
                    size={20}
                    className='text-[#A4FF00]'
                  />
                </div>

                <p className='text-3xl font-extrabold tracking-tight text-white tabular-nums sm:text-4xl'>
                  {latestBodyFatMeasurement?.body_fat_percentage !== null &&
                  latestBodyFatMeasurement?.body_fat_percentage !== undefined
                    ? `${latestBodyFatMeasurement.body_fat_percentage.toFixed(1)}%`
                    : "—"}
                </p>

                <p className='mt-2 text-sm font-medium text-zinc-400'>
                  Body Fat
                </p>
              </div>
            </div>

            <div className='mt-3 grid grid-cols-1 gap-2 text-xs text-zinc-500 sm:grid-cols-2'>
              <div className='flex items-center gap-2'>
                <CalendarDays size={14} />
                Weight recorded{" "}
                {latestWeightMeasurement
                  ? new Date(
                      latestWeightMeasurement.measured_at,
                    ).toLocaleDateString("en-CA", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "—"}
              </div>

              <div className='flex items-center gap-2'>
                <CalendarDays size={14} />
                Body fat recorded{" "}
                {latestBodyFatMeasurement
                  ? new Date(
                      latestBodyFatMeasurement.measured_at,
                    ).toLocaleDateString("en-CA", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "—"}
              </div>
            </div>
          </>
        ) : (
          <div className='rounded-2xl border border-white/10 bg-[#1C1C20] p-6 text-center'>
            <Ruler
              size={28}
              className='mx-auto mb-3 text-zinc-500'
            />

            <p className='font-semibold text-white'>
              No measurements recorded yet
            </p>

            <p className='mt-2 text-sm text-zinc-400'>
              Add your first measurement to start tracking your progress.
            </p>
          </div>
        )}
      </section>
      {/* ADD MEASUREMENT */}

      <section className='mb-8 rounded-2xl border border-white/10 bg-[#1C1C20] p-5 sm:p-6'>
        <div className='mb-5'>
          <h2 className='text-xl font-bold text-white'>Add Measurement</h2>

          <p className='mt-1 text-sm text-zinc-400'>
            Record your latest body measurements.
          </p>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleSaveMeasurement();
          }}
        >
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {(
              [
                {
                  key: "weight",
                  label: "Weight",
                  unit: measurementSystem === "imperial" ? "lb" : "kg",
                },
                { key: "bodyFat", label: "Body Fat", unit: "%" },
                {
                  key: "chest",
                  label: "Chest",
                  unit: measurementSystem === "imperial" ? "in" : "cm",
                },
                {
                  key: "waist",
                  label: "Waist",
                  unit: measurementSystem === "imperial" ? "in" : "cm",
                },
                {
                  key: "hips",
                  label: "Hips",
                  unit: measurementSystem === "imperial" ? "in" : "cm",
                },
                {
                  key: "arms",
                  label: "Arms",
                  unit: measurementSystem === "imperial" ? "in" : "cm",
                },
                {
                  key: "thighs",
                  label: "Thighs",
                  unit: measurementSystem === "imperial" ? "in" : "cm",
                },
              ] as const
            ).map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`measurement-${field.key}`}
                  className='mb-2 block text-sm font-medium text-zinc-300'
                >
                  {field.label} ({field.unit})
                </label>

                <input
                  id={`measurement-${field.key}`}
                  type='number'
                  min='0'
                  step='0.1'
                  value={formData[field.key]}
                  onChange={(event) =>
                    setFormData((previous) => ({
                      ...previous,
                      [field.key]: event.target.value,
                    }))
                  }
                  placeholder='Enter value'
                  className='w-full rounded-xl border border-white/10 bg-[#111113] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-[#A4FF00]/40 focus:ring-1 focus:ring-[#A4FF00]/20'
                />
              </div>
            ))}
          </div>

          <div className='mt-4'>
            <label
              htmlFor='measurement-notes'
              className='mb-2 block text-sm font-medium text-zinc-300'
            >
              Notes (optional)
            </label>

            <textarea
              id='measurement-notes'
              rows={3}
              value={formData.notes}
              onChange={(event) =>
                setFormData((previous) => ({
                  ...previous,
                  notes: event.target.value,
                }))
              }
              placeholder='Add any notes about this measurement...'
              className='w-full resize-none rounded-xl border border-white/10 bg-[#111113] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-[#A4FF00]/40 focus:ring-1 focus:ring-[#A4FF00]/20'
            />
          </div>

          {formError && (
            <div
              role='alert'
              className='mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400'
            >
              {formError}
            </div>
          )}

          {formSuccess && (
            <div
              role='status'
              className='mt-4 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-[#A4FF00]'
            >
              {formSuccess}
            </div>
          )}

          <button
            type='submit'
            disabled={saving}
            className='mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-5 py-3 text-sm font-bold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50'
          >
            {saving ? (
              <>
                <Loader2
                  size={17}
                  className='animate-spin'
                />
                Saving Measurement...
              </>
            ) : (
              "Save Measurement"
            )}
          </button>
        </form>
      </section>
      {/* PROGRESS CHARTS */}

      <section className='mb-8 space-y-6'>
        <div>
          <h2 className='text-xl font-bold text-white'>Progress Charts</h2>
          <p className='mt-1 text-sm text-zinc-400'>
            Track how your measurements change over time.
          </p>
        </div>

        {/* WEIGHT CHART */}
        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
          <div className='rounded-2xl border border-white/10 bg-[#1C1C20] p-5 sm:p-6'>
            <div className='mb-5 flex items-center justify-between'>
              <div>
                <h3 className='font-semibold text-white'>Weight</h3>
                <p className='mt-1 text-xs text-zinc-500'>
                  {measurementSystem === "imperial"
                    ? "Pounds (lb)"
                    : "Kilograms (kg)"}
                </p>
              </div>
            </div>

            {chartData.filter((item) => item.weight !== null).length < 2 ? (
              <div className='flex h-64 items-center justify-center text-center text-sm text-zinc-500'>
                Record at least two weight measurements to see your progress.
              </div>
            ) : (
              <div className='h-72 w-full'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart
                    data={chartData.filter((item) => item.weight !== null)}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray='3 3'
                      stroke='rgba(255,255,255,0.08)'
                    />
                    <XAxis
                      dataKey='date'
                      stroke='#8E8E93'
                      tick={{ fill: "#8E8E93", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      stroke='#8E8E93'
                      tick={{ fill: "#8E8E93", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      domain={["auto", "auto"]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1C1C20",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        color: "#fff",
                      }}
                      formatter={(value) => [
                        `${Number(value).toFixed(1)} ${measurementSystem === "imperial" ? "lb" : "kg"}`,
                        "Weight",
                      ]}
                    />
                    <Line
                      type='monotone'
                      dataKey='weight'
                      stroke='#A4FF00'
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: "#A4FF00", strokeWidth: 0 }}
                      activeDot={{ r: 6 }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* BODY FAT CHART */}

          <div className='rounded-2xl border border-white/10 bg-[#1C1C20] p-5 sm:p-6'>
            <div className='mb-5'>
              <h3 className='font-semibold text-white'>Body Fat</h3>
              <p className='mt-1 text-xs text-zinc-500'>Percentage (%)</p>
            </div>

            {chartData.filter((item) => item.bodyFat !== null).length < 2 ? (
              <div className='flex h-64 items-center justify-center text-center text-sm text-zinc-500'>
                Record at least two body-fat measurements to see your progress.
              </div>
            ) : (
              <div className='h-72 w-full'>
                <ResponsiveContainer
                  width='100%'
                  height='100%'
                >
                  <LineChart
                    data={chartData.filter((item) => item.bodyFat !== null)}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray='3 3'
                      stroke='rgba(255,255,255,0.08)'
                    />
                    <XAxis
                      dataKey='date'
                      stroke='#8E8E93'
                      tick={{ fill: "#8E8E93", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      stroke='#8E8E93'
                      tick={{ fill: "#8E8E93", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      domain={["auto", "auto"]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1C1C20",
                        border: "1px solid rgba(255,255,255,0.1)",
                        borderRadius: "12px",
                        color: "#fff",
                      }}
                      formatter={(value) => [
                        `${Number(value).toFixed(1)}%`,
                        "Body Fat",
                      ]}
                    />
                    <Line
                      type='monotone'
                      dataKey='bodyFat'
                      stroke='#F5A623'
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: "#F5A623", strokeWidth: 0 }}
                      activeDot={{ r: 6 }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
        {/* BODY MEASUREMENT CHARTS */}

        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
          <MeasurementLineChart
            color='#A4FF00'
            title='Waist'
            unit={
              measurementSystem === "imperial"
                ? "Inches (in)"
                : "Centimeters (cm)"
            }
            data={chartData.map((item) => ({
              date: item.date,
              value: item.waist,
            }))}
          />

          <MeasurementLineChart
            color='#A4FF00'
            title='Chest'
            unit={
              measurementSystem === "imperial"
                ? "Inches (in)"
                : "Centimeters (cm)"
            }
            data={chartData.map((item) => ({
              date: item.date,
              value: item.chest,
            }))}
          />

          <MeasurementLineChart
            color='#A4FF00'
            title='Hips'
            unit={
              measurementSystem === "imperial"
                ? "Inches (in)"
                : "Centimeters (cm)"
            }
            data={chartData.map((item) => ({
              date: item.date,
              value: item.hips,
            }))}
          />

          <MeasurementLineChart
            color='#A4FF00'
            title='Arms'
            unit={
              measurementSystem === "imperial"
                ? "Inches (in)"
                : "Centimeters (cm)"
            }
            data={chartData.map((item) => ({
              date: item.date,
              value: item.arms,
            }))}
          />

          <MeasurementLineChart
            color='#A4FF00'
            title='Thighs'
            unit={
              measurementSystem === "imperial"
                ? "Inches (in)"
                : "Centimeters (cm)"
            }
            data={chartData.map((item) => ({
              date: item.date,
              value: item.thighs,
            }))}
          />
        </div>
      </section>

      {/* MEASUREMENT HISTORY */}

      <section className='mb-8'>
        <div className='mb-5'>
          <h2 className='text-xl font-bold text-white'>Measurement History</h2>
          <p className='mt-1 text-sm text-zinc-400'>
            Review your previous measurements.
          </p>
        </div>

        {measurements.length === 0 ? (
          <div className='rounded-2xl border border-white/10 bg-[#1C1C20] p-8 text-center'>
            <Ruler
              size={28}
              className='mx-auto mb-3 text-zinc-500'
            />
            <p className='font-medium text-white'>No measurements yet</p>
            <p className='mt-1 text-sm text-zinc-500'>
              Your saved measurements will appear here.
            </p>
          </div>
        ) : (
          <div className='space-y-4'>
            {measurements.map((measurement) => (
              <div
                key={measurement.id}
                className='rounded-2xl border border-white/10 bg-[#1C1C20] p-5 shadow-[0_8px_24px_-16px_rgba(0,0,0,0.8)] transition-colors hover:border-white/20 sm:p-6'
              >
                <div className='mb-4 flex items-center justify-between gap-3'>
                  <div className='flex items-center gap-2'>
                    <CalendarDays
                      size={16}
                      className='text-zinc-500'
                    />
                    <span className='text-sm font-semibold text-white'>
                      {new Date(measurement.measured_at).toLocaleDateString(
                        "en-CA",
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        },
                      )}
                    </span>
                  </div>

                  <span className='text-xs font-medium text-zinc-500'>
                    {
                      [
                        measurement.weight_kg,
                        measurement.body_fat_percentage,
                        measurement.chest_cm,
                        measurement.waist_cm,
                        measurement.hips_cm,
                        measurement.arms_cm,
                        measurement.thighs_cm,
                      ].filter((value) => value !== null).length
                    }{" "}
                    recorded
                  </span>

                  <button
                    type='button'
                    onClick={() => {
                      setDeleteError("");
                      setDeleteId(measurement.id);
                    }}
                    className='rounded-lg p-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400'
                    aria-label='Delete measurement'
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <div className='grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-4'>
                  {[
                    {
                      label: "Weight",
                      value:
                        measurement.weight_kg !== null
                          ? `${(measurementSystem === "imperial"
                              ? measurement.weight_kg * 2.20462
                              : measurement.weight_kg
                            ).toFixed(
                              1,
                            )} ${measurementSystem === "imperial" ? "lb" : "kg"}`
                          : null,
                    },
                    {
                      label: "Body Fat",
                      value:
                        measurement.body_fat_percentage !== null
                          ? `${measurement.body_fat_percentage}%`
                          : null,
                    },
                    ...(
                      [
                        ["Chest", measurement.chest_cm],
                        ["Waist", measurement.waist_cm],
                        ["Hips", measurement.hips_cm],
                        ["Arms", measurement.arms_cm],
                        ["Thighs", measurement.thighs_cm],
                      ] as const
                    ).map(([label, value]) => ({
                      label,
                      value:
                        value !== null
                          ? `${Number(
                              (measurementSystem === "imperial"
                                ? value / 2.54
                                : value
                              ).toFixed(1),
                            )} ${measurementSystem === "imperial" ? "in" : "cm"}`
                          : null,
                    })),
                  ]
                    .filter((item) => item.value !== null)
                    .map((item) => (
                      <div key={item.label}>
                        <p className='text-xs text-zinc-500'>{item.label}</p>
                        <p className='mt-1 text-sm font-semibold text-white'>
                          {item.value}
                        </p>
                      </div>
                    ))}
                </div>

                {measurement.notes && (
                  <div className='mt-4 border-t border-white/10 pt-3'>
                    <p className='text-xs text-zinc-500'>Notes</p>
                    <p className='mt-1 text-sm text-zinc-300'>
                      {measurement.notes}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* DELETE CONFIRMATION MODAL */}

      {deleteId && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm'>
          <div className='w-full max-w-md rounded-2xl border border-white/10 bg-[#1C1C20] p-6 shadow-2xl'>
            <div className='mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10'>
              <Trash2
                size={22}
                className='text-red-400'
              />
            </div>

            <h2 className='text-xl font-bold text-white'>
              Delete Measurement?
            </h2>

            <p className='mt-2 text-sm leading-relaxed text-zinc-400'>
              Are you sure you want to delete this measurement entry? This
              action cannot be undone.
            </p>

            {deleteError && (
              <div
                role='alert'
                className='mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400'
              >
                {deleteError}
              </div>
            )}

            <div className='mt-6 flex gap-3'>
              <button
                type='button'
                onClick={() => {
                  setDeleteId(null);
                  setDeleteError("");
                }}
                disabled={deleting}
                className='flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50'
              >
                Cancel
              </button>

              <button
                type='button'
                onClick={() => void handleDeleteMeasurement()}
                disabled={deleting}
                className='flex-1 rounded-xl bg-red-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50'
              >
                {deleting ? "Deleting..." : "Delete Measurement"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
