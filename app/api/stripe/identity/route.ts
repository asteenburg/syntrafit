import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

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
      .select("verification_status, identity_verification_paid")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Unable to load your profile." },
        { status: 500 },
      );
    }

    if (!profile.identity_verification_paid) {
      return NextResponse.json(
        { error: "Please complete the CA$2.00 verification payment first." },
        { status: 403 },
      );
    }

    if (profile.verification_status === "verified") {
      return NextResponse.json(
        { error: "Your identity is already verified." },
        { status: 400 },
      );
    }

    const session = await stripe.identity.verificationSessions.create({
      type: "document",
      client_reference_id: user.id,
      metadata: {
        supabase_user_id: user.id,
      },
      provided_details: {
        email: user.email ?? undefined,
      },
      options: {
        document: {
          require_matching_selfie: true,
        },
      },
      return_url: `${appUrl}/subscription?verification=returned`,
    });

    if (!session.url) {
      throw new Error("Stripe did not return a verification URL.");
    }

    const admin = createAdminClient();

    const { error: updateError } = await admin
      .from("profiles")
      .update({
        verification_status: "pending",
        identity_verification_session_id: session.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (updateError) {
      await stripe.identity.verificationSessions.cancel(session.id);
      throw updateError;
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe Identity error:", error);

    return NextResponse.json(
      { error: "Unable to start identity verification." },
      { status: 500 },
    );
  }
}
