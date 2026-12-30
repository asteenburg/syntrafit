"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { UserPlus, UserCheck, Clock3, Loader2 } from "lucide-react";

interface FollowButtonProps {
  memberId: string;
  compact?: boolean;
}

type FollowStatus = "none" | "pending" | "following";

export default function FollowButton({
  memberId,
  compact = false,
}: FollowButtonProps) {
  const [status, setStatus] = useState<FollowStatus>("none");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function checkFollowStatus() {
      const supabase = createClient();

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) return;

        const { data, error: statusError } = await supabase.rpc(
          "get_follow_status",
          { target_member_id: memberId },
        );

        if (statusError) throw statusError;

        setStatus(data as FollowStatus);
      } catch {
        setError("Unable to load follow status.");
      } finally {
        setLoading(false);
      }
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

      if (status === "none") {
        const { data, error: followError } = await supabase.rpc(
          "follow_member",
          { target_member_id: memberId },
        );

        if (followError) throw followError;

        setStatus(data as FollowStatus);
      } else {
        const { error: unfollowError } = await supabase.rpc("unfollow_member", {
          target_member_id: memberId,
        });

        if (unfollowError) throw unfollowError;

        setStatus("none");
      }
    } catch {
      setError("Unable to update follow status. Please try again.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div
      className={
        compact ? "flex flex-col items-end" : "mt-5 flex flex-col items-center"
      }
    >
      <button
        type='button'
        onClick={handleFollow}
        disabled={loading || updating}
        className={`inline-flex items-center justify-center gap-1.5 transition disabled:cursor-not-allowed disabled:opacity-50 ${
          compact
            ? "min-w-[88px] rounded-lg px-3 py-2 text-xs font-semibold"
            : "gap-2 rounded-xl px-6 py-3 text-sm font-bold"
        } ${
          status === "following"
            ? "border border-white/15 bg-white/5 text-white hover:border-red-400/40 hover:text-red-400"
            : status === "pending"
              ? "border border-amber-400/30 bg-amber-400/10 text-amber-400 hover:bg-amber-400/20"
              : "bg-[#A4FF00] text-black hover:bg-[#baff40]"
        }`}
      >
        {loading || updating ? (
          <Loader2
            size={compact ? 14 : 18}
            className='animate-spin'
          />
        ) : status === "following" ? (
          <UserCheck size={compact ? 14 : 18} />
        ) : status === "pending" ? (
          <Clock3 size={compact ? 14 : 18} />
        ) : (
          <UserPlus size={compact ? 14 : 18} />
        )}

        {loading
          ? "Loading"
          : updating
            ? "Updating"
            : status === "following"
              ? compact
                ? "Following"
                : "Unfollow"
              : status === "pending"
                ? compact
                  ? "Requested"
                  : "Pending"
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
