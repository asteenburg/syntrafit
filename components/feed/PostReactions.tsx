"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const reactions = [
  { type: "like", label: "Like", icon: "👍" },
  { type: "love", label: "Love", icon: "❤️" },
  { type: "strong", label: "Strong", icon: "💪" },
  { type: "fire", label: "Fire", icon: "🔥" },
  { type: "support", label: "Support", icon: "🙌" },
];

interface Props {
  postId: string;
  initialCounts: Record<string, number>;
  initialReaction: string | null;
  userId: string;
}

export default function PostReactions({
  postId,
  initialCounts,
  initialReaction,
  userId,
}: Props) {
  const router = useRouter();
  const [counts, setCounts] = useState(initialCounts);
  const [selected, setSelected] = useState(initialReaction);
  const [loading, setLoading] = useState(false);

  async function handleReaction(type: string) {
    if (loading) return;

    setLoading(true);

    const supabase = createClient();
    const previous = selected;

    const { error } =
      previous === type
        ? await supabase
            .from("social_post_reactions")
            .delete()
            .eq("post_id", postId)
            .eq("user_id", userId)
        : previous
          ? await supabase
              .from("social_post_reactions")
              .update({ reaction_type: type })
              .eq("post_id", postId)
              .eq("user_id", userId)
          : await supabase.from("social_post_reactions").insert({
              post_id: postId,
              user_id: userId,
              reaction_type: type,
            });

    if (!error) {
      setCounts((current) => {
        const next = { ...current };

        if (previous) {
          next[previous] = Math.max(0, (next[previous] ?? 0) - 1);
        }

        if (previous !== type) {
          next[type] = (next[type] ?? 0) + 1;
        }

        return next;
      });

      setSelected(previous === type ? null : type);
      router.refresh();
    }

    setLoading(false);
  }

  return (
    <div className='mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4'>
      {reactions.map((reaction) => {
        const active = selected === reaction.type;
        const count = counts[reaction.type] ?? 0;

        return (
          <button
            key={reaction.type}
            type='button'
            disabled={loading}
            onClick={() => handleReaction(reaction.type)}
            aria-pressed={active}
            className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs transition disabled:opacity-50 ${
              active
                ? "border-white/30 bg-white/10 text-white"
                : "border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/10"
            }`}
          >
            <span>{reaction.icon}</span>
            <span>{reaction.label}</span>
            {count > 0 && <span>{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
