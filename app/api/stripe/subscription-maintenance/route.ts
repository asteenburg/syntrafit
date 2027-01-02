import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendSubscriptionEmail } from "@/lib/email/subscription";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SubscriptionProfile = {
  id: string;
  subscription_status: string | null;
  subscription_current_period_end: string | null;
  subscription_cancel_at_period_end: boolean;
  subscription_grace_period_started_at: string | null;
  subscription_access_revoked_at: string | null;
};

function getTorontoDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function addDaysToDate(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + days));

  return result.toISOString().slice(0, 10);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (
    !cronSecret ||
    request.headers.get("authorization") !== `Bearer ${cronSecret}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createAdminClient();
    const now = new Date();
    const today = getTorontoDate(now);

    const { data: profiles, error } = await supabase
      .from("profiles")
      .select(
        "id, subscription_status, subscription_current_period_end, subscription_cancel_at_period_end, subscription_grace_period_started_at, subscription_access_revoked_at",
      )
      .not("stripe_subscription_id", "is", null);

    if (error) throw error;

    let emailsSent = 0;
    let emailsSkipped = 0;
    let accessRevoked = 0;
    let failed = 0;

    for (const profile of (profiles ?? []) as SubscriptionProfile[]) {
      try {
        const status = profile.subscription_status;

        // Upcoming renewal reminder: three calendar days before renewal.
        if (
          status === "active" &&
          !profile.subscription_cancel_at_period_end &&
          profile.subscription_current_period_end
        ) {
          const renewalDate = getTorontoDate(
            new Date(profile.subscription_current_period_end),
          );

          if (renewalDate === addDaysToDate(today, 3)) {
            const result = await sendSubscriptionEmail({
              userId: profile.id,
              notificationType: "upcoming_payment",
              dedupeKey: `upcoming-payment:${profile.subscription_current_period_end}`,
              subject:
                "Your Rep Almanac Verified subscription is renewing soon",
              heading: "Your next payment is coming up",
              message: `Your Rep Almanac Verified subscription is scheduled to renew on ${formatDate(profile.subscription_current_period_end)}. You can manage your subscription and payment method in your account settings.`,
            });

            if (result.sent) emailsSent++;
            else emailsSkipped++;
          }
        }

        // Cancellation confirmation while access remains paid through the period end.
        if (
          profile.subscription_cancel_at_period_end &&
          profile.subscription_current_period_end
        ) {
          const result = await sendSubscriptionEmail({
            userId: profile.id,
            notificationType: "subscription_cancelled",
            dedupeKey: `subscription-cancelled:${profile.subscription_current_period_end}`,
            subject:
              "Your Rep Almanac Verified subscription has been cancelled",
            heading: "Subscription cancellation confirmed",
            message: `Your Rep Almanac Verified subscription is set to end on ${formatDate(profile.subscription_current_period_end)}. Your Verified subscription access will remain available until that date.`,
          });

          if (result.sent) emailsSent++;
          else emailsSkipped++;
        }

        // Failed-payment grace period reminders and access revocation.
        if (
          (status === "past_due" || status === "unpaid") &&
          profile.subscription_grace_period_started_at
        ) {
          const graceStarted = new Date(
            profile.subscription_grace_period_started_at,
          );

          const elapsedDays = Math.floor(
            (now.getTime() - graceStarted.getTime()) / 86_400_000,
          );

          const graceKey = profile.subscription_grace_period_started_at;

          if (elapsedDays >= 3 && elapsedDays < 7) {
            const result = await sendSubscriptionEmail({
              userId: profile.id,
              notificationType: "payment_overdue",
              dedupeKey: `payment-overdue:day-3:${graceKey}`,
              subject: "Action needed: your Rep Almanac payment is overdue",
              heading: "Your payment is still overdue",
              message:
                "We haven't received payment for your Rep Almanac Verified subscription. Your seven-day grace period is still active. Please update your payment method in your account settings to avoid losing your Verified subscription access.",
            });

            if (result.sent) emailsSent++;
            else emailsSkipped++;
          }

          if (elapsedDays >= 6 && elapsedDays < 7) {
            const result = await sendSubscriptionEmail({
              userId: profile.id,
              notificationType: "payment_overdue",
              dedupeKey: `payment-overdue:day-6:${graceKey}`,
              subject: "Final reminder: your Rep Almanac payment is overdue",
              heading: "Your Verified access is at risk",
              message:
                "Your Rep Almanac Verified subscription remains unpaid. This is your final reminder before the seven-day grace period ends. Please update your payment method immediately to keep your Verified subscription access.",
            });

            if (result.sent) emailsSent++;
            else emailsSkipped++;
          }

          if (elapsedDays >= 7 && !profile.subscription_access_revoked_at) {
            // Send first so a failed email can be retried on the next run.
            const result = await sendSubscriptionEmail({
              userId: profile.id,
              notificationType: "verification_access_revoked",
              dedupeKey: `verification-access-revoked:${graceKey}`,
              subject: "Your Rep Almanac Verified access has been revoked",
              heading: "Verified subscription access revoked",
              message:
                "Your Rep Almanac Verified subscription remained unpaid after the seven-day grace period. Your Verified subscription access has now been revoked. Your identity verification record is retained, and access can be restored automatically after your payment is recovered.",
            });

            if (result.sent) emailsSent++;
            else emailsSkipped++;

            const { data: revoked, error: revokeError } = await supabase
              .from("profiles")
              .update({
                subscription_access_revoked_at: now.toISOString(),
              })
              .eq("id", profile.id)
              .is("subscription_access_revoked_at", null)
              .select("id")
              .maybeSingle();

            if (revokeError) throw revokeError;
            if (revoked) accessRevoked++;
          }
        }

        // A cancelled subscription loses access after its paid-through date.
        if (
          status === "canceled" &&
          profile.subscription_current_period_end &&
          new Date(profile.subscription_current_period_end) <= now &&
          !profile.subscription_access_revoked_at
        ) {
          const { data: revoked, error: revokeError } = await supabase
            .from("profiles")
            .update({
              subscription_access_revoked_at: now.toISOString(),
            })
            .eq("id", profile.id)
            .is("subscription_access_revoked_at", null)
            .select("id")
            .maybeSingle();

          if (revokeError) throw revokeError;
          if (revoked) accessRevoked++;
        }
      } catch (profileError) {
        console.error(
          `Subscription maintenance failed for ${profile.id}:`,
          profileError,
        );
        failed++;
      }
    }

    return NextResponse.json({
      success: true,
      processed: profiles?.length ?? 0,
      emailsSent,
      emailsSkipped,
      accessRevoked,
      failed,
    });
  } catch (error) {
    console.error("Subscription maintenance failed:", error);

    return NextResponse.json(
      { error: "Subscription maintenance failed." },
      { status: 500 },
    );
  }
}
