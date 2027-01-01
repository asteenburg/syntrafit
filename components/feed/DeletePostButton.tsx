"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function DeletePostButton({ postId }: { postId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    if (!window.confirm("Delete this post?")) return;

    setLoading(true);
    setError("");

    const { data, error: deleteError } = await createClient()
      .from("social_posts")
      .delete()
      .eq("id", postId)
      .select("id");

    if (deleteError || !data?.length) {
      setError("Unable to delete this post.");
      setLoading(false);
      return;
    }

    router.refresh();
  }

  return (
    <div className='text-right'>
      <button
        type='button'
        onClick={handleDelete}
        disabled={loading}
        aria-label='Delete post'
        className='text-zinc-500 hover:text-red-400 disabled:opacity-50'
      >
        <Trash2 size={16} />
      </button>
      {error && <p className='text-xs text-red-400'>{error}</p>}
    </div>
  );
}
