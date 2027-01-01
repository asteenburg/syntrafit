"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Send, Loader2 } from "lucide-react";

export default function FeedComposer() {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent || trimmedContent.length > 5000) return;

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setError("Please sign in to publish.");
        return;
      }

      const { error: insertError } = await supabase
        .from("social_posts")
        .insert({
          author_id: user.id,
          content: trimmedContent,
          visibility,
          status: "published",
        });

      if (insertError) {
        setError("Unable to publish your post. Please try again.");
        return;
      }

      setContent("");
      setVisibility("public");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className='mb-6 rounded-2xl border border-white/10 bg-gradient-to-b from-[#1C1C20] to-[#141416] p-5'
    >
      <h2 className='mb-4 font-semibold'>Share an update</h2>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value.slice(0, 5000))}
        placeholder="What's on your mind?"
        rows={4}
        maxLength={5000}
        className='w-full resize-y rounded-xl border border-white/10 bg-black/30 p-4 text-sm leading-6 text-white outline-none placeholder:text-zinc-500 focus:border-white/25'
      />

      <div className='mt-2 flex justify-end'>
        <span className='text-xs text-zinc-500'>
          {content.length.toLocaleString()} / 5,000
        </span>
      </div>

      <div className='mt-4 flex flex-wrap items-center justify-between gap-3'>
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value)}
          className='rounded-xl border border-white/10 bg-[#202024] px-3 py-2 text-sm text-zinc-300 outline-none'
        >
          <option value='public'>Public</option>
          <option value='followers'>Followers</option>
          <option value='private'>Only me</option>
        </select>

        <button
          type='submit'
          disabled={loading || !content.trim()}
          className='flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-5 py-2.5 text-sm font-semibold text-black transition disabled:cursor-not-allowed disabled:opacity-40'
        >
          {loading ? (
            <Loader2
              size={16}
              className='animate-spin'
            />
          ) : (
            <Send size={16} />
          )}
          {loading ? "Publishing..." : "Publish"}
        </button>
      </div>

      {error && (
        <p
          role='alert'
          className='mt-3 text-sm text-red-400'
        >
          {error}
        </p>
      )}
    </form>
  );
}
