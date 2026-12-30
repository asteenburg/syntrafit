"use client";

import { useState } from "react";
import { Bell, Trophy, UserPlus, Check, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export default function NotificationBell({
  initialNotifications,
}: {
  initialNotifications: Notification[];
}) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [isOpen, setIsOpen] = useState(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const unreadCount = notifications.filter(
    (notification) => !notification.read_at,
  ).length;

  async function loadNotifications() {
    setLoading(true);
    setError("");

    try {
      const { data, error: fetchError } = await supabase
        .from("user_notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);

      if (fetchError) throw fetchError;

      setNotifications((data ?? []) as Notification[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load notifications.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function markNotificationRead(notificationId: string) {
    const { error: updateError } = await supabase
      .from("user_notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", notificationId);

    if (updateError) {
      setError("Unable to mark notification as read.");
      return;
    }

    setNotifications((current) =>
      current.map((notification) =>
        notification.id === notificationId
          ? { ...notification, read_at: new Date().toISOString() }
          : notification,
      ),
    );
  }

  async function markAllNotificationsRead() {
    setLoading(true);
    setError("");

    const readAt = new Date().toISOString();

    try {
      const { error: updateError } = await supabase
        .from("user_notifications")
        .update({ read_at: readAt })
        .is("read_at", null);

      if (updateError) throw updateError;

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          read_at: notification.read_at ?? readAt,
        })),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to mark all notifications as read.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function clearAllNotifications() {
    setLoading(true);
    setError("");

    try {
      const { error: deleteError } = await supabase
        .from("user_notifications")
        .delete()
        .not("id", "is", null);

      if (deleteError) throw deleteError;

      setNotifications([]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to clear notifications.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function toggleNotifications() {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) {
      await loadNotifications();
    }
  }

  return (
    <div className='relative'>
      <button
        type='button'
        onClick={toggleNotifications}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={isOpen}
        className='relative flex h-12 w-12 items-center justify-center rounded-2xl text-white transition hover:bg-white/[0.08]'
      >
        <Bell size={15} />

        {unreadCount > 0 && (
          <span className='absolute right-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white'>
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className='absolute right-0 top-14 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/10 bg-[#11130F] shadow-2xl'>
          <div className='flex items-center justify-between border-b border-white/10 px-4 py-3'>
            <h2 className='text-sm font-bold text-white'>Notifications</h2>
            <button
              type='button'
              onClick={() => setIsOpen(false)}
              aria-label='Close notifications'
              className='rounded-lg p-1 text-white/50 transition hover:bg-white/10 hover:text-white'
            >
              <X size={17} />
            </button>
          </div>

          {notifications.length > 0 && (
            <div className='flex items-center justify-between border-b border-white/5 px-4 py-2'>
              {unreadCount > 0 ? (
                <button
                  type='button'
                  onClick={markAllNotificationsRead}
                  disabled={loading}
                  className='text-xs font-semibold text-[#A4FF00] transition hover:opacity-80 disabled:opacity-40'
                >
                  Mark all as read
                </button>
              ) : (
                <span />
              )}

              <button
                type='button'
                onClick={() => setIsConfirmingClear(true)}
                disabled={loading}
                className='text-xs font-semibold text-red-400 transition hover:opacity-80 disabled:opacity-40'
              >
                Clear all
              </button>
            </div>
          )}

          {isConfirmingClear && (
            <div className='border-b border-white/10 bg-white/[0.03] px-4 py-3'>
              <p className='text-sm font-semibold text-white'>
                Clear all notifications?
              </p>
              <p className='mt-1 text-xs text-white/50'>
                This cannot be undone.
              </p>

              <div className='mt-3 flex justify-end gap-2'>
                <button
                  type='button'
                  onClick={() => setIsConfirmingClear(false)}
                  disabled={loading}
                  className='rounded-lg px-3 py-1.5 text-xs font-semibold text-white/60 hover:bg-white/10'
                >
                  Cancel
                </button>

                <button
                  type='button'
                  onClick={async () => {
                    await clearAllNotifications();
                    setIsConfirmingClear(false);
                  }}
                  disabled={loading}
                  className='rounded-lg bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-400 hover:bg-red-500/25 disabled:opacity-40'
                >
                  {loading ? "Clearing..." : "Confirm"}
                </button>
              </div>
            </div>
          )}

          {error && <p className='px-4 py-3 text-xs text-red-400'>{error}</p>}

          {loading ? (
            <p className='px-4 py-6 text-center text-sm text-white/50'>
              Loading notifications...
            </p>
          ) : notifications.length === 0 ? (
            <p className='px-4 py-6 text-center text-sm text-white/50'>
              You're all caught up.
            </p>
          ) : (
            <div className='max-h-96 overflow-y-auto'>
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`flex gap-3 border-b border-white/5 px-4 py-3 ${
                    notification.read_at ? "opacity-60" : "bg-[#000000]/[0.04]"
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      notification.type === "follow_request"
                        ? "bg-[#FFFFFF]/10 text-[#FFFFFF]"
                        : "bg-[#FACC15]/10 text-[#FACC15]"
                    }`}
                  >
                    {notification.type === "follow_request" ? (
                      <UserPlus size={17} />
                    ) : (
                      <Trophy size={17} />
                    )}
                  </div>

                  <div className='min-w-0 flex-1'>
                    <p className='text-sm font-semibold text-white'>
                      {notification.title}
                    </p>
                    <p className='mt-1 text-xs leading-relaxed text-white/60'>
                      {notification.message}
                    </p>
                    <p className='mt-2 text-[10px] text-white/35'>
                      {new Date(notification.created_at).toLocaleString()}
                    </p>

                    {notification.type === "follow_request" && (
                      <a
                        href='/followers'
                        className='mt-2 pr-2 inline-block text-xs font-semibold text-[#A4FF00] hover:underline'
                      >
                        View request
                      </a>
                    )}

                    {!notification.read_at && (
                      <button
                        type='button'
                        onClick={(event) => {
                          event.stopPropagation();
                          markNotificationRead(notification.id);
                        }}
                        className='mt-2 text-xs font-semibold text-[#A4FF00]'
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
