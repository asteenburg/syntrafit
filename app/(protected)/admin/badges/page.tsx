"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Loader2,
  UserRound,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ShieldCheck,
  Users,
  Award,
} from "lucide-react";

type Badge = {
  id: string;
  user_id: string;
  badge_type: "founder" | "team";
  created_at: string;
};

type AdminUser = {
  id: string;
  email: string | null;
  full_name: string | null;
  badges: Badge[];
};

const cardClass = "rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6";

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#1c1c1c] px-4 py-3 text-sm text-white outline-none transition focus:border-[#8B5CF6]";

const labelClass = "mb-2 block text-sm font-medium text-zinc-400";

function VerifiedShield({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      aria-hidden='true'
    >
      <path
        d='M12 2L3.5 5.2V11C3.5 16.4 7.1 21.1 12 22.5C16.9 21.1 20.5 16.4 20.5 11V5.2L12 2Z'
        fill='#1877F2'
      />
      <path
        d='M8.5 12.1L10.8 14.3L15.8 9.4'
        stroke='#FFFFFF'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

export default function AdminBadgesPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingUser, setUpdatingUser] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadUsers = useCallback(async (searchTerm = "") => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (searchTerm.trim()) {
        params.set("search", searchTerm.trim());
      }

      const response = await fetch(`/api/admin/badges?${params.toString()}`);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load users.");
      }

      setUsers(result.users || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function updateBadge(userId: string, action: "award" | "revoke") {
    setUpdatingUser(userId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/admin/badges", {
        method: action === "award" ? "POST" : "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_id: userId,
          badge_type: "team",
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update badge.");
      }

      setSuccess(result.message);
      await loadUsers(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update badge.");
    } finally {
      setUpdatingUser(null);
    }
  }

  function hasBadge(user: AdminUser, type: Badge["badge_type"]) {
    return user.badges.some((badge) => badge.badge_type === type);
  }

  return (
    <main className='mx-auto max-w-6xl px-4 py-8 text-white sm:px-8 lg:py-10'>
      {/* PAGE HEADER */}

      <div className='mb-8'>
        <p className='mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#8E8E93]'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#8B5CF6]' />
          Administration
        </p>

        <h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
          Badge Management
        </h1>

        <p className='mt-2 text-sm text-zinc-400'>
          Manage official Rep Almanac badges and team recognition.
        </p>
      </div>

      {/* STATUS MESSAGES */}

      {error && (
        <div className='mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400'>
          <XCircle
            size={20}
            className='shrink-0'
          />
          {error}
        </div>
      )}

      {success && (
        <div className='mb-6 flex items-center gap-3 rounded-xl border border-[#8B5CF6]/20 bg-[#8B5CF6]/10 p-4 text-sm text-[#8B5CF6]'>
          <CheckCircle2
            size={20}
            className='shrink-0'
          />
          {success}
        </div>
      )}

      <div className='grid gap-6 lg:grid-cols-2'>
        {/* SEARCH USERS */}

        <section className={cardClass}>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/5'>
              <Search
                className='text-[#8B5CF6]'
                size={23}
              />
            </div>

            <div>
              <h2 className='font-semibold'>Find Users</h2>
              <p className='text-xs text-zinc-500'>
                Search by name or email address
              </p>
            </div>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              loadUsers(search);
            }}
          >
            <label
              htmlFor='user-search'
              className={labelClass}
            >
              Search Users
            </label>

            <input
              id='user-search'
              type='text'
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder='Enter a name or email...'
              className={inputClass}
            />

            <button
              type='submit'
              disabled={loading}
              className='mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-[#8B5CF6]/30 bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-4 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50'
            >
              <Search size={17} />
              Search Users
            </button>
          </form>
        </section>

        {/* BADGE INFORMATION */}

        <section className={cardClass}>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/5'>
              <Award
                className='text-[#8B5CF6]'
                size={23}
              />
            </div>

            <div>
              <h2 className='font-semibold'>Official Badges</h2>
              <p className='text-xs text-zinc-500'>Rep Almanac recognition</p>
            </div>
          </div>

          <div className='space-y-5'>
            <div className='flex items-center gap-3'>
              <VerifiedShield size={27} />
              <div>
                <p className='text-sm font-semibold'>Founder</p>
                <p className='text-xs text-zinc-500'>
                  Permanent recognition for the creator.
                </p>
              </div>
            </div>

            <div className='flex items-center gap-3'>
              <VerifiedShield size={27} />
              <div>
                <p className='text-sm font-semibold'>Team</p>
                <p className='text-xs text-zinc-500'>
                  Manually awarded to approved team members.
                </p>
              </div>
            </div>

            <div className='flex items-center gap-3'>
              <VerifiedShield size={27} />
              <div>
                <p className='text-sm font-semibold'>Verified</p>
                <p className='text-xs text-zinc-500'>
                  Identity verification and subscription recognition.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* USER RESULTS */}

      <div className='mt-8'>
        <div className='mb-6 flex items-center justify-between'>
          <div>
            <h2 className='font-semibold'>Rep Almanac Users</h2>
            <p className='mt-1 text-xs text-zinc-500'>
              Manage manually assigned badges.
            </p>
          </div>

          <button
            type='button'
            onClick={() => loadUsers(search)}
            disabled={loading}
            className='flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-zinc-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50'
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className={cardClass}>
            <div className='flex min-h-40 items-center justify-center'>
              <Loader2
                className='animate-spin text-[#8B5CF6]'
                size={30}
              />
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className={cardClass}>
            <div className='flex min-h-40 flex-col items-center justify-center text-center'>
              <UserRound
                size={32}
                className='mb-3 text-zinc-500'
              />
              <p className='font-semibold'>No users found</p>
              <p className='mt-1 text-sm text-zinc-500'>
                Try another name or email address.
              </p>
            </div>
          </div>
        ) : (
          <div className='space-y-3'>
            {users.map((user) => {
              const isFounder = hasBadge(user, "founder");
              const isTeam = hasBadge(user, "team");
              const isUpdating = updatingUser === user.id;

              return (
                <section
                  key={user.id}
                  className={cardClass}
                >
                  <div className='flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between'>
                    <div className='flex min-w-0 items-center gap-3'>
                      <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/5'>
                        <UserRound
                          size={23}
                          className='text-[#3B82F6]'
                        />
                      </div>

                      <div className='min-w-0'>
                        <Link
                          href={`/members/${user.id}`}
                          className='truncate font-semibold text-white transition hover:text-[#8B5CF6]'
                        >
                          {user.full_name || "Rep Almanac User"}
                        </Link>
                        <p className='mt-1 truncate text-xs text-zinc-500'>
                          {user.email || "No email available"}
                        </p>
                      </div>
                    </div>

                    <div className='flex flex-wrap items-center gap-2'>
                      {isFounder && (
                        <span className='inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-white'>
                          <VerifiedShield />
                          Founder
                        </span>
                      )}

                      {isTeam && (
                        <span className='inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-white'>
                          <VerifiedShield />
                          Team
                        </span>
                      )}

                      {!isFounder && !isTeam && (
                        <span className='rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-zinc-500'>
                          No manual badge
                        </span>
                      )}
                    </div>
                  </div>

                  <div className='mt-5 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between'>
                    <p className='text-xs text-zinc-500'>
                      {isFounder
                        ? "Permanent Founder recognition"
                        : isTeam
                          ? "Official team member"
                          : "No manual recognition assigned"}
                    </p>

                    {isTeam ? (
                      <button
                        type='button'
                        disabled={isUpdating}
                        onClick={() => updateBadge(user.id, "revoke")}
                        className='flex items-center justify-center gap-2 rounded-xl border border-[#8B5CF6]/30 bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] px-4 py-3 text-sm font-bold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40'
                      >
                        {isUpdating ? (
                          <>
                            <Loader2
                              size={16}
                              className='animate-spin'
                            />
                            Updating...
                          </>
                        ) : (
                          "Revoke Team Badge"
                        )}
                      </button>
                    ) : (
                      <button
                        type='button'
                        disabled={isUpdating || isFounder}
                        onClick={() => updateBadge(user.id, "award")}
                        className='flex items-center justify-center gap-2 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#A78BFA] via-[#B8FF2C] to-[#3B82F6] px-4 py-3 text-sm font-bold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40'
                      >
                        {isUpdating ? (
                          <>
                            <Loader2
                              size={16}
                              className='animate-spin'
                            />
                            Updating...
                          </>
                        ) : (
                          "Award Team Badge"
                        )}
                      </button>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
