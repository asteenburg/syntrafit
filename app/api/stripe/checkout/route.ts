import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

export async function POST() {
  let lockTimestamp: string | null = null;
  let userId: string | null = null;
  let createdSessionId: string | null = null;

  try {
    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe secret key is not configured." },
        { status: 500 },
      );
    }

    const appUrl = process.env.APP_URL;

    if (!appUrl) {
      return NextResponse.json(
        { error: "Application URL is not configured." },
        { status: 500 },
      );
    }

    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "You must be signed in to continue." },
        { status: 401 },
      );
    }

    userId = user.id;

    const priceId = process.env.STRIPE_VERIFIED_PRICE_ID;

    if (!priceId) {
      return NextResponse.json(
        { error: "Stripe price configuration is missing." },
        { status: 500 },
      );
    }

    const admin = createAdminClient();

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select(
        "stripe_subscription_id, subscription_checkout_session_id, subscription_checkout_started_at",
      )
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      throw new Error("Unable to retrieve subscription profile.");
    }

    if (profile.stripe_subscription_id) {
      const existingSubscription = await stripe.subscriptions.retrieve(
        profile.stripe_subscription_id,
      );

      if (
        existingSubscription.status !== "canceled" &&
        existingSubscription.status !== "incomplete_expired"
      ) {
        return NextResponse.json(
          {
            error:
              "An existing subscription is already associated with this account.",
          },
          { status: 409 },
        );
      }
    }

    if (profile.subscription_checkout_session_id) {
      const existingSession = await stripe.checkout.sessions.retrieve(
        profile.subscription_checkout_session_id,
      );

      if (existingSession.status === "open" && existingSession.url) {
        return NextResponse.json({ url: existingSession.url });
      }

      if (existingSession.status === "complete") {
        return NextResponse.json(
          {
            error:
              "Your checkout has already been completed. Please wait for subscription confirmation.",
          },
          { status: 409 },
        );
      }

      await admin
        .from("profiles")
        .update({
          subscription_checkout_session_id: null,
          subscription_checkout_started_at: null,
        })
        .eq("id", user.id)
        .eq("subscription_checkout_session_id", existingSession.id);
    }

    const now = new Date();
    lockTimestamp = now.toISOString();

    const staleBefore = new Date(now.getTime() - 5 * 60 * 1000).toISOString();

    const { data: lock, error: lockError } = await admin
      .from("profiles")
      .update({
        subscription_checkout_started_at: lockTimestamp,
      })
      .eq("id", user.id)
      .or(
        `subscription_checkout_started_at.is.null,subscription_checkout_started_at.lt.${staleBefore}`,
      )
      .select("id")
      .maybeSingle();

    if (lockError) {
      throw lockError;
    }

    if (!lock) {
      return NextResponse.json(
        {
          error:
            "A checkout is already being started. Please try again shortly.",
        },
        { status: 409 },
      );
    }

    const session = await stripe.checkout.sessions.create(
      {
        mode: "subscription",
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        client_reference_id: user.id,
        customer_email: user.email ?? undefined,
        metadata: {
          supabase_user_id: user.id,
        },
        subscription_data: {
          metadata: {
            supabase_user_id: user.id,
          },
        },
        success_url: `${appUrl}/subscription?checkout=success`,
        cancel_url: `${appUrl}/subscription?checkout=cancelled`,
      },
      {
        idempotencyKey: `verified-subscription-${user.id}-${lockTimestamp}`,
      },
    );

    createdSessionId = session.id;

    if (!session.url) {
      throw new Error("Stripe did not return a checkout URL.");
    }

    const { error: saveError } = await admin
      .from("profiles")
      .update({
        subscription_checkout_session_id: session.id,
      })
      .eq("id", user.id)
      .eq("subscription_checkout_started_at", lockTimestamp);

    if (saveError) {
      throw saveError;
    }

    return NextResponse.json({
      url: session.url,
    });
  } catch (error) {
    console.error("Stripe checkout error:", error);

    if (stripe && createdSessionId) {
      try {
        const session =
          await stripe.checkout.sessions.retrieve(createdSessionId);

        if (session.status === "open") {
          await stripe.checkout.sessions.expire(createdSessionId);
        }
      } catch (cleanupError) {
        console.error(
          "Unable to expire failed checkout session:",
          cleanupError,
        );
      }
    }

    if (userId && lockTimestamp) {
      try {
        const admin = createAdminClient();

        const { error: cleanupError } = await admin
          .from("profiles")
          .update({
            subscription_checkout_session_id: null,
            subscription_checkout_started_at: null,
          })
          .eq("id", userId)
          .eq("subscription_checkout_started_at", lockTimestamp);

        if (cleanupError) {
          console.error("Unable to release checkout lock:", cleanupError);
        }
      } catch (cleanupError) {
        console.error("Checkout lock cleanup failed:", cleanupError);
      }
    }

    return NextResponse.json(
      { error: "Unable to start checkout." },
      { status: 500 },
    );
  }
}
