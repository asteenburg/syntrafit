import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

export async function POST() {
  let userId: string | null = null;
  let lockTimestamp: string | null = null;

  try {
    if (!stripe) {
      return NextResponse.json(
        { error: "Stripe is not configured." },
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

    const priceId = process.env.STRIPE_IDENTITY_PRICE_ID;
    if (!priceId) {
      return NextResponse.json(
        { error: "Identity verification price is not configured." },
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

    const admin = createAdminClient();

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select(
        "identity_verification_paid, verification_status, identity_verification_payment_session_id, identity_verification_payment_started_at",
      )
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Unable to load your profile." },
        { status: 500 },
      );
    }

    if (profile.verification_status === "verified") {
      return NextResponse.json(
        { error: "Your identity is already verified." },
        { status: 400 },
      );
    }

    if (profile.identity_verification_paid) {
      return NextResponse.json({
        alreadyPaid: true,
        message: "Your identity verification fee has already been paid.",
      });
    }

    // Reuse an existing open Checkout session.
    if (profile.identity_verification_payment_session_id) {
      const existingSession = await stripe.checkout.sessions.retrieve(
        profile.identity_verification_payment_session_id,
      );

      if (existingSession.status === "open" && existingSession.url) {
        return NextResponse.json({ url: existingSession.url });
      }

      if (existingSession.payment_status === "paid") {
        return NextResponse.json(
          {
            error: "Your payment is being confirmed. Please refresh shortly.",
          },
          { status: 409 },
        );
      }
    }

    // Claim a short-lived lock to prevent concurrent session creation.
    const now = new Date();
    const staleBefore = new Date(now.getTime() - 5 * 60 * 1000);
    lockTimestamp = now.toISOString();

    const { data: claimedProfile, error: claimError } = await admin
      .from("profiles")
      .update({
        identity_verification_payment_started_at: lockTimestamp,
      })
      .eq("id", user.id)
      .or(
        `identity_verification_payment_started_at.is.null,identity_verification_payment_started_at.lt.${staleBefore.toISOString()}`,
      )
      .select("id")
      .maybeSingle();

    if (claimError) {
      throw claimError;
    }

    if (!claimedProfile) {
      return NextResponse.json(
        {
          error:
            "A payment session is already being created. Please try again shortly.",
        },
        { status: 409 },
      );
    }

    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        line_items: [{ price: priceId, quantity: 1 }],
        client_reference_id: user.id,
        customer_email: user.email,
        metadata: {
          supabase_user_id: user.id,
          payment_purpose: "identity_verification_fee",
        },
        payment_intent_data: {
          metadata: {
            supabase_user_id: user.id,
            payment_purpose: "identity_verification_fee",
          },
        },
        success_url: `${appUrl}/subscription?identity_payment=success`,
        cancel_url: `${appUrl}/subscription?identity_payment=cancelled`,
      },
      {
        idempotencyKey: `identity-verification-${user.id}-${lockTimestamp}`,
      },
    );

    if (!session.url) {
      throw new Error("Stripe did not return a checkout URL.");
    }

    const { error: saveError } = await admin
      .from("profiles")
      .update({
        identity_verification_payment_session_id: session.id,
      })
      .eq("id", user.id)
      .eq("identity_verification_payment_started_at", lockTimestamp);

    if (saveError) {
      throw saveError;
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Identity payment checkout error:", error);

    if (userId && lockTimestamp) {
      try {
        const admin = createAdminClient();

        await admin
          .from("profiles")
          .update({
            identity_verification_payment_started_at: null,
          })
          .eq("id", userId)
          .eq("identity_verification_payment_started_at", lockTimestamp);
      } catch (cleanupError) {
        console.error("Identity payment lock cleanup error:", cleanupError);
      }
    }

    return NextResponse.json(
      { error: "Unable to start identity verification payment." },
      { status: 500 },
    );
  }
}
