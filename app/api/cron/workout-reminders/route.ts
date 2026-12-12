import { NextResponse } from "next/server";
import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ReminderPreference = {
  user_id: string;
  reminder_time: string;
  timezone: string;
  last_reminder_sent_on: string | null;
};

function getLocalDateTime(timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    return NextResponse.json(
      { error: "Push notification configuration is missing." },
      { status: 500 }
    );
  }

  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);

    const supabase = createAdminClient();

    const { data: preferences, error } = await supabase
      .from("notification_preferences")
      .select("user_id, reminder_time, timezone, last_reminder_sent_on")
      .eq("notifications_enabled", true)
      .eq("workout_reminders_enabled", true);

    if (error) throw error;

    let sent = 0;
    let failed = 0;
    let expired = 0;

    for (const preference of (preferences ?? []) as ReminderPreference[]) {
      let local;

      try {
        local = getLocalDateTime(
          preference.timezone || "America/Toronto"
        );
      } catch {
        continue;
      }

      if (
        preference.reminder_time.slice(0, 5) !== local.time ||
        preference.last_reminder_sent_on === local.date
      ) {
        continue;
      }

      const { data: subscriptions, error: subscriptionError } =
        await supabase
          .from("push_subscriptions")
          .select("endpoint, p256dh, auth")
          .eq("user_id", preference.user_id);

      if (subscriptionError) {
        failed++;
        continue;
      }

      if (!subscriptions?.length) continue;

      // Claim today's reminder before sending, preventing duplicate sends.
      const { data: claimed, error: claimError } = await supabase
        .from("notification_preferences")
        .update({ last_reminder_sent_on: local.date })
        .eq("user_id", preference.user_id)
        .or(
          `last_reminder_sent_on.is.null,last_reminder_sent_on.lt.${local.date}`
        )
        .select("user_id")
        .maybeSingle();

      if (claimError) {
        failed++;
        continue;
      }

      if (!claimed) continue;

      for (const subscription of subscriptions) {
        try {
          await webpush.sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.p256dh,
                auth: subscription.auth,
              },
            },
            JSON.stringify({
              title: "Time to train!",
              body: "Your SyntraFit workout reminder is here. Let's make progress today.",
              url: "/workouts",
            })
          );

          sent++;
        } catch (pushError: unknown) {
          const statusCode =
            typeof pushError === "object" &&
            pushError !== null &&
            "statusCode" in pushError
              ? (pushError as { statusCode?: number }).statusCode
              : undefined;

          if (statusCode === 404 || statusCode === 410) {
            await supabase
              .from("push_subscriptions")
              .delete()
              .eq("endpoint", subscription.endpoint);

            expired++;
          } else {
            failed++;
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      sent,
      failed,
      expired,
    });
  } catch (error) {
    console.error("Workout reminder delivery failed:", error);

    return NextResponse.json(
      { error: "Workout reminder delivery failed." },
      { status: 500 }
    );
  }
}
