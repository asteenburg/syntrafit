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
  ChevronDown,
} from "lucide-react";

const exerciseCategories = [
  {
    name: "upper_body",
    label: "Upper Body",
    groups: ["chest", "back", "shoulders", "biceps", "triceps", "forearms"],
  },
  {
    name: "lower_body",
    label: "Lower Body",
    groups: [
      "quadriceps",
      "hamstrings",
      "glutes",
      "calves",
      "adductors",
      "tibialis",
    ],
  },
  {
    name: "core",
    label: "Core",
    groups: ["core"],
  },
  {
    name: "cardio",
    label: "Cardio",
    groups: ["cardio"],
  },
  {
    name: "full_body",
    label: "Full Body",
    groups: ["full_body"],
  },
];

function formatLabel(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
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
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);

  function toggleCategory(category: string) {
    setExpandedCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    );
  }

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
    return exerciseCategories
      .map((section) => ({
        ...section,
        groups: section.groups.flatMap((group) => {
          const match = filteredCategories.find(
            (category) => category.name === group,
          );

          return match ? [match] : [];
        }),
      }))
      .filter((section) => section.groups.length > 0);
  }, [filteredCategories]);

  return (
    <main className='relative mx-auto max-w-7xl px-4 py-8 text-white selection:bg-[#8B5CF6]/30 selection:text-white sm:px-6 lg:px-10'>
      <header className='mb-8'>
        <p className='mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#9292A1] uppercase'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#8B5CF6]' />
          Rep Almanac / Training
        </p>

        <h1 className='text-3xl font-bold tracking-tight text-white sm:text-4xl'>
          Exercise Library
        </h1>

        <p className='mt-2 text-sm text-[#9292A1]'>
          Explore exercises by muscle group and build better workouts.
        </p>
      </header>

      {loading ? (
        <div className='flex min-h-64 flex-col items-center justify-center gap-4'>
          <div className='flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-[#191921]'>
            <LoaderCircle
              size={30}
              className='animate-spin text-[#A78BFA]'
            />
          </div>
          <p className='text-sm text-[#9292A1]'>Loading exercise library...</p>
        </div>
      ) : error ? (
        <div className='rounded-2xl border border-red-500/30 bg-red-500/10 p-6'>
          <AlertCircle className='mb-3 text-red-400' />

          <h2 className='font-semibold text-red-300'>
            Unable to load exercises
          </h2>

          <p className='mt-2 text-sm text-[#9292A1]'>{error}</p>

          <button
            onClick={() => window.location.reload()}
            className='mt-4 rounded-xl border border-white/10 bg-[#191921] px-4 py-2 text-sm font-semibold text-[#9292A1] transition hover:border-white/20 hover:bg-white/10 hover:text-white'
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className='mb-10 grid grid-cols-2 gap-4 lg:grid-cols-3'>
            <div className='group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#191921] to-[#141416] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-white/20 sm:p-6'>
              <div
                aria-hidden='true'
                className='pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full bg-[#8B5CF6]/[0.06] blur-xl transition duration-300 group-hover:bg-[#8B5CF6]/[0.12]'
              />

              <div className='relative mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
                <Dumbbell
                  size={20}
                  className='text-[#A78BFA]'
                />
              </div>

              <p className='relative text-2xl font-extrabold tracking-tight text-white tabular-nums sm:text-3xl'>
                {totalExercises}
              </p>

              <p className='relative mt-2 text-sm font-medium text-[#9292A1]'>
                Total exercises
              </p>
            </div>

            <div className='group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#191921] to-[#141416] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-white/20 sm:p-6'>
              <div
                aria-hidden='true'
                className='pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full bg-[#3B82F6]/[0.06] blur-xl transition duration-300 group-hover:bg-[#3B82F6]/[0.12]'
              />

              <div className='relative mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
                <Layers
                  size={20}
                  className='text-[#60A5FA]'
                />
              </div>

              <p className='relative text-2xl font-extrabold tracking-tight text-white tabular-nums sm:text-3xl'>
                {categories.length}
              </p>

              <p className='relative mt-2 text-sm font-medium text-[#9292A1]'>
                Muscle groups
              </p>
            </div>

            <div className='group relative hidden overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#191921] to-[#141416] p-5 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:-translate-y-0.5 hover:border-white/20 lg:block sm:p-6'>
              <div
                aria-hidden='true'
                className='pointer-events-none absolute -top-10 -right-10 h-24 w-24 rounded-full bg-[#8B5CF6]/[0.06] blur-xl transition duration-300 group-hover:bg-[#8B5CF6]/[0.12]'
              />

              <div className='relative mb-5 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
                <Dumbbell
                  size={20}
                  className='text-[#A78BFA]'
                />
              </div>

              <p className='relative text-2xl font-extrabold tracking-tight text-white tabular-nums sm:text-3xl'>
                {equipmentCount}
              </p>

              <p className='relative mt-2 text-sm font-medium text-[#9292A1]'>
                Equipment types
              </p>
            </div>
          </section>

          <section className='mb-6'>
            <div className='relative'>
              <Search
                size={20}
                className='absolute top-1/2 left-4 -translate-y-1/2 text-[#9292A1]'
              />

              <input
                type='search'
                aria-label='Search muscle groups'
                placeholder='Search muscle groups...'
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className='w-full rounded-xl border border-white/10 bg-[#191921] py-3.5 pr-12 pl-12 text-sm text-white outline-none transition placeholder:text-[#6F6F7D] focus:border-[#8B5CF6]/60 focus:ring-2 focus:ring-[#8B5CF6]/15'
              />

              {search && (
                <button
                  type='button'
                  aria-label='Clear search'
                  onClick={() => setSearch("")}
                  className='absolute top-1/2 right-4 -translate-y-1/2 rounded-md p-1 text-[#9292A1] transition hover:bg-white/10 hover:text-white'
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </section>

          <div className='mb-5 flex items-center justify-between'>
            <div>
              <h2 className='text-lg font-bold tracking-tight text-white'>
                Browse by category
              </h2>

              <p className='mt-1 text-xs text-[#9292A1]'>
                Select a category to explore muscle groups.
              </p>
            </div>

            <span className='rounded-full border border-white/10 bg-[#191921] px-3 py-1 text-xs font-medium text-[#9292A1] tabular-nums'>
              {filteredCategories.length} groups
            </span>
          </div>

          {groupedCategories.length === 0 ? (
            <div className='rounded-2xl border border-dashed border-white/15 bg-[#141416] px-6 py-12 text-center'>
              <div className='mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-[#191921]'>
                <Search
                  size={28}
                  className='text-[#9292A1]'
                />
              </div>

              <h2 className='font-semibold text-white'>
                No muscle groups found
              </h2>

              <p className='mt-2 text-sm text-[#9292A1]'>Try another search.</p>

              <button
                onClick={() => setSearch("")}
                className='mt-5 rounded-xl border border-white/10 bg-[#191921] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-white/20 hover:bg-white/10'
              >
                Clear search
              </button>
            </div>
          ) : (
            <section className='space-y-3'>
              {groupedCategories.map((section) => {
                const isExpanded = search.trim()
                  ? true
                  : expandedCategories.includes(section.name);

                const sectionCount = section.groups.reduce(
                  (total, group) => total + group.count,
                  0,
                );

                return (
                  <div
                    key={section.name}
                    className='group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#191921] to-[#141416] shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 hover:border-white/20'
                  >
                    <button
                      type='button'
                      onClick={() => toggleCategory(section.name)}
                      aria-expanded={isExpanded}
                      className='flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-white/[0.03] sm:p-6'
                    >
                      <div className='flex min-w-0 items-center gap-4'>
                        <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
                          <Dumbbell
                            size={20}
                            className='text-[#A78BFA]'
                          />
                        </div>

                        <div className='min-w-0'>
                          <h3 className='text-base font-bold tracking-tight text-white sm:text-lg'>
                            {section.label}
                          </h3>

                          <p className='mt-1 text-xs text-[#9292A1]'>
                            {section.groups.length} muscle groups ·{" "}
                            {sectionCount} exercises
                          </p>
                        </div>
                      </div>

                      <ChevronDown
                        size={20}
                        className={`shrink-0 text-[#9292A1] transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className='border-t border-white/10 px-4 py-3 sm:px-6'>
                        <div className='space-y-1'>
                          {section.groups.map((group) => (
                            <Link
                              key={group.name}
                              href={`/exercises/${encodeURIComponent(group.name)}`}
                              className='group/item flex items-center justify-between gap-3 rounded-xl px-3 py-3 transition hover:bg-white/[0.05]'
                            >
                              <div className='min-w-0'>
                                <p className='text-sm font-semibold text-white transition-colors group-hover/item:text-[#C4B5FD]'>
                                  {formatLabel(group.name)}
                                </p>

                                <p className='mt-1 text-xs text-[#9292A1] tabular-nums'>
                                  {group.count}{" "}
                                  {group.count === 1 ? "exercise" : "exercises"}
                                </p>
                              </div>

                              <ArrowRight
                                size={17}
                                className='shrink-0 text-[#6F6F7D] transition-transform duration-200 group-hover/item:translate-x-1 group-hover/item:text-[#A78BFA]'
                              />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}
    </main>
  );
}
