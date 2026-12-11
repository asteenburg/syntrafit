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
      return "border border-emerald-400/30 bg-emerald-500/15 text-emerald-300";
    case "intermediate":
      return "border border-amber-400/30 bg-amber-500/15 text-amber-300";
    case "advanced":
      return "border border-red-400/30 bg-red-500/15 text-red-300";
    default:
      return "border border-white/10 bg-white/[0.05] text-zinc-400";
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
    <main className='relative mx-auto max-w-7xl px-4 py-8 text-white selection:bg-[#A4FF00] selection:text-black sm:px-6 lg:px-10'>
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 -z-10 h-[360px] bg-[radial-gradient(ellipse_at_top,rgba(164,255,0,0.13),transparent_68%)]'
      />

      <header className='mb-8'>
        <Link
          href='/exercises'
          className='group mb-6 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#141612] px-3.5 py-2 text-sm font-medium text-zinc-300 transition duration-150 hover:border-[#A4FF00]/40 hover:text-[#A4FF00]'
        >
          <ArrowLeft
            size={16}
            className='transition-transform duration-150 group-hover:-translate-x-0.5'
          />
          Exercise Library
        </Link>

        <p className='mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-[#A4FF00] uppercase'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#A4FF00] shadow-[0_0_8px_#A4FF00]' />
          SyntraFit / Training / {muscleName}
        </p>

        <h1 className='bg-gradient-to-r from-white via-white to-zinc-300 bg-clip-text text-3xl font-extrabold tracking-tight text-transparent sm:text-4xl'>
          {muscleName} Exercises
        </h1>

        <p className='mt-2 text-sm text-zinc-400'>
          Explore exercises primarily targeting your {muscleName.toLowerCase()}.
        </p>
      </header>

      {loading && exercises.length === 0 ? (
        <div className='flex min-h-64 flex-col items-center justify-center gap-4'>
          <div className='flex h-14 w-14 items-center justify-center rounded-2xl border border-[#A4FF00]/25 bg-[#A4FF00]/10 shadow-[0_0_28px_rgba(164,255,0,0.18)]'>
            <LoaderCircle
              size={30}
              className='animate-spin text-[#A4FF00]'
            />
          </div>
          <p className='text-sm text-zinc-400'>Loading exercises...</p>
        </div>
      ) : error ? (
        <div className='rounded-2xl border border-red-500/30 bg-gradient-to-r from-red-950/50 to-red-950/20 p-6 shadow-[0_12px_28px_-14px_rgba(239,68,68,0.45)]'>
          <AlertCircle className='mb-3 text-red-400' />
          <h2 className='font-semibold text-red-300'>
            Unable to load exercises
          </h2>
          <p className='mt-2 text-sm text-zinc-400'>{error}</p>
          <button
            onClick={loadExercises}
            className='mt-4 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:border-[#A4FF00]/40 hover:bg-white/15'
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className='relative mb-6 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#161814] to-[#0E0F0D] p-4 shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] sm:p-5'>
            <div className='mb-4 flex items-center justify-between'>
              <div>
                <p className='text-2xl font-extrabold text-white tabular-nums'>
                  {totalCount}
                </p>
                <p className='text-xs font-medium text-zinc-400'>
                  Matching exercises
                </p>
              </div>

              <div className='flex h-11 w-11 items-center justify-center rounded-xl border border-[#A4FF00]/25 bg-[#A4FF00]/10 shadow-[0_0_20px_-6px_rgba(164,255,0,0.35)]'>
                <Dumbbell
                  size={22}
                  className='text-[#A4FF00]'
                />
              </div>
            </div>

            <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
              <div className='relative sm:col-span-1'>
                <Search
                  size={18}
                  className='absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400'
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
                  className='w-full rounded-xl border border-white/10 bg-[#1B1D19] py-3 pr-10 pl-10 text-sm text-white placeholder-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
                />
                {search && (
                  <button
                    type='button'
                    aria-label='Clear search'
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    className='absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-0.5 text-zinc-400 transition hover:bg-white/10 hover:text-white'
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
                className='min-w-0 rounded-xl border border-white/10 bg-[#1B1D19] px-3 py-3 text-sm text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
              >
                <option
                  value='all'
                  className='bg-[#141612] text-white'
                >
                  All equipment
                </option>
                {equipmentTypes.map((type) => (
                  <option
                    key={type}
                    value={type}
                    className='bg-[#141612] text-white'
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
                className='min-w-0 rounded-xl border border-white/10 bg-[#1B1D19] px-3 py-3 text-sm text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] outline-none transition focus:border-[#A4FF00]/70 focus:ring-2 focus:ring-[#A4FF00]/15'
              >
                <option
                  value='all'
                  className='bg-[#141612] text-white'
                >
                  All difficulties
                </option>
                <option
                  value='beginner'
                  className='bg-[#141612] text-white'
                >
                  Beginner
                </option>
                <option
                  value='intermediate'
                  className='bg-[#141612] text-white'
                >
                  Intermediate
                </option>
                <option
                  value='advanced'
                  className='bg-[#141612] text-white'
                >
                  Advanced
                </option>
              </select>
            </div>
          </section>

          <div className='mb-4 flex items-center justify-between gap-3'>
            <p className='text-sm text-zinc-400 tabular-nums'>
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
                className='rounded-lg border border-[#A4FF00]/25 bg-[#A4FF00]/10 px-3 py-1 text-xs font-semibold text-[#A4FF00] transition hover:border-[#A4FF00]/50 hover:bg-[#A4FF00]/15'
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
            <div className='rounded-2xl border border-dashed border-white/15 bg-gradient-to-b from-[#151813] to-[#0C0D0B] px-6 py-12 text-center'>
              <div className='mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]'>
                <Search
                  size={28}
                  className='text-zinc-500'
                />
              </div>
              <h2 className='font-semibold text-white'>No exercises found</h2>
              <p className='mt-2 text-sm text-zinc-400'>
                Try adjusting your search or filters.
              </p>
              <button
                onClick={resetFilters}
                className='mt-5 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-4 py-2.5 text-sm font-bold text-black shadow-[0_10px_24px_-8px_rgba(164,255,0,0.45)] transition hover:-translate-y-0.5'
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
                    className={`group overflow-hidden rounded-2xl border bg-gradient-to-b from-[#161814] to-[#0E0F0D] shadow-[0_12px_28px_-14px_rgba(0,0,0,0.9)] transition duration-200 ${
                      expanded
                        ? "border-[#A4FF00]/45 shadow-[0_14px_32px_-12px_rgba(164,255,0,0.2)]"
                        : "border-white/10 hover:-translate-y-0.5 hover:border-[#A4FF00]/30"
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
                      <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#A4FF00]/25 bg-[#A4FF00]/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition duration-200 group-hover:border-[#A4FF00]/45 group-hover:bg-[#A4FF00]/15'>
                        <Dumbbell
                          size={22}
                          className='text-[#A4FF00]'
                        />
                      </div>

                      <div className='min-w-0 flex-1'>
                        <h2 className='text-sm font-bold text-white transition-colors group-hover:text-[#A4FF00] sm:text-base'>
                          {exercise.name}
                        </h2>

                        <p className='mt-1 text-xs text-zinc-400'>
                          {formatLabel(exercise.muscle_group)}
                          {" · "}
                          {formatLabel(exercise.equipment)}
                        </p>

                        <span
                          className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${difficultyStyle(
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
                          className='shrink-0 text-zinc-400 transition group-hover:text-[#A4FF00]'
                        />
                      )}
                    </button>

                    {expanded && (
                      <div className='space-y-5 border-t border-white/10 bg-[#10120E]/70 px-4 py-5'>
                        <div className='grid grid-cols-2 gap-3'>
                          <div className='rounded-xl border border-white/[0.07] bg-[#1A1C18] p-3'>
                            <p className='text-xs text-zinc-400'>Category</p>
                            <p className='mt-1 text-sm font-semibold text-white'>
                              {formatLabel(exercise.category)}
                            </p>
                          </div>

                          <div className='rounded-xl border border-white/[0.07] bg-[#1A1C18] p-3'>
                            <p className='text-xs text-zinc-400'>Tracking</p>
                            <p className='mt-1 text-sm font-semibold text-[#A4FF00]'>
                              {formatLabel(exercise.tracking_type)}
                            </p>
                          </div>
                        </div>

                        {Boolean(exercise.secondary_muscles?.length) && (
                          <div>
                            <h3 className='mb-2 text-xs font-bold tracking-wider text-zinc-400 uppercase'>
                              Secondary muscles
                            </h3>
                            <div className='flex flex-wrap gap-2'>
                              {exercise.secondary_muscles?.map((group) => (
                                <span
                                  key={group}
                                  className='rounded-full border border-white/10 bg-[#1A1C18] px-3 py-1.5 text-xs font-medium text-zinc-200'
                                >
                                  {formatLabel(group)}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {exercise.description && (
                          <div>
                            <h3 className='mb-2 text-sm font-semibold text-white'>
                              About this exercise
                            </h3>
                            <p className='text-sm leading-relaxed text-zinc-300'>
                              {exercise.description}
                            </p>
                          </div>
                        )}

                        <div>
                          <h3 className='mb-2 text-sm font-semibold text-white'>
                            Instructions
                          </h3>
                          <p className='text-sm leading-relaxed whitespace-pre-line text-zinc-300'>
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
                className='inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#141612] px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-[#A4FF00]/40 hover:text-[#A4FF00] disabled:cursor-not-allowed disabled:opacity-30'
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <span className='text-sm font-medium text-zinc-400 tabular-nums'>
                Page {page} of {totalPages}
              </span>

              <button
                type='button'
                disabled={page === totalPages}
                onClick={() => changePage(page + 1)}
                className='inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#141612] px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:border-[#A4FF00]/40 hover:text-[#A4FF00] disabled:cursor-not-allowed disabled:opacity-30'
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
