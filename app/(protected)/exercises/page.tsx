"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

import {
  Dumbbell,
  Search,
  Layers,
  LoaderCircle,
  AlertCircle,
  X,
  ArrowRight,
} from "lucide-react";

interface ExerciseCategory {
  muscle_group: string;
}

function formatLabel(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getBodyRegion(muscleGroup: string) {
  const group = muscleGroup.toLowerCase();

  const upperBody = [
    "chest",
    "back",
    "shoulders",
    "biceps",
    "triceps",
    "forearms",
  ];

  const lowerBody = ["quadriceps", "hamstrings", "glutes", "calves"];

  if (upperBody.includes(group)) return "Upper Body";
  if (lowerBody.includes(group)) return "Lower Body";
  if (group === "core") return "Core";
  if (["cardio", "conditioning"].includes(group)) {
    return "Cardio & Conditioning";
  }

  return "Other";
}

export default function ExerciseLibraryPage() {
  const [categories, setCategories] = useState<
    { name: string; count: number }[]
  >([]);
  const [totalExercises, setTotalExercises] = useState(0);
  const [equipmentCount, setEquipmentCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        const supabase = createClient();

        const { data, count, error } = await supabase
          .from("exercises")
          .select("muscle_group, equipment", { count: "exact" })
          .eq("is_active", true);

        if (error) throw error;

        if (!cancelled) {
          const exercises = data ?? [];
          const counts = new Map<string, number>();
          const equipmentTypes = new Set<string>();

          exercises.forEach((exercise) => {
            const group = exercise.muscle_group;

            if (group) {
              counts.set(group, (counts.get(group) ?? 0) + 1);
            }

            if (exercise.equipment) {
              equipmentTypes.add(exercise.equipment);
            }
          });

          const sortedCategories = Array.from(counts.entries())
            .map(([name, categoryCount]) => ({
              name,
              count: categoryCount,
            }))
            .sort((a, b) => a.name.localeCompare(b.name));

          setCategories(sortedCategories);
          setTotalExercises(count ?? exercises.length);
          setEquipmentCount(equipmentTypes.size);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load the exercise library.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return categories;

    return categories.filter((category) =>
      formatLabel(category.name).toLowerCase().includes(query),
    );
  }, [categories, search]);

  const groupedCategories = useMemo(() => {
    const sectionOrder = [
      "Upper Body",
      "Lower Body",
      "Core",
      "Cardio & Conditioning",
      "Other",
    ];

    const groups = new Map<string, typeof filteredCategories>();

    filteredCategories.forEach((category) => {
      const region = getBodyRegion(category.name);

      groups.set(region, [...(groups.get(region) ?? []), category]);
    });

    return sectionOrder
      .filter((section) => groups.has(section))
      .map((section) => ({
        name: section,
        categories: groups.get(section)!,
      }));
  }, [filteredCategories]);

  return (
    <main className="relative mx-auto max-w-7xl px-4 py-8 text-white selection:bg-[#A4FF00] selection:text-black sm:px-6 lg:px-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] bg-[radial-gradient(ellipse_at_top,rgba(164,255,0,0.13),transparent_68%)]"
      />

      <header className="mb-8">
        <p className="mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#A4FF00] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#A4FF00] shadow-[0_0_8px_#A4FF00]" />
          SyntraFit / Training
        </p>

        <h1 className="bg-gradient-to-r from-white via-white to-zinc-300 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl">
          Exercise Library
        </h1>

        <p className="mt-2 text-sm text-zinc-400">
          Explore exercises by muscle group and build better workouts.
        </p>
      </header>

      {loading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#A4FF00]/25 bg-[#A4FF00]/10 shadow-[0_0_28px_rgba(164,255,0,0.18)]">
            <LoaderCircle size={30} className="animate-spin text-[#A4FF00]" />
          </div>
          <p className="text-sm text-zinc-400">Loading exercise library...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/30 bg-gradient-to-r from-red-950/50 to-red-950/20 p-6 shadow-[0_12px_28px_-14px_rgba(239,68,68,0.45)]">
          <AlertCircle className="mb-3 text-red-400" />

          <h2 className="font-semibold text-red-300">
            Unable to load exercises
          </h2>

          <p className="mt-2 text-sm text-zinc-400">{error}</p>

          <button
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:border-[#A4FF00]/40 hover:bg-white/15"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
            <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-4 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A4FF00]/35 sm:p-5">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#A4FF00]/20 bg-[#A4FF00]/10">
                <Dumbbell size={20} className="text-[#A4FF00]" />
              </div>

              <p className="text-3xl font-extrabold text-white tabular-nums">
                {totalExercises}
              </p>

              <p className="mt-1 text-xs font-medium text-zinc-400 sm:text-sm">
                Total exercises
              </p>
            </div>

            <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-4 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A4FF00]/35 sm:p-5">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#A4FF00]/20 bg-[#A4FF00]/10">
                <Layers size={20} className="text-[#A4FF00]" />
              </div>

              <p className="text-3xl font-extrabold text-white tabular-nums">
                {categories.length}
              </p>

              <p className="mt-1 text-xs font-medium text-zinc-400 sm:text-sm">
                Muscle groups
              </p>
            </div>

            <div className="group relative hidden overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A4FF00]/35 lg:block">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#A4FF00]/20 bg-[#A4FF00]/10">
                <Dumbbell size={20} className="text-[#A4FF00]" />
              </div>

              <p className="text-3xl font-extrabold text-white tabular-nums">
                {equipmentCount}
              </p>

              <p className="mt-1 text-sm font-medium text-zinc-400">
                Equipment types
              </p>
            </div>
          </section>

          <section className="mb-6">
            <div className="relative">
              <Search
                size={20}
                className="absolute top-1/2 left-4 -translate-y-1/2 text-zinc-400"
              />

              <input
                type="search"
                aria-label="Search muscle groups"
                placeholder="Search muscle groups..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#181A16] py-3.5 pr-12 pl-12 text-sm text-white shadow-[0_10px_24px_-14px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition placeholder:text-zinc-500 focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15"
              />

              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute top-1/2 right-4 -translate-y-1/2 rounded-md p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </section>

          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-white">
                Browse by muscle group
              </h2>

              <p className="mt-1 text-xs text-zinc-400">
                Select a muscle group to explore its exercises.
              </p>
            </div>

            <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs font-medium text-zinc-400 tabular-nums">
              {filteredCategories.length} groups
            </span>
          </div>

          {filteredCategories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-gradient-to-b from-[#151813] to-[#0C0D0B] px-6 py-12 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
                <Search size={28} className="text-zinc-500" />
              </div>

              <h2 className="font-semibold text-white">
                No muscle groups found
              </h2>

              <p className="mt-2 text-sm text-zinc-400">Try another search.</p>

              <button
                onClick={() => setSearch("")}
                className="mt-5 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-4 py-2.5 text-sm font-bold text-black shadow-[0_10px_24px_-8px_rgba(164,255,0,0.45)] transition hover:-translate-y-0.5"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {groupedCategories.map((group) => (
                <section key={group.name}>
                  <h3 className="mb-3 text-sm font-bold tracking-wide text-[#A4FF00]">
                    {group.name}
                  </h3>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {group.categories.map((category) => (
                      <Link
                        key={category.name}
                        href={`/exercises/${encodeURIComponent(category.name)}`}
                        className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-4 shadow-[0_10px_24px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A4FF00]/40 hover:bg-[#191C17] hover:shadow-[0_14px_30px_-12px_rgba(164,255,0,0.16)]"
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#A4FF00]/25 bg-[#A4FF00]/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition duration-200 group-hover:border-[#A4FF00]/45 group-hover:bg-[#A4FF00]/15">
                          <Dumbbell size={22} className="text-[#A4FF00]" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-bold text-white transition-colors group-hover:text-[#A4FF00]">
                            {formatLabel(category.name)}
                          </h3>

                          <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                            {category.count}{" "}
                            {category.count === 1 ? "exercise" : "exercises"}
                          </p>
                        </div>

                        <ArrowRight
                          size={18}
                          className="shrink-0 text-zinc-500 transition duration-200 group-hover:translate-x-1 group-hover:text-[#A4FF00]"
                        />
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
