import Image from "next/image";
import Link from "next/link";
import PostReactions from "@/components/feed/PostReactions";
import FeedComposer from "@/components/feed/FeedComposer";
import PostComments from "@/components/feed/PostComments";
import DeletePostButton from "@/components/feed/DeletePostButton";
import { createClient } from "@/lib/supabase/server";
import MemberSearchButton from "@/components/layout/MemberSearchButton";
import { Activity, MessageCircle } from "lucide-react";

interface Post {
  id: string;
  author_id: string;
  content: string;
  visibility: string;
  created_at: string;
}

interface Member {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  has_verified_badge: boolean;
}

interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  content: string;
  created_at: string;
}

// Monday 00:00 UTC, matching the dashboard.
function getWeekStart() {
  const weekStart = new Date();
  weekStart.setUTCDate(
    weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7),
  );
  weekStart.setUTCHours(0, 0, 0, 0);
  return weekStart.toISOString();
}

export default async function FeedPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: posts, error: postsError } = await supabase
    .from("social_posts")
    .select("id, author_id, content, visibility, created_at")
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(30);

  if (postsError) {
    console.error("Feed query error:", postsError);

    return (
      <main className='min-h-screen bg-[#080808] px-5 py-10 text-white'>
        <div className='mx-auto max-w-3xl rounded-2xl border border-red-500/20 bg-red-950/10 p-6'>
          <h1 className='text-xl font-semibold'>Unable to load your feed</h1>
          <p className='mt-2 text-sm text-zinc-400'>Please try again later.</p>
        </div>
      </main>
    );
  }

  const postList = (posts ?? []) as Post[];
  const postIds = postList.map((post) => post.id);

  const { data: reactions } = postIds.length
    ? await supabase
        .from("social_post_reactions")
        .select("post_id, user_id, reaction_type")
        .in("post_id", postIds)
    : { data: [] };

  const reactionData = new Map<
    string,
    { counts: Record<string, number>; selected: string | null }
  >();

  for (const reaction of reactions ?? []) {
    const current = reactionData.get(reaction.post_id) ?? {
      counts: {},
      selected: null,
    };

    current.counts[reaction.reaction_type] =
      (current.counts[reaction.reaction_type] ?? 0) + 1;

    if (reaction.user_id === user.id) {
      current.selected = reaction.reaction_type;
    }

    reactionData.set(reaction.post_id, current);
  }

  let comments: Comment[] = [];

  if (postIds.length > 0) {
    const { data, error } = await supabase
      .from("social_post_comments")
      .select("id, post_id, author_id, content, created_at")
      .in("post_id", postIds)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Feed comments query error:", error);
    } else {
      comments = (data ?? []) as Comment[];
    }
  }

  const commentsByPost = new Map<string, Comment[]>();

  for (const comment of comments) {
    const current = commentsByPost.get(comment.post_id) ?? [];
    current.push(comment);
    commentsByPost.set(comment.post_id, current);
  }

  const authorIds = [
    ...new Set([
      ...postList.map((post) => post.author_id),
      ...comments.map((comment) => comment.author_id),
    ]),
  ];

  let members: Member[] = [];

  if (authorIds.length > 0) {
    const { data, error } = await supabase
      .from("public_profiles")
      .select("id, full_name, avatar_url, has_verified_badge")
      .in("id", authorIds);

    if (error) {
      console.error("Feed author query error:", error);
    } else {
      members = (data ?? []) as Member[];
    }
  }

  const memberMap = new Map(members.map((member) => [member.id, member]));

  const avatarEntries = await Promise.all(
    members.map(async (member) => {
      if (!member.avatar_url) {
        return [member.id, null] as const;
      }

      const { data } = await supabase.storage
        .from("avatars")
        .createSignedUrl(member.avatar_url, 60 * 60);

      return [member.id, data?.signedUrl ?? null] as const;
    }),
  );

  const avatarMap = new Map(avatarEntries);

  const { count: weeklyCount, error: weeklyError } = await supabase
    .from("workouts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "completed")
    .gte("completed_at", getWeekStart());

  if (weeklyError) {
    console.error("Feed weekly workouts query error:", weeklyError);
  }

  return (
    <main className='relative min-h-screen overflow-x-clip bg-[#080808] text-white'>
      <div className='pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.035),transparent_68%)]' />

      <div className='relative mx-auto max-w-3xl px-5 py-8 sm:px-8 xl:max-w-6xl'>
        <header className='mb-8 flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <div className='flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]'>
              <Activity
                size={23}
                className='text-[#B8FF2C]'
              />
            </div>

            <div>
              <p className='text-xs font-semibold uppercase tracking-widest text-zinc-500'>
                Rep Almanac Community
              </p>
              <h1 className='text-3xl font-bold tracking-tight'>Feed</h1>
            </div>
          </div>

          <div className='lg:hidden'>
            <MemberSearchButton />
          </div>
        </header>

        <div className='xl:grid xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start xl:gap-6'>
          {/* Main column */}
          <div className='min-w-0'>
            <FeedComposer />

            {postList.length === 0 ? (
              <section className='rounded-2xl border border-white/10 bg-[#141416] px-6 py-14 text-center'>
                <div className='mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]'>
                  <MessageCircle
                    size={25}
                    className='text-zinc-400'
                  />
                </div>

                <h2 className='text-lg font-semibold'>Your feed starts here</h2>

                <p className='mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-400'>
                  Follow other members and share your training experiences,
                  thoughts and progress with the community.
                </p>

                <Link
                  href='/members'
                  className='mt-6 inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10'
                >
                  Discover Members
                </Link>
              </section>
            ) : (
              <div className='space-y-4'>
                {postList.map((post) => {
                  const member = memberMap.get(post.author_id);
                  const avatarUrl = avatarMap.get(post.author_id);
                  const reactionsForPost = reactionData.get(post.id);
                  const commentsForPost = commentsByPost.get(post.id) ?? [];

                  const commentAuthors = [
                    ...new Set(
                      commentsForPost.map((comment) => comment.author_id),
                    ),
                  ]
                    .map((authorId) => {
                      const author = memberMap.get(authorId);

                      if (!author) return null;

                      return {
                        ...author,
                        signed_avatar_url: avatarMap.get(authorId) ?? null,
                      };
                    })
                    .filter((author) => author !== null);

                  return (
                    <article
                      key={post.id}
                      className='rounded-2xl border border-white/10 bg-gradient-to-b from-[#1C1C20] to-[#141416] p-5'
                    >
                      <div className='mb-4 flex items-center gap-3'>
                        <Link
                          href={`/members/${post.author_id}`}
                          className='flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/[0.05]'
                        >
                          {avatarUrl ? (
                            <Image
                              src={avatarUrl}
                              alt=''
                              width={44}
                              height={44}
                              className='h-full w-full object-cover'
                              unoptimized
                            />
                          ) : (
                            <span className='text-sm font-semibold text-zinc-400'>
                              {(member?.full_name ?? "A")
                                .charAt(0)
                                .toUpperCase()}
                            </span>
                          )}
                        </Link>

                        <div className='min-w-0 flex-1'>
                          <Link
                            href={`/members/${post.author_id}`}
                            className='flex items-center gap-1.5 truncate text-sm font-semibold text-white hover:underline'
                          >
                            {member?.full_name ?? "Rep Almanac Member"}

                            {member?.has_verified_badge && (
                              <span
                                className='text-blue-400'
                                title='Verified'
                              >
                                ✓
                              </span>
                            )}
                          </Link>

                          <p className='mt-1 text-xs text-zinc-500'>
                            {new Date(post.created_at).toLocaleString("en-CA", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </p>
                        </div>

                        {post.author_id === user.id && (
                          <DeletePostButton postId={post.id} />
                        )}
                      </div>

                      <p className='whitespace-pre-wrap break-words text-sm leading-7 text-zinc-200'>
                        {post.content}
                      </p>
                      <PostReactions
                        postId={post.id}
                        initialCounts={reactionsForPost?.counts ?? {}}
                        initialReaction={reactionsForPost?.selected ?? null}
                        userId={user.id}
                      />
                      <PostComments
                        postId={post.id}
                        initialComments={commentsForPost}
                        authors={commentAuthors}
                        userId={user.id}
                      />
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right column: large screens only */}
          <aside className='hidden space-y-4 xl:sticky xl:top-20 xl:block'>
            <div className='rounded-2xl border border-white/10 bg-[#141416] p-5'>
              <h2 className='font-semibold'>Your week</h2>
              <p className='mt-2 text-3xl font-bold text-[#B8FF2C]'>
                {weeklyError ? "–" : (weeklyCount ?? 0)}
              </p>
              <p className='text-sm text-zinc-400'>
                {weeklyCount === 1 ? "workout" : "workouts"} completed
              </p>
            </div>

            <div className='rounded-2xl border border-white/10 bg-[#141416] p-5'>
              <h2 className='font-semibold'>Find your people</h2>
              <p className='mt-1 text-sm text-zinc-400'>
                Follow members to see their updates.
              </p>
              <Link
                href='/members'
                className='mt-3 inline-block text-sm font-semibold text-[#B8FF2C] hover:underline'
              >
                Discover members
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
