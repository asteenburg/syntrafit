"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  ShieldCheck,
  Loader2,
  UserRound,
  CheckCircle2,
  XCircle,
  RefreshCw,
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
    <main className='min-h-screen bg-[#090909] px-4 py-8 text-white sm:px-6 lg:px-8'>
      <div className='mx-auto max-w-5xl'>
        <div className='mb-8'>
          <div className='mb-3 flex items-center gap-3'>
            <div className='flex h-11 w-11 items-center justify-center rounded-xl border border-[#A4FF00]/20 bg-[#A4FF00]/10'>
              <ShieldCheck className='h-6 w-6 text-[#A4FF00]' />
            </div>

            <div>
              <h1 className='text-2xl font-bold'>Badge Management</h1>
              <p className='text-sm text-zinc-400'>
                Manage official SyntraFit badges.
              </p>
            </div>
          </div>
        </div>

        <div className='mb-6 rounded-2xl border border-white/10 bg-[#111111] p-4 sm:p-5'>
          <label
            htmlFor='user-search'
            className='mb-2 block text-sm font-medium text-zinc-300'
          >
            Search users
          </label>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              loadUsers(search);
            }}
            className='flex gap-2'
          >
            <div className='relative flex-1'>
              <Search className='absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500' />

              <input
                id='user-search'
                type='text'
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder='Search by name or email...'
                className='w-full rounded-xl border border-white/10 bg-black py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-[#A4FF00]/50'
              />
            </div>

            <button
              type='submit'
              disabled={loading}
              className='rounded-xl bg-[#A4FF00] px-5 text-sm font-semibold text-black transition hover:bg-[#b8ff33] disabled:opacity-50'
            >
              Search
            </button>
          </form>
        </div>

        {error && (
          <div className='mb-5 flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400'>
            <XCircle className='mt-0.5 h-4 w-4 shrink-0' />
            {error}
          </div>
        )}

        {success && (
          <div className='mb-5 flex items-start gap-2 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400'>
            <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0' />
            {success}
          </div>
        )}

        <div className='mb-4 flex items-center justify-between'>
          <h2 className='font-semibold'>SyntraFit users</h2>

          <button
            type='button'
            onClick={() => loadUsers(search)}
            disabled={loading}
            className='flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white disabled:opacity-50'
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className='flex justify-center rounded-2xl border border-white/10 bg-[#111111] py-16'>
            <Loader2 className='h-7 w-7 animate-spin text-[#A4FF00]' />
          </div>
        ) : users.length === 0 ? (
          <div className='rounded-2xl border border-white/10 bg-[#111111] px-5 py-16 text-center'>
            <UserRound className='mx-auto mb-3 h-8 w-8 text-zinc-600' />
            <p className='font-medium'>No users found</p>
            <p className='mt-1 text-sm text-zinc-500'>
              Try another name or email address.
            </p>
          </div>
        ) : (
          <div className='space-y-3'>
            {users.map((user) => {
              const isFounder = hasBadge(user, "founder");
              const isTeam = hasBadge(user, "team");
              const isUpdating = updatingUser === user.id;

              return (
                <div
                  key={user.id}
                  className='rounded-2xl border border-white/10 bg-[#111111] p-4 sm:p-5'
                >
                  <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
                    <div className='flex min-w-0 items-center gap-3'>
                      <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/5'>
                        <UserRound className='h-5 w-5 text-zinc-400' />
                      </div>

                      <div className='min-w-0'>
                        <p className='truncate font-semibold'>
                          {user.full_name || "SyntraFit User"}
                        </p>
                        <p className='truncate text-sm text-zinc-500'>
                          {user.email || "No email available"}
                        </p>
                      </div>
                    </div>

                    <div className='flex flex-wrap items-center gap-2'>
                      {isFounder && (
                        <span className='inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-400'>
                          <ShieldCheck className='h-4 w-4' />
                          Founder
                        </span>
                      )}

                      {isTeam && (
                        <span className='inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-blue-400'>
                          <ShieldCheck className='h-4 w-4' />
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

                  <div className='mt-4 flex justify-end border-t border-white/5 pt-4'>
                    {isTeam ? (
                      <button
                        type='button'
                        disabled={isUpdating}
                        onClick={() => updateBadge(user.id, "revoke")}
                        className='rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-400 transition hover:bg-red-500/20 disabled:opacity-50'
                      >
                        {isUpdating ? "Updating..." : "Revoke Team Badge"}
                      </button>
                    ) : (
                      <button
                        type='button'
                        disabled={isUpdating || isFounder}
                        onClick={() => updateBadge(user.id, "award")}
                        className='rounded-xl bg-[#A4FF00] px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-[#b8ff33] disabled:cursor-not-allowed disabled:opacity-40'
                      >
                        {isUpdating ? "Updating..." : "Award Team Badge"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
