"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Check, X, Loader2 } from "lucide-react";

export default function FollowRequestActions({
  requestId,
}: {
  requestId: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState("");

  async function handleAction(action: "accept" | "decline") {
    setLoading(action);
    setError("");

    try {
      const supabase = createClient();

      const { error: actionError } = await supabase.rpc(
        action === "accept"
          ? "accept_follow_request"
          : "decline_follow_request",
        { request_id: requestId },
      );

      if (actionError) throw actionError;

      router.refresh();
    } catch {
      setError("Unable to update this request. Please try again.");
      setLoading(null);
    }
  }

  return (
    <div className='flex shrink-0 flex-col items-end gap-2'>
      <div className='flex gap-2'>
        <button
          type='button'
          onClick={() => handleAction("accept")}
          disabled={loading !== null}
          className='inline-flex items-center gap-1.5 rounded-xl bg-[#A4FF00] px-4 py-2 text-xs font-bold text-black transition hover:bg-[#baff40] disabled:opacity-50'
        >
          {loading === "accept" ? (
            <Loader2
              size={14}
              className='animate-spin'
            />
          ) : (
            <Check size={14} />
          )}
          Accept
        </button>

        <button
          type='button'
          onClick={() => handleAction("decline")}
          disabled={loading !== null}
          className='inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10 disabled:opacity-50'
        >
          {loading === "decline" ? (
            <Loader2
              size={14}
              className='animate-spin'
            />
          ) : (
            <X size={14} />
          )}
          Decline
        </button>
      </div>

      {error && <p className='text-xs text-red-400'>{error}</p>}
    </div>
  );
}
