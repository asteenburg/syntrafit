import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

export async function POST() {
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

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("identity_verification_paid, verification_status")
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

    const session = await stripe.checkout.sessions.create({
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
    });

    if (!session.url) {
      return NextResponse.json(
        { error: "Stripe did not return a checkout URL." },
        { status: 500 },
      );
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Identity payment checkout error:", error);

    return NextResponse.json(
      { error: "Unable to start identity verification payment." },
      { status: 500 },
    );
  }
}
