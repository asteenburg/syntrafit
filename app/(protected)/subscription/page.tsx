"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  CreditCard,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

const cardClass = "rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6";

type SubscriptionProfile = {
  verification_status: string | null;
  identity_verification_paid: boolean | null;
  subscription_status: string | null;
  subscription_current_period_end: string | null;
  subscription_cancel_at_period_end: boolean | null;
  subscription_grace_period_started_at: string | null;
  subscription_access_revoked_at: string | null;
  stripe_customer_id: string | null;
  subscription_is_paused: boolean | null;
  subscription_pause_at: string | null;
  subscription_paused_until: string | null;
};

export default function SubscriptionPage() {
  const [profile, setProfile] = useState<SubscriptionProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingVerification, setStartingVerification] = useState(false);
  const [startingSubscription, setStartingSubscription] = useState(false);
  const [openingPortal, setOpeningPortal] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) throw authError;
    if (!user) throw new Error("You must be signed in.");

    const { data, error: profileError } = await supabase
      .from("profiles")
      .select(
        "verification_status, identity_verification_paid, subscription_status, subscription_current_period_end, subscription_cancel_at_period_end, subscription_grace_period_started_at, subscription_access_revoked_at, stripe_customer_id, subscription_is_paused, subscription_pause_at, subscription_paused_until",
      )
      .eq("id", user.id)
      .single();

    if (profileError) throw profileError;

    setProfile(data as SubscriptionProfile);
    return data as SubscriptionProfile;
  }, []);

  const startIdentityVerification = useCallback(async () => {
    setStartingVerification(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/stripe/identity", {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to start identity verification.",
        );
      }

      if (!result.url) {
        throw new Error("Stripe did not return a verification URL.");
      }

      window.location.assign(result.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start identity verification.",
      );
      setStartingVerification(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        const currentProfile = await loadProfile();
        if (cancelled) return;

        const params = new URLSearchParams(window.location.search);
        const identityPayment = params.get("identity_payment");
        const verification = params.get("verification");
        const checkout = params.get("checkout");

        if (identityPayment === "cancelled") {
          setError("Identity verification payment was cancelled.");
        }

        if (checkout === "cancelled") {
          setError("Your subscription checkout was cancelled.");
        }

        if (identityPayment === "cancelled" || checkout === "cancelled") {
          window.history.replaceState({}, "", "/subscription");
        }

        if (identityPayment === "success") {
          window.history.replaceState({}, "", "/subscription");

          let paymentConfirmed = false;

          for (let attempt = 0; attempt < 15; attempt++) {
            if (cancelled) return;

            const updatedProfile = await loadProfile();

            if (updatedProfile.identity_verification_paid) {
              paymentConfirmed = true;
              break;
            }

            await new Promise((resolve) => setTimeout(resolve, 2000));
          }

          if (cancelled) return;

          if (paymentConfirmed) {
            await startIdentityVerification();
          } else {
            setError(
              "Your payment is still processing. Please wait a moment and try again.",
            );
          }
        }

        if (verification === "returned") {
          window.history.replaceState({}, "", "/subscription");

          for (let attempt = 0; attempt < 15; attempt++) {
            if (cancelled) return;

            const updatedProfile = await loadProfile();

            if (updatedProfile.verification_status === "verified") {
              setSuccess("Your identity has been successfully verified.");
              break;
            }

            await new Promise((resolve) => setTimeout(resolve, 2000));
          }

          if (!cancelled) {
            const updatedProfile = await loadProfile();

            if (updatedProfile.verification_status !== "verified") {
              setSuccess(
                "Your verification was submitted and is still being processed.",
              );
            }
          }
        }

        if (checkout === "success") {
          window.history.replaceState({}, "", "/subscription");

          let subscriptionConfirmed = false;

          for (let attempt = 0; attempt < 15; attempt++) {
            if (cancelled) return;

            const updatedProfile = await loadProfile();

            if (
              updatedProfile.subscription_status === "active" ||
              updatedProfile.subscription_status === "trialing"
            ) {
              subscriptionConfirmed = true;
              break;
            }

            await new Promise((resolve) => setTimeout(resolve, 2000));
          }

          if (!cancelled) {
            setSuccess(
              subscriptionConfirmed
                ? "Your Verified subscription is now active."
                : "Your payment was received. Your subscription is still being processed.",
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load subscription details.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [loadProfile, startIdentityVerification]);

  async function startIdentityPayment() {
    if (startingVerification) return;

    setStartingVerification(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/stripe/identity-payment", {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to start identity verification payment.",
        );
      }

      if (result.alreadyPaid) {
        await startIdentityVerification();
        return;
      }

      if (!result.url) {
        throw new Error("Stripe did not return a checkout URL.");
      }

      window.location.assign(result.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start identity verification payment.",
      );
      setStartingVerification(false);
    }
  }

  async function startSubscriptionCheckout() {
    if (startingSubscription) return;

    setStartingSubscription(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to start Verified subscription.",
        );
      }

      if (!result.url) {
        throw new Error("Stripe did not return a checkout URL.");
      }

      window.location.assign(result.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to start Verified subscription.",
      );
      setStartingSubscription(false);
    }
  }

  async function openCustomerPortal() {
    if (openingPortal) return;

    setOpeningPortal(true);
    setError("");

    try {
      const response = await fetch("/api/stripe/portal", {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to open subscription management.",
        );
      }

      if (!result.url) {
        throw new Error("Stripe did not return a management URL.");
      }

      window.location.assign(result.url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to open subscription management.",
      );
      setOpeningPortal(false);
    }
  }

  if (loading) {
    return (
      <div className='flex min-h-[70vh] items-center justify-center'>
        <Loader2
          className='animate-spin text-zinc-400'
          size={32}
        />
      </div>
    );
  }

  const isIdentityVerified = profile?.verification_status === "verified";

  const graceStarted = profile?.subscription_grace_period_started_at
    ? new Date(profile.subscription_grace_period_started_at).getTime()
    : null;

  const withinGracePeriod =
    graceStarted !== null &&
    Date.now() - graceStarted < 7 * 24 * 60 * 60 * 1000;

  const paymentWarning =
    (profile?.subscription_status === "past_due" ||
      profile?.subscription_status === "unpaid") &&
    withinGracePeriod &&
    !profile?.subscription_access_revoked_at;

  const cancellationStillPaid =
    profile?.subscription_status === "canceled" &&
    profile.subscription_current_period_end &&
    new Date(profile.subscription_current_period_end).getTime() > Date.now();

  const scheduledCancellationStillPaid =
    profile?.subscription_cancel_at_period_end === true &&
    Boolean(
      profile?.subscription_current_period_end &&
      new Date(profile.subscription_current_period_end).getTime() > Date.now(),
    );

  const pauseOverridesEntitlement =
    profile?.subscription_is_paused === true && !scheduledCancellationStillPaid;

  const hasVerifiedEntitlement =
    isIdentityVerified &&
    (profile?.subscription_status === "active" ||
      profile?.subscription_status === "trialing" ||
      paymentWarning ||
      cancellationStillPaid) &&
    !pauseOverridesEntitlement &&
    !profile?.subscription_access_revoked_at;

  const cancellationScheduled =
    profile?.subscription_cancel_at_period_end === true;

  const pauseScheduled =
    Boolean(
      profile?.subscription_pause_at &&
      new Date(profile.subscription_pause_at).getTime() > Date.now(),
    ) && !profile?.subscription_is_paused;

  const hasStripeCustomer = Boolean(profile?.stripe_customer_id);

  const periodEnd = profile?.subscription_current_period_end
    ? new Date(profile.subscription_current_period_end).toLocaleDateString(
        "en-CA",
        {
          year: "numeric",
          month: "long",
          day: "numeric",
        },
      )
    : null;

  const verificationPending = profile?.verification_status === "pending";

  return (
    <main className='mx-auto max-w-3xl px-4 py-8 sm:px-8 lg:py-10'>
      <Link
        href='/profile'
        className='mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white'
      >
        <ArrowLeft size={16} />
        Back to Account Settings
      </Link>

      <div className='mb-8'>
        <p className='mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500'>
          Account
        </p>
        <h1 className='text-3xl font-bold tracking-tight text-white sm:text-4xl'>
          Subscription
        </h1>
        <p className='mt-3 text-sm text-zinc-400'>
          Manage identity verification and your Rep Almanac Verified membership.
        </p>
      </div>

      {error && (
        <div className='mb-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300'>
          <AlertCircle
            size={18}
            className='mt-0.5 shrink-0'
          />
          {error}
        </div>
      )}

      {success && (
        <div className='mb-6 flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm text-blue-300'>
          <CheckCircle2
            size={18}
            className='mt-0.5 shrink-0'
          />
          {success}
        </div>
      )}

      <section className={`${cardClass} mb-5`}>
        <div className='mb-5 flex items-center gap-3'>
          <div className='flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10'>
            <ShieldCheck
              className='text-blue-400'
              size={23}
            />
          </div>
          <div>
            <h2 className='font-semibold text-white'>Identity Verification</h2>
            <p className='text-xs text-zinc-500'>
              Confirm your identity securely through Stripe.
            </p>
          </div>
        </div>

        <div className='mb-5 rounded-xl border border-white/10 bg-white/[0.03] p-4'>
          <div className='flex items-center justify-between gap-3'>
            <span className='text-sm text-zinc-400'>Verification status</span>
            <span className='text-sm font-semibold text-white'>
              {isIdentityVerified
                ? "Verified"
                : verificationPending
                  ? "Pending"
                  : "Not verified"}
            </span>
          </div>
        </div>

        {isIdentityVerified ? (
          <div className='flex items-center gap-2 text-sm font-medium text-blue-400'>
            <CheckCircle2 size={18} />
            Your identity is verified.
          </div>
        ) : verificationPending ? (
          <p className='text-sm text-zinc-400'>
            Your identity verification is being processed. You do not need to
            pay again.
          </p>
        ) : (
          <>
            <button
              type='button'
              onClick={startIdentityPayment}
              disabled={startingVerification}
              className='flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {startingVerification ? (
                <>
                  <Loader2
                    size={16}
                    className='animate-spin'
                  />
                  Starting verification...
                </>
              ) : (
                <>
                  {profile?.identity_verification_paid
                    ? "Continue Identity Verification"
                    : "Verify Identity — CA$2.00"}
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <p className='mt-3 text-xs text-zinc-500'>
              One-time CA$2.00 verification fee per account. Any subsequent
              verification attempts are included at no additional charge.
            </p>
          </>
        )}
      </section>

      <section className={cardClass}>
        <div className='mb-5 flex items-center gap-3'>
          <div className='flex h-11 w-11 items-center justify-center rounded-xl bg-white/5'>
            <CreditCard
              className='text-white'
              size={22}
            />
          </div>
          <div>
            <h2 className='font-semibold text-white'>Rep Almanac Verified</h2>
            <p className='text-xs text-zinc-500'>
              Verified membership and billing
            </p>
          </div>
        </div>

        <div className='mb-5 rounded-xl border border-white/10 bg-white/[0.03] p-4'>
          <div className='flex items-center justify-between gap-3'>
            <span className='text-sm text-zinc-400'>Subscription status</span>
            <span className='text-sm font-semibold text-white'>
              {!isIdentityVerified
                ? "Identity verification required"
                : cancellationScheduled
                  ? "Cancellation scheduled"
                  : pauseScheduled
                    ? "Pause scheduled"
                    : profile?.subscription_is_paused
                      ? "Paused"
                      : paymentWarning
                        ? "Payment issue"
                        : hasVerifiedEntitlement
                          ? "Active"
                          : "Not subscribed"}
            </span>
          </div>

          {hasVerifiedEntitlement && cancellationScheduled && periodEnd && (
            <p className='mt-3 text-sm text-zinc-400'>
              Your subscription is scheduled to end on {periodEnd}. Your
              Verified access remains available until then.
            </p>
          )}

          {pauseScheduled && !cancellationScheduled && (
            <p className='mt-3 text-sm text-zinc-400'>
              Your subscription pause is scheduled to begin on{" "}
              {new Date(profile!.subscription_pause_at!).toLocaleDateString(
                "en-CA",
                {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                },
              )}
              . Your Rep Almanac Verified badge will remain available until
              then.
            </p>
          )}

          {profile?.subscription_is_paused && !cancellationScheduled && (
            <p className='mt-3 text-sm text-amber-400'>
              Your subscription is paused. Your Rep Almanac Verified badge is
              currently unavailable.
              {profile.subscription_paused_until &&
                ` Your subscription is scheduled to resume on ${new Date(
                  profile.subscription_paused_until,
                ).toLocaleDateString("en-CA", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}.`}
            </p>
          )}

          {paymentWarning && (
            <p className='mt-3 text-sm text-amber-400'>
              Your latest payment failed. Your seven-day grace period is active.
              Update your payment method to avoid losing Verified access.
            </p>
          )}

          {cancellationStillPaid && periodEnd && (
            <p className='mt-3 text-sm text-zinc-400'>
              Your subscription has been cancelled but remains available until{" "}
              {periodEnd}.
            </p>
          )}

          {hasVerifiedEntitlement &&
            !cancellationScheduled &&
            !paymentWarning && (
              <p className='mt-3 text-sm text-zinc-400'>
                Your Verified membership is active.
              </p>
            )}
        </div>

        {!isIdentityVerified ? (
          <p className='text-sm text-zinc-400'>
            Complete identity verification before subscribing to Rep Almanac
            Verified.
          </p>
        ) : hasVerifiedEntitlement ? (
          <button
            type='button'
            onClick={openCustomerPortal}
            disabled={openingPortal}
            className='flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50'
          >
            {openingPortal ? (
              <>
                <Loader2
                  size={16}
                  className='animate-spin'
                />
                Opening subscription management...
              </>
            ) : (
              <>
                Manage Subscription
                <ArrowRight size={16} />
              </>
            )}
          </button>
        ) : (
          <>
            <button
              type='button'
              onClick={startSubscriptionCheckout}
              disabled={startingSubscription}
              className='flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {startingSubscription ? (
                <>
                  <Loader2
                    size={16}
                    className='animate-spin'
                  />
                  Starting subscription...
                </>
              ) : (
                <>
                  Subscribe — CA$2.99/month
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <p className='mt-3 text-xs text-zinc-500'>
              Recurring monthly subscription. Manage or cancel through Stripe.
            </p>

            {hasStripeCustomer && (
              <button
                type='button'
                onClick={openCustomerPortal}
                disabled={openingPortal}
                className='mt-3 w-full text-center text-xs text-zinc-400 transition hover:text-white disabled:opacity-50'
              >
                {openingPortal
                  ? "Opening billing management..."
                  : "Manage existing billing details"}
              </button>
            )}
          </>
        )}
      </section>
    </main>
  );
}
