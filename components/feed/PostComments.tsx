"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { MessageCircle, Send, Trash2 } from "lucide-react";

interface Comment {
  id: string;
  author_id: string;
  content: string;
  created_at: string;
}

interface CommentAuthor {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  has_verified_badge: boolean;
  signed_avatar_url?: string | null;
}

interface Props {
  postId: string;
  initialComments: Comment[];
  authors: CommentAuthor[];
  userId: string;
}

export default function PostComments({
  postId,
  initialComments,
  authors,
  userId,
}: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [comments, setComments] = useState(initialComments);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const authorMap = new Map(authors.map((author) => [author.id, author]));

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent || loading) return;

    setLoading(true);
    setError("");

    const { data, error: insertError } = await supabase
      .from("social_post_comments")
      .insert({
        post_id: postId,
        author_id: userId,
        content: trimmedContent,
      })
      .select("id, author_id, content, created_at")
      .single();

    if (insertError) {
      setError("Unable to post your comment. Please try again.");
      setLoading(false);
      return;
    }

    setComments((current) => [...current, data]);
    setContent("");
    setLoading(false);
    router.refresh();
  }

  async function deleteComment(commentId: string) {
    if (deletingId) return;

    setDeletingId(commentId);
    setError("");

    const { data: authData, error: authError } = await supabase.auth.getUser();

    if (authError || !authData.user) {
      setError("Unable to verify your account. Please sign in again.");
      setDeletingId(null);
      return;
    }

    const { data, error: deleteError } = await supabase
      .from("social_post_comments")
      .delete()
      .eq("id", commentId)
      .eq("author_id", authData.user.id)
      .select("id");

    if (deleteError) {
      setError(deleteError.message);
    } else if (!data?.length) {
      setError("Your account does not own this comment.");
    } else {
      setComments((current) =>
        current.filter((comment) => comment.id !== commentId),
      );
      router.refresh();
    }

    setDeletingId(null);
  }

  return (
    <div className='mt-4 border-t border-white/10 pt-4'>
      <div className='mb-3 flex items-center gap-2 text-sm text-zinc-400'>
        <MessageCircle size={16} />
        <span>
          {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
        </span>
      </div>

      <div className='space-y-4'>
        {comments.map((comment) => {
          const author = authorMap.get(comment.author_id);

          return (
            <div
              key={comment.id}
              className='flex gap-3'
            >
              <div className='flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/[0.05]'>
                {author?.signed_avatar_url ? (
                  <img
                    src={author.signed_avatar_url}
                    alt=''
                    className='h-full w-full object-cover'
                  />
                ) : (
                  <span className='text-xs font-semibold text-zinc-400'>
                    {(author?.full_name ?? "A").charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              <div className='min-w-0 flex-1 rounded-xl bg-white/[0.04] px-3 py-2.5'>
                <div className='flex items-center justify-between gap-2'>
                  <div className='flex min-w-0 items-center gap-1.5'>
                    <span className='truncate text-xs font-semibold text-white'>
                      {author?.full_name ?? "Rep Almanac Member"}
                    </span>

                    {author?.has_verified_badge && (
                      <span className='text-xs text-blue-400'>✓</span>
                    )}
                  </div>

                  <div className='flex items-center gap-3'>
                    {comment.author_id === userId && (
                      <button
                        type='button'
                        onClick={() => deleteComment(comment.id)}
                        disabled={deletingId !== null}
                        aria-label='Delete comment'
                        className='text-zinc-500 transition hover:text-red-400 disabled:opacity-50'
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <p className='mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-300'>
                  {comment.content}
                </p>

                <p className='mt-1 text-[10px] text-zinc-600'>
                  {new Date(comment.created_at).toLocaleString("en-CA", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={submitComment}
        className='mt-4 flex gap-2'
      >
        <input
          type='text'
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={2000}
          placeholder='Write a comment...'
          disabled={loading}
          className='min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-white/25'
        />

        <button
          type='submit'
          disabled={loading || !content.trim()}
          aria-label='Post comment'
          className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-white transition hover:bg-white/[0.14] disabled:cursor-not-allowed disabled:opacity-40'
        >
          <Send size={17} />
        </button>
      </form>

      {error && <p className='mt-2 text-xs text-red-400'>{error}</p>}
    </div>
  );
}
