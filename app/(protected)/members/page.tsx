"use client";

import FollowButton from "@/components/members/FollowButton";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  Search,
  Users,
  UserRound,
  Loader2,
  ShieldCheck,
  LockKeyhole,
} from "lucide-react";

interface Member {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  has_verified_badge: boolean;
  is_private: boolean;
  signedAvatarUrl: string | null;
}

export default function MembersPage() {
  const [search, setSearch] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState("");

  async function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const term = search.trim();

    if (term.length < 2) {
      setError("Enter at least 2 characters to search.");
      return;
    }

    setLoading(true);
    setError("");
    setHasSearched(true);

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Unable to verify your account. Please sign in again.");
        return;
      }

      const { data, error: searchError } = await supabase.rpc(
        "search_members",
        { search_term: term },
      );

      if (searchError) {
        throw searchError;
      }

      const results = await Promise.all(
        (data ?? []).map(async (member: Omit<Member, "signedAvatarUrl">) => {
          let signedAvatarUrl: string | null = null;

          if (member.avatar_url && !member.is_private) {
            const { data: avatarData } = await supabase.storage
              .from("avatars")
              .createSignedUrl(member.avatar_url, 60 * 60);

            signedAvatarUrl = avatarData?.signedUrl ?? null;
          }

          return {
            ...member,
            signedAvatarUrl,
          };
        }),
      );

      setMembers(results);
    } catch {
      setError("Unable to search members. Please try again.");
      setMembers([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className='min-h-screen bg-[#080808] px-4 py-8 text-white sm:px-8'>
      <div className='mx-auto max-w-3xl'>
        <div className='mb-8'>
          <div className='mb-3 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-2xl border border-[#8E8E93]/20 bg-white/5'>
              <Users
                size={25}
                className='text-white'
              />
            </div>
            <div>
              <h1 className='text-3xl font-bold tracking-tight'>
                Find Members
              </h1>
            </div>
          </div>

          <p className='mt-3 text-sm text-zinc-400'>
            Discover other members of the Rep Almanac community.
          </p>
        </div>

        <section className='rounded-3xl border border-white/10 bg-[#141416] p-5 sm:p-7'>
          <form onSubmit={handleSearch}>
            <label
              htmlFor='member-search'
              className='mb-3 block text-sm font-medium text-zinc-300'
            >
              Search by name
            </label>

            <div className='flex flex-col gap-3 sm:flex-row'>
              <div className='relative flex-1'>
                <Search
                  size={19}
                  className='absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500'
                />
                <input
                  id='member-search'
                  type='search'
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Enter a member's name..."
                  className='w-full rounded-xl border border-white/10 bg-[#191919] py-4 pl-12 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-[#ffffff]/5'
                />
              </div>

              <button
                type='submit'
                disabled={loading || search.trim().length < 2}
                className='flex items-center justify-center gap-2 rounded-xl bg-[#8B5CF6] px-7 py-4 text-sm font-bold text-black transition hover:bg-[#9469f5] disabled:cursor-not-allowed disabled:opacity-50'
              >
                {loading ? (
                  <Loader2
                    size={19}
                    className='animate-spin'
                  />
                ) : (
                  <Search size={19} />
                )}
                Search
              </button>
            </div>
          </form>

          {error && (
            <p
              role='alert'
              className='mt-4 text-sm text-red-400'
            >
              {error}
            </p>
          )}
        </section>

        <section className='mt-8'>
          <div className='mb-4 flex items-center justify-between'>
            <h2 className='text-lg font-semibold'>Members</h2>
            {hasSearched && (
              <span className='text-xs text-zinc-500'>
                {members.length} found
              </span>
            )}
          </div>

          {loading ? (
            <div className='flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-[#141416] py-16'>
              <Loader2
                size={30}
                className='animate-spin text-[#8B5CF6]'
              />
              <p className='mt-4 text-sm text-zinc-400'>Searching members...</p>
            </div>
          ) : hasSearched && members.length > 0 ? (
            <div className='space-y-3'>
              {members.map((member) => (
                <div
                  key={member.id}
                  className='flex items-center gap-3 rounded-xl border border-white/10 bg-[#141416] px-3 py-3'
                >
                  {member.signedAvatarUrl ? (
                    <img
                      src={member.signedAvatarUrl}
                      alt={member.full_name || "Member"}
                      className='h-11 w-11 shrink-0 rounded-full object-cover'
                    />
                  ) : (
                    <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#222222]'>
                      <UserRound
                        size={21}
                        className='text-zinc-500'
                      />
                    </div>
                  )}

                  <div className='flex min-w-0 flex-1 flex-col gap-1'>
                    <div className='flex min-w-0 items-center gap-2'>
                      <p className='truncate text-sm font-semibold text-white'>
                        {member.full_name || "Rep Almanac Member"}
                      </p>

                      {member.has_verified_badge && (
                        <ShieldCheck
                          size={16}
                          className='shrink-0 text-blue-400'
                          strokeWidth={2.5}
                        />
                      )}
                    </div>

                    {member.is_private && (
                      <span className='flex items-center gap-1 text-xs text-zinc-500'>
                        <LockKeyhole size={12} />
                        Private account
                      </span>
                    )}
                  </div>

                  <FollowButton
                    memberId={member.id}
                    compact
                  />
                </div>
              ))}
            </div>
          ) : hasSearched ? (
            <div className='rounded-3xl border border-white/10 bg-[#141416] px-6 py-14 text-center'>
              <Users
                size={34}
                className='mx-auto text-zinc-600'
              />
              <h3 className='mt-4 font-semibold text-white'>
                No members found
              </h3>
              <p className='mt-2 text-sm text-zinc-500'>
                Try searching with a different name.
              </p>
            </div>
          ) : (
            <div className='rounded-3xl border border-white/10 bg-[#141416] px-6 py-14 text-center'>
              <Search
                size={34}
                className='mx-auto text-zinc-600'
              />
              <h3 className='mt-4 font-semibold text-white'>
                Discover your community
              </h3>
              <p className='mt-2 text-sm text-zinc-500'>
                Search for another Rep Almanac member by name to view their
                profile.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
