"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { UserPlus, UserCheck, Loader2 } from "lucide-react";

interface FollowButtonProps {
  memberId: string;
}

export default function FollowButton({ memberId }: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function checkFollowStatus() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error: followError } = await supabase
        .from("user_follows")
        .select("id")
        .eq("follower_id", user.id)
        .eq("following_id", memberId)
        .maybeSingle();

      if (followError) {
        setError("Unable to load follow status.");
      } else {
        setIsFollowing(!!data);
      }

      setLoading(false);
    }

    checkFollowStatus();
  }, [memberId]);

  async function handleFollow() {
    setUpdating(true);
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Please sign in again.");
        return;
      }

      if (isFollowing) {
        const { error: deleteError } = await supabase
          .from("user_follows")
          .delete()
          .eq("follower_id", user.id)
          .eq("following_id", memberId);

        if (deleteError) throw deleteError;

        setIsFollowing(false);
      } else {
        const { error: insertError } = await supabase
          .from("user_follows")
          .insert({
            follower_id: user.id,
            following_id: memberId,
          });

        if (insertError) throw insertError;

        setIsFollowing(true);
      }
    } catch {
      setError("Unable to update follow status. Please try again.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className='mt-5 flex flex-col items-center'>
      <button
        type='button'
        onClick={handleFollow}
        disabled={loading || updating}
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          isFollowing
            ? "border border-white/15 bg-white/5 text-white hover:border-red-400/40 hover:text-red-400"
            : "bg-[#A4FF00] text-black hover:bg-[#baff40]"
        }`}
      >
        {loading || updating ? (
          <Loader2
            size={18}
            className='animate-spin'
          />
        ) : isFollowing ? (
          <UserCheck size={18} />
        ) : (
          <UserPlus size={18} />
        )}

        {loading
          ? "Loading..."
          : updating
            ? "Updating..."
            : isFollowing
              ? "Following"
              : "Follow"}
      </button>

      {error && (
        <p
          role='alert'
          className='mt-2 text-xs text-red-400'
        >
          {error}
        </p>
      )}
    </div>
  );
}
