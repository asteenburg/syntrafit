"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  BellOff,
  Clock,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

const inputClass =
  "rounded-xl border border-white/10 bg-[#1c1c1c] px-4 py-3 text-sm text-white outline-none focus:border-[#A4FF00]";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const output = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    output[i] = rawData.charCodeAt(i);
  }

  return output;
}

export default function NotificationSettings({ userId }: { userId: string }) {
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState("18:00");
  const [permission, setPermission] = useState("default");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadSettings() {
      try {
        if ("Notification" in window) {
          setPermission(Notification.permission);
        } else {
          setPermission("unsupported");
        }

        const { data, error } = await supabase
          .from("notification_preferences")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle();

        if (error) throw error;

        if (data) {
          setEnabled(data.notifications_enabled ?? false);
          setReminderTime(data.reminder_time?.slice(0, 5) ?? "18:00");
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load notification settings.",
        );
      } finally {
        setLoading(false);
      }
    }

    if (userId) loadSettings();
  }, [userId]);

  async function savePreferences(notificationsEnabled: boolean) {
    const { error } = await supabase.from("notification_preferences").upsert(
      {
        user_id: userId,
        notifications_enabled: notificationsEnabled,
        workout_reminders_enabled: true,
        reminder_time: reminderTime,
        timezone:
          Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Toronto",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

    if (error) throw error;
  }

  async function enableNotifications() {
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        throw new Error(
          "Push notifications are not supported by this browser.",
        );
      }

      if (!("Notification" in window)) {
        throw new Error("This browser does not support notifications.");
      }

      const result = await Notification.requestPermission();

      setPermission(result);

      if (result !== "granted") {
        throw new Error(
          "Notification permission was not granted. Check your browser settings.",
        );
      }

      const registration = await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

        if (!publicKey) {
          throw new Error("Push notification configuration is missing.");
        }

        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(subscription.toJSON()),
      });

      if (!response.ok) {
        throw new Error("Unable to register this device for notifications.");
      }

      await savePreferences(true);

      setEnabled(true);
      setSuccess("Notifications enabled for this device.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to enable notifications.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function disableNotifications() {
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const registration = await navigator.serviceWorker.getRegistration();

      const subscription = await registration?.pushManager.getSubscription();

      if (subscription) {
        const response = await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            endpoint: subscription.endpoint,
          }),
        });

        if (!response.ok) {
          throw new Error("Unable to remove this device subscription.");
        }

        await subscription.unsubscribe();
      }

      await savePreferences(false);

      setEnabled(false);
      setSuccess("Notifications disabled for this device.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to disable notifications.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function saveReminderTime() {
    setBusy(true);
    setError("");
    setSuccess("");

    try {
      await savePreferences(enabled);
      setSuccess("Reminder time saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save reminder time.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className='rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6'>
      <div className='mb-6 flex items-center gap-3'>
        <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-[#A4FF00]/10'>
          <Bell
            className='text-[#A4FF00]'
            size={23}
          />
        </div>

        <div>
          <h2 className='font-semibold'>Workout Notifications</h2>
          <p className='text-xs text-zinc-500'>Manage your workout reminders</p>
        </div>
      </div>

      {error && (
        <div className='mb-4 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400'>
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className='mb-4 flex items-center gap-2 rounded-xl border border-[#A4FF00]/20 bg-[#A4FF00]/10 p-3 text-sm text-[#A4FF00]'>
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {loading ? (
        <Loader2
          className='animate-spin text-[#A4FF00]'
          size={24}
        />
      ) : (
        <div className='space-y-5'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <p className='text-sm font-medium text-white'>
                Push Notifications
              </p>
              <p className='mt-1 text-xs text-zinc-500'>
                {permission === "denied"
                  ? "Notifications are blocked in your browser settings."
                  : enabled
                    ? "Notifications are enabled."
                    : "Receive reminders from SyntraFit."}
              </p>
            </div>

            <button
              type='button'
              onClick={enabled ? disableNotifications : enableNotifications}
              disabled={busy || permission === "unsupported"}
              className='flex items-center justify-center gap-2 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-5 py-3 text-sm font-bold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {busy ? (
                <Loader2
                  size={17}
                  className='animate-spin'
                />
              ) : enabled ? (
                <BellOff size={17} />
              ) : (
                <Bell size={17} />
              )}

              {enabled ? "Disable Notifications" : "Enable Notifications"}
            </button>
          </div>

          <div className='border-t border-white/10 pt-5'>
            <label className='mb-2 flex items-center gap-2 text-sm font-medium text-zinc-300'>
              <Clock
                size={16}
                className='text-[#A4FF00]'
              />
              Daily Workout Reminder
            </label>

            <p className='mb-3 text-xs text-zinc-500'>
              Choose when you would like to receive your workout reminder.
            </p>

            <div className='flex flex-col gap-3 sm:flex-row'>
              <input
                type='time'
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className={`${inputClass} [color-scheme:dark]`}
              />

              <button
                type='button'
                onClick={saveReminderTime}
                disabled={busy}
                className='rounded-xl border border-white/10 bg-[#1c1c1c] px-5 py-3 text-sm font-semibold text-white transition hover:border-[#A4FF00] disabled:opacity-50'
              >
                Save Reminder Time
              </button>
            </div>
          </div>

          <p className='text-xs leading-relaxed text-zinc-500'>
            Reminders require browser notification permission and an active
            internet connection. You can disable them at any time.
          </p>
        </div>
      )}
    </section>
  );
}
