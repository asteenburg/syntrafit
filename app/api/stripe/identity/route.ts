import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

export async function POST() {
  let lockToken: string | null = null;
  let previousStatus: string | null = null;
  let previousSessionId: string | null = null;
  let createdSessionId: string | null = null;
  let userId: string | null = null;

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

    userId = user.id;

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select(
        "verification_status, identity_verification_paid, identity_verification_session_id",
      )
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

    previousStatus = profile.verification_status;
    previousSessionId = profile.identity_verification_session_id;

    if (previousSessionId?.startsWith("creating:")) {
      return NextResponse.json(
        {
          error:
            "Identity verification is already being started. Please try again shortly.",
        },
        { status: 409 },
      );
    } else if (previousSessionId) {
      const existingSession =
        await stripe.identity.verificationSessions.retrieve(previousSessionId);

      if (existingSession.status === "requires_input" && existingSession.url) {
        return NextResponse.json({ url: existingSession.url });
      }

      if (existingSession.status === "processing") {
        return NextResponse.json(
          { error: "Your identity verification is being processed." },
          { status: 409 },
        );
      }

      if (existingSession.status === "verified") {
        return NextResponse.json(
          { error: "Your identity verification is being finalized." },
          { status: 409 },
        );
      }

      if (existingSession.status !== "canceled") {
        return NextResponse.json(
          {
            error:
              "Your existing verification session cannot be reused. Please contact support.",
          },
          { status: 409 },
        );
      }
    }

    if (
      previousStatus !== "unverified" &&
      previousStatus !== "requires_input" &&
      previousStatus !== "pending"
    ) {
      return NextResponse.json(
        { error: "Your verification status does not allow a new session." },
        { status: 409 },
      );
    }

    const admin = createAdminClient();

    lockToken = `creating:${Date.now()}:${randomUUID()}`;

    let claim = admin
      .from("profiles")
      .update({
        verification_status: "pending",
        identity_verification_session_id: lockToken,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)
      .eq("verification_status", previousStatus);

    claim = previousSessionId
      ? claim.eq("identity_verification_session_id", previousSessionId)
      : claim.is("identity_verification_session_id", null);

    const { data: claimedProfile, error: claimError } = await claim
      .select("id")
      .maybeSingle();

    if (claimError) {
      throw claimError;
    }

    if (!claimedProfile) {
      return NextResponse.json(
        {
          error:
            "Another verification request is already in progress. Please try again.",
        },
        { status: 409 },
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

    createdSessionId = session.id;

    if (!session.url) {
      throw new Error("Stripe did not return a verification URL.");
    }

    const { data: updatedProfile, error: updateError } = await admin
      .from("profiles")
      .update({
        verification_status: "pending",
        identity_verification_session_id: session.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)
      .eq("identity_verification_session_id", lockToken)
      .select("id")
      .maybeSingle();

    if (updateError || !updatedProfile) {
      throw updateError ?? new Error("Verification session lock was lost.");
    }

    lockToken = null;

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe Identity error:", error);

    if (createdSessionId && stripe) {
      try {
        await stripe.identity.verificationSessions.cancel(createdSessionId);
      } catch (cancelError) {
        console.error("Unable to cancel Stripe Identity session:", cancelError);
      }
    }

    if (lockToken && userId) {
      try {
        const admin = createAdminClient();

        await admin
          .from("profiles")
          .update({
            verification_status: previousStatus ?? "unverified",
            identity_verification_session_id: previousSessionId,
            updated_at: new Date().toISOString(),
          })
          .eq("id", userId)
          .eq("identity_verification_session_id", lockToken);
      } catch (releaseError) {
        console.error("Unable to release verification lock:", releaseError);
      }
    }

    return NextResponse.json(
      { error: "Unable to start identity verification." },
      { status: 500 },
    );
  }
}
