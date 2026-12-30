import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendSubscriptionEmail } from "@/lib/email/subscription";

export const runtime = "nodejs";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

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

    // CHECK WHETHER THIS EVENT HAS ALREADY BEEN RECEIVED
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

      // EVENT EXISTS: CHECK ITS CURRENT STATUS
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

      const staleBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();

      // CLAIM THE EVENT ONLY IF ITS PREVIOUS TOKEN STILL MATCHES.
      // This prevents simultaneous retries from claiming the same event.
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
          existingEvent.processing_started_at &&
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

    // PROCESS STRIPE EVENT
    switch (event.type) {
      case "identity.verification_session.verified": {
        const session = event.data.object;
        const userId =
          session.metadata?.supabase_user_id || session.client_reference_id;

        if (!userId) {
          throw new Error("Verified Identity session is missing its user ID.");
        }

        const { data, error } = await supabase
          .from("profiles")
          .update({
            verification_status: "verified",
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("identity_verification_session_id", session.id)
          .select("id")
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          throw new Error(
            `No matching profile found for verified Identity session ${session.id}.`,
          );
        }

        break;
      }

      case "identity.verification_session.requires_input": {
        const session = event.data.object;
        const userId =
          session.metadata?.supabase_user_id || session.client_reference_id;

        if (!userId) {
          throw new Error("Identity session is missing its user ID.");
        }

        const { data, error } = await supabase
          .from("profiles")
          .update({
            verification_status: "requires_input",
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("identity_verification_session_id", session.id)
          .neq("verification_status", "verified")
          .select("id")
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          throw new Error(
            `No matching profile found for Identity session ${session.id}.`,
          );
        }

        break;
      }

      case "identity.verification_session.canceled": {
        const session = event.data.object;
        const userId =
          session.metadata?.supabase_user_id || session.client_reference_id;

        if (!userId) {
          throw new Error("Canceled Identity session is missing its user ID.");
        }

        const { data, error } = await supabase
          .from("profiles")
          .update({
            verification_status: "unverified",
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("identity_verification_session_id", session.id)
          .neq("verification_status", "unverified")
          .select("id")
          .maybeSingle();

        break;
      }

      case "checkout.session.completed": {
        const session = event.data.object;

        // ONE-TIME IDENTITY VERIFICATION PAYMENT
        if (
          session.mode === "payment" &&
          session.metadata?.payment_purpose === "identity_verification_fee"
        ) {
          if (session.payment_status !== "paid") break;

          const userId = session.metadata.supabase_user_id;
          if (!userId) break;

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

        // SUBSCRIPTION CHECKOUT
        if (
          session.mode !== "subscription" ||
          typeof session.subscription !== "string"
        ) {
          break;
        }

        const userId = session.metadata?.supabase_user_id;
        if (!userId) break;

        const subscription = await stripe.subscriptions.retrieve(
          session.subscription,
        );

        const { data, error } = await supabase
          .from("profiles")
          .update({
            stripe_customer_id:
              typeof session.customer === "string" ? session.customer : null,
            stripe_subscription_id: subscription.id,
            stripe_price_id: subscription.items.data[0]?.price.id ?? null,
            subscription_status: normalizeSubscriptionStatus(
              subscription.status,
            ),
            subscription_current_period_end: subscription.items.data[0]
              ? new Date(
                  subscription.items.data[0].current_period_end * 1000,
                ).toISOString()
              : null,
            subscription_cancel_at_period_end:
              subscription.cancel_at_period_end ?? false,
            subscription_grace_period_started_at:
              subscription.status === "past_due"
                ? new Date().toISOString()
                : null,
            subscription_checkout_session_id: null,
            subscription_checkout_started_at: null,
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
          throw new Error(
            `Checkout session ${session.id} does not match the user's pending or current subscription.`,
          );
        }

        break;
      }

      case "checkout.session.expired": {
        const session = event.data.object;

        if (session.mode === "payment") {
          if (
            session.metadata?.payment_purpose !== "identity_verification_fee"
          ) {
            break;
          }

          const userId = session.metadata.supabase_user_id;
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
          const userId = session.metadata?.supabase_user_id;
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

      case "customer.subscription.created": {
        const eventSubscription = event.data.object;
        const subscription = await stripe.subscriptions.retrieve(
          eventSubscription.id,
        );

        const userId = subscription.metadata?.supabase_user_id;
        if (!userId) break;

        const { error } = await supabase
          .from("profiles")
          .update({
            stripe_customer_id:
              typeof subscription.customer === "string"
                ? subscription.customer
                : null,
            stripe_subscription_id: subscription.id,
            stripe_price_id: subscription.items.data[0]?.price.id ?? null,
            subscription_status: normalizeSubscriptionStatus(
              subscription.status,
            ),
            subscription_current_period_end: subscription.items.data[0]
              ? new Date(
                  subscription.items.data[0].current_period_end * 1000,
                ).toISOString()
              : null,
            subscription_cancel_at_period_end:
              subscription.cancel_at_period_end ?? false,
            subscription_grace_period_started_at:
              subscription.status === "past_due"
                ? new Date().toISOString()
                : null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .or(
            `stripe_subscription_id.is.null,stripe_subscription_id.eq.${subscription.id}`,
          );

        if (error) throw error;

        break;
      }

      case "customer.subscription.updated": {
        const eventSubscription = event.data.object;
        const subscription = await stripe.subscriptions.retrieve(
          eventSubscription.id,
        );

        const userId = subscription.metadata?.supabase_user_id;
        if (!userId) break;

        const { error } = await supabase
          .from("profiles")
          .update({
            stripe_customer_id:
              typeof subscription.customer === "string"
                ? subscription.customer
                : null,
            stripe_subscription_id: subscription.id,
            stripe_price_id: subscription.items.data[0]?.price.id ?? null,
            subscription_status: normalizeSubscriptionStatus(
              subscription.status,
            ),
            subscription_current_period_end: subscription.items.data[0]
              ? new Date(
                  subscription.items.data[0].current_period_end * 1000,
                ).toISOString()
              : null,
            subscription_cancel_at_period_end:
              subscription.cancel_at_period_end ?? false,
            ...(subscription.pause_collection
              ? {
                  subscription_is_paused: true,
                  subscription_paused_until: subscription.pause_collection
                    .resumes_at
                    ? new Date(
                        subscription.pause_collection.resumes_at * 1000,
                      ).toISOString()
                    : null,
                }
              : {}),
            ...(subscription.status === "active"
              ? {
                  subscription_grace_period_started_at: null,
                  subscription_access_revoked_at: null,
                }
              : {}),
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("stripe_subscription_id", subscription.id);

        if (error) throw error;

        if (
          subscription.cancel_at_period_end &&
          subscription.items.data[0]?.current_period_end
        ) {
          const periodEnd = new Date(
            subscription.items.data[0].current_period_end * 1000,
          ).toISOString();

          await sendSubscriptionEmail({
            userId,
            notificationType: "subscription_cancelled",
            dedupeKey: `subscription-cancelled:${periodEnd}`,
            subject: "Your SyntraFit Verified subscription has been cancelled",
            heading: "Subscription cancellation confirmed",
            message: `Your SyntraFit Verified subscription is set to end on ${new Intl.DateTimeFormat(
              "en-CA",
              {
                timeZone: "America/Toronto",
                year: "numeric",
                month: "long",
                day: "numeric",
              },
            ).format(
              new Date(periodEnd),
            )}. Your Verified subscription access will remain available until that date.`,
          });
        }

        break;
      }

      case "subscription_schedule.updated": {
        const eventSchedule = event.data.object;
        const schedule = await stripe.subscriptionSchedules.retrieve(
          eventSchedule.id,
        );

        const subscriptionId =
          typeof schedule.subscription === "string"
            ? schedule.subscription
            : (schedule.subscription?.id ?? schedule.released_subscription);

        if (!subscriptionId) break;

        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);
        if (
          subscription.status !== "past_due" &&
          subscription.status !== "unpaid"
        ) {
          break;
        }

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

      case "customer.subscription.deleted": {
        const subscription = event.data.object;
        const userId = subscription.metadata?.supabase_user_id;

        if (!userId) break;

        const { error } = await supabase
          .from("profiles")
          .update({
            stripe_price_id: null,
            subscription_status: "canceled",
            subscription_current_period_end: subscription.items.data[0]
              ? new Date(
                  subscription.items.data[0].current_period_end * 1000,
                ).toISOString()
              : null,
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

      case "invoice.paid": {
        const invoice = event.data.object;

        const subscriptionDetails =
          invoice.parent?.type === "subscription_details"
            ? invoice.parent.subscription_details
            : null;

        const subscriptionReference = subscriptionDetails?.subscription ?? null;

        const subscriptionId =
          typeof subscriptionReference === "string"
            ? subscriptionReference
            : subscriptionReference?.id;

        if (!subscriptionId) break;

        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        const { error } = await supabase
          .from("profiles")
          .update({
            subscription_status: normalizeSubscriptionStatus(
              subscription.status,
            ),
            subscription_grace_period_started_at: null,
            subscription_access_revoked_at: null,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subscriptionId);

        if (error) throw error;

        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object;

        const subscriptionDetails =
          invoice.parent?.type === "subscription_details"
            ? invoice.parent.subscription_details
            : null;

        const subscriptionReference = subscriptionDetails?.subscription ?? null;

        const subscriptionId =
          typeof subscriptionReference === "string"
            ? subscriptionReference
            : subscriptionReference?.id;

        if (!subscriptionId) break;

        const subscription =
          await stripe.subscriptions.retrieve(subscriptionId);

        const { data: existingProfile, error: profileLookupError } =
          await supabase
            .from("profiles")
            .select("id, subscription_grace_period_started_at")
            .eq("stripe_subscription_id", subscriptionId)
            .maybeSingle();

        if (profileLookupError) throw profileLookupError;

        const { error } = await supabase
          .from("profiles")
          .update({
            subscription_status: normalizeSubscriptionStatus(
              subscription.status,
            ),
            subscription_grace_period_started_at:
              existingProfile?.subscription_grace_period_started_at ??
              new Date().toISOString(),
          })
          .eq("stripe_subscription_id", subscriptionId);

        if (error) throw error;

        if (existingProfile?.id) {
          await sendSubscriptionEmail({
            userId: existingProfile.id,
            notificationType: "payment_failed",
            dedupeKey: `payment-failed:${invoice.id}`,
            subject: "Payment failed: your SyntraFit Verified subscription",
            heading: "We couldn't process your payment",
            message:
              "Your SyntraFit Verified subscription payment was unsuccessful. Your seven-day grace period has started. Please update your payment method in your account settings to avoid losing your Verified subscription access.",
          });
        }

        break;
      }
    }

    // MARK EVENT AS SUCCESSFULLY PROCESSED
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

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 400 },
    );
  }
}
