"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Send, Loader2, MoreHorizontal, Check } from "lucide-react";

const visibilityOptions = [
  { value: "public", label: "Public" },
  { value: "followers", label: "Followers" },
  { value: "private", label: "Only me" },
];

export default function FeedComposer() {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [menuOpen, setMenuOpen] = useState(false);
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
      <div className='mb-4 flex items-center justify-between'>
        <div
          className='relative'
          onKeyDown={(e) => e.key === "Escape" && setMenuOpen(false)}
        >
          <button
            type='button'
            onClick={() => setMenuOpen((current) => !current)}
            aria-label='Post visibility'
            aria-expanded={menuOpen}
            className='rounded-lg p-2 text-zinc-400 hover:bg-white/5 hover:text-white'
          >
            <MoreHorizontal size={20} />
          </button>

          {menuOpen && (
            <>
              <div
                aria-hidden='true'
                onClick={() => setMenuOpen(false)}
                className='fixed inset-0 z-10'
              />

              <div className='absolute right-0 z-20 mt-1 w-40 rounded-xl border border-white/10 bg-[#202024] p-1 shadow-xl'>
                {visibilityOptions.map((option) => (
                  <button
                    key={option.value}
                    type='button'
                    aria-pressed={visibility === option.value}
                    onClick={() => {
                      setVisibility(option.value);
                      setMenuOpen(false);
                    }}
                    className='flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-white/5'
                  >
                    {option.label}
                    {visibility === option.value && <Check size={16} />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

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
        <span className='text-xs text-zinc-500'></span>

        <button
          type='submit'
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
