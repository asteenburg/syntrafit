import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendSubscriptionEmail } from "@/lib/email/subscription";

export const runtime = "nodejs";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

const STALE_PROCESSING_MS = 5 * 60 * 1000;

function normalizeSubscriptionStatus(status: string) {
  const allowedStatuses = [
    "active",
    "past_due",
    "canceled",
    "unpaid",
    "incomplete",
  ] as const;

  return allowedStatuses.includes(status as (typeof allowedStatuses)[number])
    ? (status as (typeof allowedStatuses)[number])
    : "inactive";
}

function getStripeObjectId(
  value: string | { id: string } | null | undefined,
): string | null {
  if (typeof value === "string") return value;
  return value?.id ?? null;
}

function resolveUserId(
  metadataUserId: string | null | undefined,
  clientReferenceId: string | null | undefined,
) {
  if (
    metadataUserId &&
    clientReferenceId &&
    metadataUserId !== clientReferenceId
  ) {
    throw new Error("Stripe user metadata does not match client reference.");
  }

  return metadataUserId || clientReferenceId || null;
}

function getSubscriptionPeriodEnd(subscription: Stripe.Subscription) {
  const periodEnd = subscription.items.data[0]?.current_period_end;

  return periodEnd ? new Date(periodEnd * 1000).toISOString() : null;
}

function getTorontoDateLabel(date: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(date));
}

export async function POST(request: Request) {
  let supabase: ReturnType<typeof createAdminClient> | null = null;
  let eventId: string | null = null;
  let processingToken: string | null = null;

  try {
    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe is not configured." },
        { status: 500 },
      );
    }

    const webhookSecrets = [
      process.env.STRIPE_WEBHOOK_SECRET_LIVE,
      process.env.STRIPE_WEBHOOK_SECRET_TEST,
      process.env.STRIPE_WEBHOOK_SECRET,
    ].filter((secret): secret is string => Boolean(secret));

    if (webhookSecrets.length === 0) {
      return NextResponse.json(
        { error: "No Stripe webhook secrets are configured." },
        { status: 500 },
      );
    }

    const signature = request.headers.get("stripe-signature");

    if (!signature) {
      return NextResponse.json(
        { error: "Missing Stripe signature." },
        { status: 400 },
      );
    }

    const rawBody = await request.text();
    let event: Stripe.Event | null = null;

    for (const secret of webhookSecrets) {
      try {
        event = stripe.webhooks.constructEvent(rawBody, signature, secret);
        break;
      } catch {
        // Try the next configured signing secret.
      }
    }

    if (!event) {
      return NextResponse.json(
        { error: "Invalid Stripe webhook signature." },
        { status: 400 },
      );
    }

    eventId = event.id;
    supabase = createAdminClient();
    processingToken = randomUUID();

    // REGISTER THE EVENT OR SAFELY CLAIM AN EXISTING RETRY.
    const { error: insertError } = await supabase
      .from("stripe_webhook_events")
      .insert({
        event_id: event.id,
        event_type: event.type,
        status: "processing",
        processing_token: processingToken,
      });

    if (insertError) {
      if (insertError.code !== "23505") {
        throw insertError;
      }

      const { data: existingEvent, error: lookupError } = await supabase
        .from("stripe_webhook_events")
        .select("status, processing_started_at, processing_token")
        .eq("event_id", event.id)
        .single();

      if (lookupError || !existingEvent) {
        throw lookupError ?? new Error("Unable to check webhook event.");
      }

      if (existingEvent.status === "processed") {
        return NextResponse.json({
          received: true,
          duplicate: true,
        });
      }

      const staleBefore = new Date(
        Date.now() - STALE_PROCESSING_MS,
      ).toISOString();

      let claimQuery = supabase
        .from("stripe_webhook_events")
        .update({
          status: "processing",
          processing_started_at: new Date().toISOString(),
          processing_token: processingToken,
          processed_at: null,
          last_error: null,
        })
        .eq("event_id", event.id);

      if (existingEvent.processing_token) {
        claimQuery = claimQuery.eq(
          "processing_token",
          existingEvent.processing_token,
        );
      } else {
        claimQuery = claimQuery.is("processing_token", null);
      }

      if (existingEvent.status === "failed") {
        claimQuery = claimQuery.eq("status", "failed");
      } else if (existingEvent.status === "processing") {
        if (
          !existingEvent.processing_started_at ||
          existingEvent.processing_started_at >= staleBefore
        ) {
          return NextResponse.json(
            { error: "This event is already being processed." },
            { status: 409 },
          );
        }

        claimQuery = claimQuery
          .eq("status", "processing")
          .lt("processing_started_at", staleBefore);
      } else {
        return NextResponse.json(
          { error: "Unexpected webhook event status." },
          { status: 409 },
        );
      }

      const { data: claimedEvent, error: claimError } = await claimQuery
        .select("event_id")
        .maybeSingle();

      if (claimError) throw claimError;

      if (!claimedEvent) {
        return NextResponse.json(
          { error: "This event is already being processed." },
          { status: 409 },
        );
      }
    }

    // PROCESS VERIFIED STRIPE EVENTS.
    switch (event.type) {
      // IDENTITY VERIFICATION SUCCESS.
      case "identity.verification_session.verified": {
        const session = event.data.object;
        const userId = resolveUserId(
          session.metadata?.supabase_user_id,
          session.client_reference_id,
        );

        if (!userId) {
          throw new Error("Verified Identity session is missing its user ID.");
        }

        const { error } = await supabase
          .from("profiles")
          .update({
            verification_status: "verified",
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("identity_verification_session_id", session.id);

        if (error) throw error;

        // No matching row means this is an outdated session.
        break;
      }

      // IDENTITY VERIFICATION REQUIRES MORE INFORMATION.
      case "identity.verification_session.requires_input": {
        const session = event.data.object;
        const userId = resolveUserId(
          session.metadata?.supabase_user_id,
          session.client_reference_id,
        );

        if (!userId) {
          throw new Error("Identity session is missing its user ID.");
        }

        const { error } = await supabase
          .from("profiles")
          .update({
            verification_status: "requires_input",
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("identity_verification_session_id", session.id)
          .neq("verification_status", "verified");

        if (error) throw error;

        // A verified account or replaced session is intentionally unchanged.
        break;
      }

      // IDENTITY VERIFICATION CANCELED.
      case "identity.verification_session.canceled": {
        const session = event.data.object;
        const userId = resolveUserId(
          session.metadata?.supabase_user_id,
          session.client_reference_id,
        );

        if (!userId) {
          throw new Error("Canceled Identity session is missing its user ID.");
        }

        const { error } = await supabase
          .from("profiles")
          .update({
            verification_status: "unverified",
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("identity_verification_session_id", session.id)
          .neq("verification_status", "verified");

        if (error) throw error;

        // Never downgrade a verified account.
        break;
      }

      // CHECKOUT COMPLETED.
      case "checkout.session.completed": {
        const session = event.data.object;

        // ONE-TIME IDENTITY VERIFICATION PAYMENT.
        if (
          session.mode === "payment" &&
          session.metadata?.payment_purpose === "identity_verification_fee"
        ) {
          if (
            session.payment_status !== "paid" ||
            session.amount_total !== 200 ||
            session.currency !== "cad"
          ) {
            throw new Error("Identity payment amount or currency is invalid.");
          }

          const userId = resolveUserId(
            session.metadata.supabase_user_id,
            session.client_reference_id,
          );

          if (!userId) {
            throw new Error("Identity payment is missing its user ID.");
          }

          const { error } = await supabase
            .from("profiles")
            .update({
              identity_verification_paid: true,
              identity_verification_payment_session_id: null,
              identity_verification_payment_started_at: null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", userId)
            .eq("identity_verification_payment_session_id", session.id);

          if (error) throw error;

          break;
        }

        // SUBSCRIPTION CHECKOUT.
        if (session.mode !== "subscription") break;

        const userId = resolveUserId(
          session.metadata?.supabase_user_id,
          session.client_reference_id,
        );

        if (!userId) {
          throw new Error("Subscription Checkout is missing its user ID.");
        }

        const subscriptionId = getStripeObjectId(session.subscription);
        const customerId = getStripeObjectId(session.customer);

        if (!subscriptionId || !customerId) {
          throw new Error(
            "Completed subscription Checkout is missing its subscription or customer.",
          );
        }

        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        if (subscription.metadata?.supabase_user_id !== userId) {
          throw new Error(
            "Checkout user does not match subscription metadata.",
          );
        }

        if (getStripeObjectId(subscription.customer) !== customerId) {
          throw new Error(
            "Checkout customer does not match subscription customer.",
          );
        }

        const { data, error } = await supabase
          .from("profiles")
          .update({
            stripe_customer_id: customerId,
            stripe_subscription_id: subscription.id,
            stripe_price_id: subscription.items.data[0]?.price.id ?? null,
            subscription_status: normalizeSubscriptionStatus(
              subscription.status,
            ),
            subscription_current_period_end:
              getSubscriptionPeriodEnd(subscription),
            subscription_cancel_at_period_end:
              subscription.cancel_at_period_end ?? false,
            subscription_grace_period_started_at:
              subscription.status === "past_due" ||
              subscription.status === "unpaid"
                ? new Date().toISOString()
                : null,
            subscription_is_paused: Boolean(subscription.pause_collection),
            subscription_paused_until: subscription.pause_collection?.resumes_at
              ? new Date(
                  subscription.pause_collection.resumes_at * 1000,
                ).toISOString()
              : null,
            subscription_checkout_session_id: null,
            subscription_checkout_started_at: null,
            ...(subscription.status === "active"
              ? { subscription_access_revoked_at: null }
              : {}),
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .or(
            `subscription_checkout_session_id.eq.${session.id},stripe_subscription_id.eq.${subscription.id}`,
          )
          .select("id")
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          // An older Checkout event must not replace a newer subscription.
          console.warn(
            `Ignored stale subscription Checkout session ${session.id}.`,
          );
        }

        break;
      }

      // CHECKOUT EXPIRED.
      case "checkout.session.expired": {
        const session = event.data.object;

        if (session.mode === "payment") {
          if (
            session.metadata?.payment_purpose !== "identity_verification_fee"
          ) {
            break;
          }

          const userId = resolveUserId(
            session.metadata.supabase_user_id,
            session.client_reference_id,
          );

          if (!userId) break;

          const { error } = await supabase
            .from("profiles")
            .update({
              identity_verification_payment_session_id: null,
              identity_verification_payment_started_at: null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", userId)
            .eq("identity_verification_payment_session_id", session.id);

          if (error) throw error;

          break;
        }

        if (session.mode === "subscription") {
          const userId = resolveUserId(
            session.metadata?.supabase_user_id,
            session.client_reference_id,
          );

          if (!userId) break;

          const { error } = await supabase
            .from("profiles")
            .update({
              subscription_checkout_session_id: null,
              subscription_checkout_started_at: null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", userId)
            .eq("subscription_checkout_session_id", session.id);

          if (error) throw error;
        }

        break;
      }

      // SUBSCRIPTION CREATED.
      case "customer.subscription.created": {
        const eventSubscription = event.data.object;
        const subscription = await stripe.subscriptions.retrieve(
          eventSubscription.id,
        );

        const userId = subscription.metadata?.supabase_user_id;
        const customerId = getStripeObjectId(subscription.customer);

        if (!userId || !customerId) break;

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("stripe_subscription_id, stripe_customer_id")
          .eq("id", userId)
          .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) break;

        if (
          profile.stripe_subscription_id &&
          profile.stripe_subscription_id !== subscription.id
        ) {
          break;
        }

        if (
          profile.stripe_customer_id &&
          profile.stripe_customer_id !== customerId
        ) {
          break;
        }

        const { error } = await supabase
          .from("profiles")
          .update({
            stripe_customer_id: customerId,
            stripe_subscription_id: subscription.id,
            stripe_price_id: subscription.items.data[0]?.price.id ?? null,
            subscription_status: normalizeSubscriptionStatus(
              subscription.status,
            ),
            subscription_current_period_end:
              getSubscriptionPeriodEnd(subscription),
            subscription_cancel_at_period_end:
              subscription.cancel_at_period_end ?? false,
            subscription_grace_period_started_at:
              subscription.status === "past_due" ||
              subscription.status === "unpaid"
                ? new Date().toISOString()
                : null,
            subscription_is_paused: Boolean(subscription.pause_collection),
            subscription_paused_until: subscription.pause_collection?.resumes_at
              ? new Date(
                  subscription.pause_collection.resumes_at * 1000,
                ).toISOString()
              : null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .or(
            `stripe_subscription_id.is.null,stripe_subscription_id.eq.${subscription.id}`,
          )
          .or(`stripe_customer_id.is.null,stripe_customer_id.eq.${customerId}`);

        if (error) throw error;

        break;
      }

      // SUBSCRIPTION UPDATED.
      case "customer.subscription.updated": {
        const eventSubscription = event.data.object;
        const subscription = await stripe.subscriptions.retrieve(
          eventSubscription.id,
        );

        const userId = subscription.metadata?.supabase_user_id;
        const customerId = getStripeObjectId(subscription.customer);

        if (!userId || !customerId) break;

        const { data, error } = await supabase
          .from("profiles")
          .update({
            stripe_customer_id: customerId,
            stripe_price_id: subscription.items.data[0]?.price.id ?? null,
            subscription_status: normalizeSubscriptionStatus(
              subscription.status,
            ),
            subscription_current_period_end:
              getSubscriptionPeriodEnd(subscription),
            subscription_cancel_at_period_end:
              subscription.cancel_at_period_end ?? false,
            subscription_is_paused: Boolean(subscription.pause_collection),
            subscription_paused_until: subscription.pause_collection?.resumes_at
              ? new Date(
                  subscription.pause_collection.resumes_at * 1000,
                ).toISOString()
              : null,
            ...(["active"].includes(subscription.status)
              ? {
                  subscription_grace_period_started_at: null,
                  subscription_access_revoked_at: null,
                }
              : {}),
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("stripe_subscription_id", subscription.id)
          .select("id")
          .maybeSingle();

        if (error) throw error;

        // Do not send an email for an outdated or replaced subscription.
        if (
          data &&
          subscription.cancel_at_period_end &&
          subscription.items.data[0]?.current_period_end
        ) {
          const periodEnd = getSubscriptionPeriodEnd(subscription);

          if (periodEnd) {
            await sendSubscriptionEmail({
              userId,
              notificationType: "subscription_cancelled",
              dedupeKey: `subscription-cancelled:${periodEnd}`,
              subject:
                "Your Rep Almanac Verified subscription has been cancelled",
              heading: "Subscription cancellation confirmed",
              message: `Your Rep Almanac Verified subscription is set to end on ${getTorontoDateLabel(
                periodEnd,
              )}. Your Verified subscription access will remain available until that date.`,
            });
          }
        }

        break;
      }

      // SUBSCRIPTION SCHEDULE UPDATED.
      case "subscription_schedule.updated": {
        const eventSchedule = event.data.object;

        const schedule = await stripe.subscriptionSchedules.retrieve(
          eventSchedule.id,
        );

        const subscriptionId =
          getStripeObjectId(schedule.subscription) ??
          getStripeObjectId(schedule.released_subscription);

        if (!subscriptionId) break;

        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        const userId = subscription.metadata?.supabase_user_id;

        if (!userId) break;

        const pauseSchedule =
          schedule.pause_schedules[schedule.pause_schedules.length - 1] ?? null;

        const pauseStatus = pauseSchedule?.pause.status.type;
        const resumeStatus = pauseSchedule?.resume?.status.type;
        const resumeCompleted = resumeStatus === "succeeded";

        const hasPauseSchedule =
          schedule.status === "active" &&
          (pauseStatus === "scheduled" || pauseStatus === "succeeded") &&
          !resumeCompleted;

        const isPaused = hasPauseSchedule && pauseStatus === "succeeded";

        const { error } = await supabase
          .from("profiles")
          .update({
            subscription_pause_at: hasPauseSchedule
              ? new Date(pauseSchedule.pause.pause_at * 1000).toISOString()
              : null,
            subscription_is_paused: isPaused,
            subscription_paused_until:
              hasPauseSchedule && pauseSchedule.resume
                ? new Date(pauseSchedule.resume.resume_at * 1000).toISOString()
                : null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("stripe_subscription_id", subscription.id);

        if (error) throw error;

        break;
      }

      // SUBSCRIPTION DELETED.
      case "customer.subscription.deleted": {
        const subscription = event.data.object;
        const userId = subscription.metadata?.supabase_user_id;

        if (!userId) break;

        const { error } = await supabase
          .from("profiles")
          .update({
            stripe_price_id: null,
            subscription_status: "canceled",
            subscription_current_period_end:
              getSubscriptionPeriodEnd(subscription),
            subscription_cancel_at_period_end: false,
            subscription_is_paused: false,
            subscription_paused_until: null,
            subscription_pause_at: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("stripe_subscription_id", subscription.id);

        if (error) throw error;

        break;
      }

      // INVOICE PAID.
      case "invoice.paid": {
        const invoice = event.data.object;

        const subscriptionDetails =
          invoice.parent?.type === "subscription_details"
            ? invoice.parent.subscription_details
            : null;

        const subscriptionId = getStripeObjectId(
          subscriptionDetails?.subscription,
        );

        if (!subscriptionId) break;

        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        const userId = subscription.metadata?.supabase_user_id;

        if (!userId) break;

        const update: Record<string, unknown> = {
          subscription_status: normalizeSubscriptionStatus(subscription.status),
          updated_at: new Date().toISOString(),
        };

        // Only a currently active subscription has recovered.
        if (subscription.status === "active") {
          update.subscription_grace_period_started_at = null;
          update.subscription_access_revoked_at = null;
        }

        const { error } = await supabase
          .from("profiles")
          .update(update)
          .eq("id", userId)
          .eq("stripe_subscription_id", subscriptionId);

        if (error) throw error;

        break;
      }

      // INVOICE PAYMENT FAILED.
      case "invoice.payment_failed": {
        const invoice = event.data.object;

        const subscriptionDetails =
          invoice.parent?.type === "subscription_details"
            ? invoice.parent.subscription_details
            : null;

        const subscriptionId = getStripeObjectId(
          subscriptionDetails?.subscription,
        );

        if (!subscriptionId) break;

        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        // A delayed failure event must not restart grace after recovery.
        if (
          subscription.status !== "past_due" &&
          subscription.status !== "unpaid"
        ) {
          break;
        }

        const userId = subscription.metadata?.supabase_user_id;

        if (!userId) break;

        const { data: existingProfile, error: profileLookupError } =
          await supabase
            .from("profiles")
            .select("id, subscription_grace_period_started_at")
            .eq("id", userId)
            .eq("stripe_subscription_id", subscriptionId)
            .maybeSingle();

        if (profileLookupError) throw profileLookupError;

        if (!existingProfile) break;

        const { data: updatedProfile, error } = await supabase
          .from("profiles")
          .update({
            subscription_status: normalizeSubscriptionStatus(
              subscription.status,
            ),
            subscription_grace_period_started_at:
              existingProfile.subscription_grace_period_started_at ??
              new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingProfile.id)
          .eq("stripe_subscription_id", subscriptionId)
          .select("id")
          .maybeSingle();

        if (error) throw error;

        if (updatedProfile) {
          await sendSubscriptionEmail({
            userId: existingProfile.id,
            notificationType: "payment_failed",
            dedupeKey: `payment-failed:${invoice.id}`,
            subject: "Payment failed: your Rep Almanac Verified subscription",
            heading: "We couldn't process your payment",
            message:
              "Your Rep Almanac Verified subscription payment was unsuccessful. Your seven-day grace period has started. Please update your payment method in your account settings to avoid losing your Verified subscription access.",
          });
        }

        break;
      }
    }

    // MARK EVENT AS SUCCESSFULLY PROCESSED.
    const { data: completedEvent, error: completionError } = await supabase
      .from("stripe_webhook_events")
      .update({
        status: "processed",
        processed_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("event_id", event.id)
      .eq("processing_token", processingToken)
      .select("event_id")
      .maybeSingle();

    if (completionError) throw completionError;

    if (!completedEvent) {
      return NextResponse.json(
        { error: "Webhook processing ownership was lost." },
        { status: 409 },
      );
    }

    return NextResponse.json({
      received: true,
      event: event.type,
    });
  } catch (error) {
    console.error("Stripe webhook error:", error);

    if (supabase && eventId && processingToken) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";

      const { error: trackingError } = await supabase
        .from("stripe_webhook_events")
        .update({
          status: "failed",
          last_error: errorMessage.slice(0, 1000),
        })
        .eq("event_id", eventId)
        .eq("processing_token", processingToken);

      if (trackingError) {
        console.error("Webhook tracking error:", trackingError);
      }
    }

    // Stripe retries webhook deliveries after server errors.
    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 },
    );
  }
}
