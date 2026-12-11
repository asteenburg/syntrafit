"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

import {
  Dumbbell,
  Search,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  X,
} from "lucide-react";

interface Exercise {
  id: string;
  name: string;
  description: string | null;
  instructions: string | null;
  muscle_group: string;
  secondary_muscles: string[] | null;
  equipment: string;
  category: string;
  difficulty: string;
  tracking_type: string;
  image_url: string | null;
  video_url: string | null;
  is_active: boolean;
}

const PAGE_SIZE = 24;

function formatLabel(value: string) {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function difficultyStyle(difficulty: string) {
  switch (difficulty.toLowerCase()) {
    case "beginner":
      return "bg-green-500/10 text-green-400";
    case "intermediate":
      return "bg-amber-500/10 text-amber-400";
    case "advanced":
      return "bg-red-500/10 text-red-400";
    default:
      return "bg-white/5 text-zinc-400";
  }
}

export default function MuscleExercisePage() {
  const params = useParams<{ muscle: string }>();
  const router = useRouter();

  const muscle = decodeURIComponent(params.muscle).toLowerCase();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [equipment, setEquipment] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const muscleName = formatLabel(muscle);

  const loadExercises = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      let query = supabase
        .from("exercises")
        .select("*", { count: "exact" })
        .eq("is_active", true)
        .eq("muscle_group", muscle);

      if (equipment !== "all") {
        query = query.eq("equipment", equipment);
      }

      if (difficulty !== "all") {
        query = query.eq("difficulty", difficulty);
      }

      const trimmedSearch = search.trim();

      if (trimmedSearch) {
        query = query.ilike("name", `%${trimmedSearch}%`);
      }

      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      const { data, count, error } = await query
        .order("name", { ascending: true })
        .range(from, to);

      if (error) throw error;

      setExercises(data ?? []);
      setTotalCount(count ?? 0);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load exercises.",
      );
    } finally {
      setLoading(false);
    }
  }, [muscle, equipment, difficulty, search, page]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const equipmentTypes = useMemo(
    () =>
      [...new Set(exercises.map((exercise) => exercise.equipment))]
        .filter(Boolean)
        .sort(),
    [exercises],
  );

  function resetFilters() {
    setSearch("");
    setEquipment("all");
    setDifficulty("all");
    setPage(1);
    setExpandedId(null);
  }

  function changePage(nextPage: number) {
    setPage(Math.min(Math.max(nextPage, 1), totalPages));
    setExpandedId(null);
  }

  return (
    <main className='mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10'>
      <header className='mb-8'>
        <Link
          href='/exercises'
          className='mb-6 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-[#A4FF00]'
        >
          <ArrowLeft size={16} />
          Exercise Library
        </Link>

        <p className='mb-2 text-xs font-semibold uppercase tracking-widest text-[#A4FF00]'>
          SyntraFit / Training / {muscleName}
        </p>

        <h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
          {muscleName} Exercises
        </h1>

        <p className='mt-2 text-sm text-zinc-400'>
          Explore exercises primarily targeting your {muscleName.toLowerCase()}.
        </p>
      </header>

      {loading && exercises.length === 0 ? (
        <div className='flex min-h-64 flex-col items-center justify-center gap-4'>
          <LoaderCircle
            size={32}
            className='animate-spin text-[#A4FF00]'
          />
          <p className='text-sm text-zinc-400'>Loading exercises...</p>
        </div>
      ) : error ? (
        <div className='rounded-2xl border border-red-500/20 bg-red-500/5 p-6'>
          <AlertCircle className='mb-3 text-red-400' />
          <h2 className='font-semibold text-red-400'>
            Unable to load exercises
          </h2>
          <p className='mt-2 text-sm text-zinc-400'>{error}</p>
          <button
            onClick={loadExercises}
            className='mt-4 rounded-lg bg-white/10 px-4 py-2 text-sm'
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className='mb-6 rounded-2xl border border-white/5 bg-[#151515] p-4 sm:p-5'>
            <div className='mb-4 flex items-center justify-between'>
              <div>
                <p className='text-2xl font-bold'>{totalCount}</p>
                <p className='text-xs text-zinc-400'>Matching exercises</p>
              </div>

              <Dumbbell
                size={26}
                className='text-[#A4FF00]'
              />
            </div>

            <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
              <div className='relative sm:col-span-1'>
                <Search
                  size={18}
                  className='absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500'
                />
                <input
                  type='search'
                  aria-label='Search exercises'
                  placeholder='Search exercises...'
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  className='w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-10 pr-10 text-sm outline-none focus:border-[#A4FF00]/50'
                />
                {search && (
                  <button
                    type='button'
                    aria-label='Clear search'
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    className='absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400'
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <select
                aria-label='Filter by equipment'
                value={equipment}
                onChange={(event) => {
                  setEquipment(event.target.value);
                  setPage(1);
                }}
                className='min-w-0 rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-zinc-300 outline-none focus:border-[#A4FF00]/50'
              >
                <option value='all'>All equipment</option>
                {equipmentTypes.map((type) => (
                  <option
                    key={type}
                    value={type}
                  >
                    {formatLabel(type)}
                  </option>
                ))}
              </select>

              <select
                aria-label='Filter by difficulty'
                value={difficulty}
                onChange={(event) => {
                  setDifficulty(event.target.value);
                  setPage(1);
                }}
                className='min-w-0 rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm text-zinc-300 outline-none focus:border-[#A4FF00]/50'
              >
                <option value='all'>All difficulties</option>
                <option value='beginner'>Beginner</option>
                <option value='intermediate'>Intermediate</option>
                <option value='advanced'>Advanced</option>
              </select>
            </div>
          </section>

          <div className='mb-4 flex items-center justify-between gap-3'>
            <p className='text-sm text-zinc-400'>
              Showing{" "}
              <span className='font-semibold text-white'>
                {totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}
                {"–"}
                {Math.min(page * PAGE_SIZE, totalCount)}
              </span>{" "}
              of {totalCount}
            </p>

            {(search || equipment !== "all" || difficulty !== "all") && (
              <button
                type='button'
                onClick={resetFilters}
                className='text-xs font-medium text-[#A4FF00]'
              >
                Clear filters
              </button>
            )}
          </div>

          {loading ? (
            <div className='flex min-h-48 items-center justify-center'>
              <LoaderCircle
                size={28}
                className='animate-spin text-[#A4FF00]'
              />
            </div>
          ) : exercises.length === 0 ? (
            <div className='rounded-2xl border border-white/5 bg-[#151515] px-6 py-12 text-center'>
              <Search
                size={32}
                className='mx-auto mb-4 text-zinc-600'
              />
              <h2 className='font-semibold'>No exercises found</h2>
              <p className='mt-2 text-sm text-zinc-500'>
                Try adjusting your search or filters.
              </p>
              <button
                onClick={resetFilters}
                className='mt-5 rounded-lg bg-[#A4FF00] px-4 py-2 text-sm font-semibold text-black'
              >
                Reset filters
              </button>
            </div>
          ) : (
            <section className='grid grid-cols-1 items-start gap-3 xl:grid-cols-2'>
              {exercises.map((exercise) => {
                const expanded = expandedId === exercise.id;

                return (
                  <article
                    key={exercise.id}
                    className={`overflow-hidden rounded-2xl border bg-[#151515] transition ${
                      expanded
                        ? "border-[#A4FF00]/30"
                        : "border-white/5 hover:border-white/15"
                    }`}
                  >
                    <button
                      type='button'
                      aria-expanded={expanded}
                      onClick={() =>
                        setExpandedId(expanded ? null : exercise.id)
                      }
                      className='flex w-full items-center gap-3 p-4 text-left'
                    >
                      <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#A4FF00]/10'>
                        <Dumbbell
                          size={23}
                          className='text-[#A4FF00]'
                        />
                      </div>

                      <div className='min-w-0 flex-1'>
                        <h2 className='text-sm font-semibold text-white sm:text-base'>
                          {exercise.name}
                        </h2>

                        <p className='mt-1 text-xs text-zinc-400'>
                          {formatLabel(exercise.muscle_group)}
                          {" · "}
                          {formatLabel(exercise.equipment)}
                        </p>

                        <span
                          className={`mt-2 inline-block rounded-full px-2 py-1 text-[10px] font-medium ${difficultyStyle(
                            exercise.difficulty,
                          )}`}
                        >
                          {formatLabel(exercise.difficulty)}
                        </span>
                      </div>

                      {expanded ? (
                        <ChevronUp
                          size={18}
                          className='shrink-0 text-[#A4FF00]'
                        />
                      ) : (
                        <ChevronDown
                          size={18}
                          className='shrink-0 text-zinc-500'
                        />
                      )}
                    </button>

                    {expanded && (
                      <div className='space-y-5 border-t border-white/5 px-4 py-5'>
                        <div className='grid grid-cols-2 gap-3'>
                          <div className='rounded-xl bg-black/20 p-3'>
                            <p className='text-xs text-zinc-500'>Category</p>
                            <p className='mt-1 text-sm font-medium'>
                              {formatLabel(exercise.category)}
                            </p>
                          </div>

                          <div className='rounded-xl bg-black/20 p-3'>
                            <p className='text-xs text-zinc-500'>Tracking</p>
                            <p className='mt-1 text-sm font-medium'>
                              {formatLabel(exercise.tracking_type)}
                            </p>
                          </div>
                        </div>

                        {Boolean(exercise.secondary_muscles?.length) && (
                          <div>
                            <h3 className='mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500'>
                              Secondary muscles
                            </h3>
                            <div className='flex flex-wrap gap-2'>
                              {exercise.secondary_muscles?.map((group) => (
                                <span
                                  key={group}
                                  className='rounded-full bg-white/5 px-3 py-1.5 text-xs text-zinc-300'
                                >
                                  {formatLabel(group)}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {exercise.description && (
                          <div>
                            <h3 className='mb-2 text-sm font-semibold'>
                              About this exercise
                            </h3>
                            <p className='text-sm leading-relaxed text-zinc-400'>
                              {exercise.description}
                            </p>
                          </div>
                        )}

                        <div>
                          <h3 className='mb-2 text-sm font-semibold'>
                            Instructions
                          </h3>
                          <p className='whitespace-pre-line text-sm leading-relaxed text-zinc-400'>
                            {exercise.instructions ||
                              "Detailed instructions coming soon."}
                          </p>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
          )}

          {totalPages > 1 && (
            <nav
              aria-label='Exercise pagination'
              className='mt-8 flex items-center justify-center gap-4'
            >
              <button
                type='button'
                disabled={page === 1}
                onClick={() => changePage(page - 1)}
                className='inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-zinc-300 transition hover:border-[#A4FF00]/40 disabled:cursor-not-allowed disabled:opacity-30'
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <span className='text-sm text-zinc-400'>
                Page {page} of {totalPages}
              </span>

              <button
                type='button'
                disabled={page === totalPages}
                onClick={() => changePage(page + 1)}
                className='inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-zinc-300 transition hover:border-[#A4FF00]/40 disabled:cursor-not-allowed disabled:opacity-30'
              >
                Next
                <ChevronRight size={16} />
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  );
}
