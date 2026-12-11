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

  return (
    <main className='mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10'>
      <header className='mb-8'>
        <p className='mb-2 text-xs font-semibold uppercase tracking-widest text-[#A4FF00]'>
          SyntraFit / Training
        </p>

        <h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
          Exercise Library
        </h1>

        <p className='mt-2 text-sm text-zinc-400'>
          Explore exercises by muscle group and build better workouts.
        </p>
      </header>

      {loading ? (
        <div className='flex min-h-64 flex-col items-center justify-center gap-4'>
          <LoaderCircle
            size={32}
            className='animate-spin text-[#A4FF00]'
          />
          <p className='text-sm text-zinc-400'>Loading exercise library...</p>
        </div>
      ) : error ? (
        <div className='rounded-2xl border border-red-500/20 bg-red-500/5 p-6'>
          <AlertCircle className='mb-3 text-red-400' />

          <h2 className='font-semibold text-red-400'>
            Unable to load exercises
          </h2>

          <p className='mt-2 text-sm text-zinc-400'>{error}</p>

          <button
            onClick={() => window.location.reload()}
            className='mt-4 rounded-lg bg-white/10 px-4 py-2 text-sm'
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className='mb-8 grid grid-cols-2 gap-3 lg:grid-cols-3'>
            <div className='rounded-2xl border border-white/5 bg-[#151515] p-4 sm:p-5'>
              <Dumbbell
                size={22}
                className='mb-4 text-[#A4FF00]'
              />

              <p className='text-3xl font-bold'>{totalExercises}</p>

              <p className='mt-1 text-xs text-zinc-400 sm:text-sm'>
                Total exercises
              </p>
            </div>

            <div className='rounded-2xl border border-white/5 bg-[#151515] p-4 sm:p-5'>
              <Layers
                size={22}
                className='mb-4 text-[#A4FF00]'
              />

              <p className='text-3xl font-bold'>{categories.length}</p>

              <p className='mt-1 text-xs text-zinc-400 sm:text-sm'>
                Muscle groups
              </p>
            </div>

            <div className='hidden rounded-2xl border border-white/5 bg-[#151515] p-5 lg:block'>
              <Dumbbell
                size={22}
                className='mb-4 text-[#A4FF00]'
              />

              <p className='text-3xl font-bold'>{equipmentCount}</p>

              <p className='mt-1 text-sm text-zinc-400'>Equipment types</p>
            </div>
          </section>

          <section className='mb-6'>
            <div className='relative'>
              <Search
                size={20}
                className='absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500'
              />

              <input
                type='search'
                aria-label='Search muscle groups'
                placeholder='Search muscle groups...'
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className='w-full rounded-xl border border-white/10 bg-[#151515] py-3.5 pl-12 pr-12 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-[#A4FF00]/50'
              />

              {search && (
                <button
                  type='button'
                  aria-label='Clear search'
                  onClick={() => setSearch("")}
                  className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400'
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </section>

          <div className='mb-4 flex items-center justify-between'>
            <div>
              <h2 className='text-lg font-semibold'>Browse by muscle group</h2>

              <p className='mt-1 text-xs text-zinc-500'>
                Select a muscle group to explore its exercises.
              </p>
            </div>

            <p className='text-xs text-zinc-500'>
              {filteredCategories.length} groups
            </p>
          </div>

          {filteredCategories.length === 0 ? (
            <div className='rounded-2xl border border-white/5 bg-[#151515] px-6 py-12 text-center'>
              <Search
                size={32}
                className='mx-auto mb-4 text-zinc-600'
              />

              <h2 className='font-semibold'>No muscle groups found</h2>

              <p className='mt-2 text-sm text-zinc-500'>Try another search.</p>

              <button
                onClick={() => setSearch("")}
                className='mt-5 rounded-lg bg-[#A4FF00] px-4 py-2 text-sm font-semibold text-black'
              >
                Clear search
              </button>
            </div>
          ) : (
            <section className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
              {filteredCategories.map((category) => (
                <Link
                  key={category.name}
                  href={`/exercises/${encodeURIComponent(category.name)}`}
                  className='group flex items-center gap-4 rounded-2xl border border-white/5 bg-[#151515] p-4 transition hover:border-[#A4FF00]/30 hover:bg-[#1b1b1b]'
                >
                  <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#A4FF00]/10 transition group-hover:bg-[#A4FF00]/15'>
                    <Dumbbell
                      size={23}
                      className='text-[#A4FF00]'
                    />
                  </div>

                  <div className='min-w-0 flex-1'>
                    <h3 className='truncate text-sm font-semibold text-white'>
                      {formatLabel(category.name)}
                    </h3>

                    <p className='mt-1 text-xs text-zinc-500'>
                      {category.count}{" "}
                      {category.count === 1 ? "exercise" : "exercises"}
                    </p>
                  </div>

                  <ArrowRight
                    size={18}
                    className='shrink-0 text-zinc-600 transition group-hover:translate-x-1 group-hover:text-[#A4FF00]'
                  />
                </Link>
              ))}
            </section>
          )}
        </>
      )}
    </main>
  );
}
