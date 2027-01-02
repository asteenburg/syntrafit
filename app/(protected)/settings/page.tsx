"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import NotificationSettings from "@/components/layout/pwa/NotificationSettings";
import SignOutButton from "@/components/layout/SignOutButton";
import {
  Settings,
  Shield,
  Bell,
  Lock,
  CreditCard,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";

const supabase = createClient();

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#1c1c1c] px-4 py-3 text-sm text-white outline-none transition focus:border-[#8B5CF6]";

const labelClass = "mb-2 block text-sm font-medium text-zinc-400";

export default function SettingsPage() {
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [privacySaving, setPrivacySaving] = useState(false);
  const [error, setError] = useState("");
  const [privacySuccess, setPrivacySuccess] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    async function loadSettings() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("User not authenticated.");

        setUserId(user.id);
        setEmail(user.email ?? "");

        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("is_private")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;

        setIsPrivate(profile.is_private ?? false);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load account settings.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  async function togglePrivacy() {
    if (privacySaving) return;

    const nextValue = !isPrivate;
    setPrivacySaving(true);
    setPrivacySuccess("");
    setError("");

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          is_private: nextValue,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (updateError) throw updateError;

      setIsPrivate(nextValue);
      setPrivacySuccess(
        nextValue
          ? "Your account is now private."
          : "Your account is now public.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your privacy settings.",
      );
    } finally {
      setPrivacySaving(false);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "Your new password must be different from your current password.",
      );
      return;
    }

    if (!email) {
      setPasswordError(
        "Unable to verify your account email. Please sign in again.",
      );
      return;
    }

    setChangingPassword(true);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });

      if (signInError) {
        throw new Error("Your current password is incorrect.");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) throw updateError;

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess("Your password has been updated successfully.");
    } catch (err) {
      setPasswordError(
        err instanceof Error
          ? err.message
          : "Unable to update your password. Please try again.",
      );
    } finally {
      setChangingPassword(false);
    }
  }

  if (loading) {
    return (
      <main className='flex min-h-[60vh] items-center justify-center'>
        <Loader2
          className='animate-spin text-zinc-400'
          size={28}
        />
      </main>
    );
  }

  return (
    <main className='mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10'>
      <div className='mb-8'>
        <div className='mb-2 flex items-center gap-2 text-sm text-zinc-500'>
          <Settings size={16} />
          Account Settings
        </div>
        <h1 className='text-3xl font-bold text-white'>Settings</h1>
        <p className='mt-2 text-sm text-zinc-400'>
          Manage your privacy, notifications, security and account.
        </p>
      </div>

      {error && (
        <div className='mb-6 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400'>
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className='space-y-6'>
        <section className='rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6'>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/10'>
              <Shield
                size={23}
                className='text-white'
              />
            </div>
            <div>
              <h2 className='font-semibold text-white'>Privacy</h2>
              <p className='text-xs text-zinc-500'>
                Control who can view your profile.
              </p>
            </div>
          </div>

          <div className='flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between'>
            <div>
              <p className='font-medium text-white'>
                {isPrivate ? "Private Account" : "Public Account"}
              </p>
              <p className='mt-1 max-w-xl text-sm text-zinc-400'>
                {isPrivate
                  ? "Only approved followers can access your private profile."
                  : "Anyone can view your public profile and follow you."}
              </p>
            </div>

            <button
              type='button'
              onClick={togglePrivacy}
              disabled={privacySaving}
              aria-label='Toggle private account'
              aria-pressed={isPrivate}
              className={`relative h-8 w-14 shrink-0 rounded-full transition ${
                isPrivate ? "bg-[#8B5CF6]/50" : "bg-zinc-700"
              } disabled:opacity-50`}
            >
              <span
                className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
                  isPrivate ? "left-7" : "left-1"
                }`}
              />
            </button>
          </div>

          {privacySaving && (
            <p className='mt-4 flex items-center gap-2 text-xs text-zinc-400'>
              <Loader2
                size={14}
                className='animate-spin'
              />
              Saving privacy settings...
            </p>
          )}

          {privacySuccess && (
            <p className='mt-4 flex items-center gap-2 text-sm text-green-400'>
              <CheckCircle2 size={16} />
              {privacySuccess}
            </p>
          )}
        </section>

        {userId && <NotificationSettings userId={userId} />}

        <section className='rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6'>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/10'>
              <Lock
                size={23}
                className='text-white'
              />
            </div>
            <div>
              <h2 className='font-semibold text-white'>Security</h2>
              <p className='text-xs text-zinc-500'>
                Change your account password.
              </p>
            </div>
          </div>

          <form
            onSubmit={changePassword}
            className='space-y-4'
          >
            <div>
              <label className={labelClass}>Current Password</label>
              <div className='relative'>
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={inputClass}
                  autoComplete='current-password'
                />
                <button
                  type='button'
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white'
                >
                  {showCurrentPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass}>New Password</label>
              <div className='relative'>
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputClass}
                  autoComplete='new-password'
                />
                <button
                  type='button'
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white'
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p className='mt-2 text-xs text-zinc-500'>
                Must contain at least 8 characters.
              </p>
            </div>

            <div>
              <label className={labelClass}>Confirm New Password</label>
              <div className='relative'>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClass}
                  autoComplete='new-password'
                />
                <button
                  type='button'
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white'
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {passwordError && (
              <div className='flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400'>
                <AlertCircle size={17} />
                {passwordError}
              </div>
            )}

            {passwordSuccess && (
              <div className='flex items-center gap-2 rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400'>
                <CheckCircle2 size={17} />
                {passwordSuccess}
              </div>
            )}

            <button
              type='submit'
              disabled={changingPassword}
              className='inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50'
            >
              {changingPassword && (
                <Loader2
                  size={16}
                  className='animate-spin'
                />
              )}
              {changingPassword ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        </section>

        <section className='rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6'>
          <div className='mb-5 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/10'>
              <CreditCard
                size={23}
                className='text-white'
              />
            </div>
            <div>
              <h2 className='font-semibold text-white'>
                Subscription & Account
              </h2>
              <p className='text-xs text-zinc-500'>
                Manage your plan and account information.
              </p>
            </div>
          </div>

          <Link
            href='/subscription'
            className='flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-4 transition hover:bg-white/10'
          >
            <span className='text-sm font-medium text-white'>
              Subscription & Billing
            </span>
            <ExternalLink
              size={17}
              className='text-zinc-400'
            />
          </Link>

          <div className='mt-6 border-t border-white/10 pt-5'>
            <p className='mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-500'>
              Legal
            </p>
            <div className='flex flex-wrap gap-x-5 gap-y-3 text-sm text-zinc-400'>
              <Link
                href='/terms'
                className='transition hover:text-white'
              >
                Terms of Service
              </Link>
              <Link
                href='/acceptable-use'
                className='transition hover:text-white'
              >
                Acceptable Use
              </Link>
              <Link
                href='/privacy'
                className='transition hover:text-white'
              >
                Privacy Policy
              </Link>
            </div>
          </div>

          <div className='mt-6 flex justify-end border-t border-white/10 pt-4'>
            <SignOutButton />
          </div>
        </section>
      </div>
    </main>
  );
}
