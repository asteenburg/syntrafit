"use client";

import { useEffect, useRef, useState } from "react";
import NotificationSettings from "@/components/layout/pwa/NotificationSettings";
import { createClient } from "@/lib/supabase/client";
import SignOutButton from "@/components/layout/SignOutButton";
import Link from "next/link";
import {
  User,
  Target,
  Dumbbell,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Settings2,
  Camera,
  X,
  Ruler,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";

const supabase = createClient();

const FITNESS_GOALS = [
  { value: "build_muscle", label: "Build Muscle" },
  { value: "lose_weight", label: "Lose Weight" },
  { value: "increase_strength", label: "Increase Strength" },
  { value: "improve_endurance", label: "Improve Endurance" },
  { value: "general_fitness", label: "General Fitness" },
];

const EQUIPMENT = [
  "Bodyweight",
  "Dumbbells",
  "Barbells",
  "Kettlebells",
  "Cable Machines",
  "Resistance Bands",
  "Gym Machines",
  "Pull-up Bar",
  "Bench",
  "Treadmill",
];

const MUSCLE_GROUPS = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Quadriceps",
  "Hamstrings",
  "Glutes",
  "Calves",
  "Core",
];

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#1c1c1c] px-4 py-3 text-sm text-white outline-none transition focus:border-[#A4FF00]";

const labelClass = "mb-2 block text-sm font-medium text-zinc-400";

const cardClass = "rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6";

type ProfileBadge = {
  id: string;
  badge_type: "founder" | "team";
};

export default function ProfilePage() {
  const handleAvatarSelect = (file: File | undefined) => {
    if (!file) return;

    const resetFileInput = () => {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    };

    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a JPG or PNG image.");
      resetFileInput();
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be smaller than 5 MB.");
      resetFileInput();
      return;
    }

    setAvatarFile(file);
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);
    resetFileInput();
  };

  const uploadAvatar = async () => {
    if (!avatarFile || !userId || uploadingAvatar) return;

    setUploadingAvatar(true);
    setError("");
    setSuccess("");

    const extension = avatarFile.type === "image/png" ? "png" : "jpg";
    const newPath = `${userId}/profile-${Date.now()}.${extension}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(newPath, avatarFile, {
          cacheControl: "3600",
          upsert: false,
          contentType: avatarFile.type,
        });

      if (uploadError) throw uploadError;

      const { data: signedData, error: signedError } = await supabase.storage
        .from("avatars")
        .createSignedUrl(newPath, 60 * 60);

      if (signedError) {
        await supabase.storage.from("avatars").remove([newPath]);
        throw signedError;
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          avatar_url: newPath,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (profileError) {
        await supabase.storage.from("avatars").remove([newPath]);
        throw profileError;
      }

      const previousPath = avatarPath;

      setAvatarPath(newPath);
      setAvatarUrl(signedData.signedUrl);
      setAvatarFile(null);
      setAvatarPreview("");

      if (previousPath) {
        await supabase.storage.from("avatars").remove([previousPath]);
      }

      setSuccess("Profile picture updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload profile picture.",
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const removeAvatar = async () => {
    if (!userId || !avatarPath || uploadingAvatar) return;

    if (
      !window.confirm("Are you sure you want to remove your profile picture?")
    ) {
      return;
    }

    setUploadingAvatar(true);
    setError("");
    setSuccess("");

    try {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          avatar_url: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (profileError) throw profileError;

      const { error: storageError } = await supabase.storage
        .from("avatars")
        .remove([avatarPath]);

      setAvatarPath("");
      setAvatarUrl("");
      setAvatarFile(null);
      setAvatarPreview("");

      if (storageError) {
        throw storageError;
      }

      setSuccess("Profile picture removed successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove profile picture.",
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const [userId, setUserId] = useState("");
  const [badges, setBadges] = useState<ProfileBadge[]>([]);
  const [isIdentityVerified, setIsIdentityVerified] = useState(false);
  const [hasVerifiedEntitlement, setHasVerifiedEntitlement] = useState(false);
  const [isPaymentWarning, setIsPaymentWarning] = useState(false);
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarPath, setAvatarPath] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [privacyDrawerOpen, setPrivacyDrawerOpen] = useState(false);
  const [privacySettingsOpen, setPrivacySettingsOpen] = useState(false);
  const [passwordSettingsOpen, setPasswordSettingsOpen] = useState(false);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [heightCm, setHeightCm] = useState<number | null>(null);
  const [weightKg, setWeightKg] = useState<number | null>(null);

  const [experienceLevel, setExperienceLevel] = useState("beginner");

  const [fitnessGoal, setFitnessGoal] = useState("");
  const [duration, setDuration] = useState(45);
  const [workoutsPerWeek, setWorkoutsPerWeek] = useState(3);

  const [equipment, setEquipment] = useState<string[]>([]);
  const [muscleGroups, setMuscleGroups] = useState<string[]>([]);

  const [measurementSystem, setMeasurementSystem] = useState("imperial");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [startingVerification, setStartingVerification] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const changePassword = async (e: React.FormEvent<HTMLFormElement>) => {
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
  };

  useEffect(() => {
    async function loadProfile() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("User not authenticated.");

        setUserId(user.id);
        setEmail(user.email ?? "");

        const { data: badgeData, error: badgeError } = await supabase
          .from("user_badges")
          .select("id, badge_type")
          .eq("user_id", user.id);

        if (badgeError) throw badgeError;

        setBadges(badgeData ?? []);

        const [profileResult, preferencesResult] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", user.id).single(),

          supabase
            .from("user_preferences")
            .select("*")
            .eq("user_id", user.id)
            .single(),
        ]);

        if (profileResult.error) throw profileResult.error;
        if (preferencesResult.error) {
          throw preferencesResult.error;
        }

        const profile = profileResult.data;
        setIsIdentityVerified(profile.verification_status === "verified");

        const graceStarted = profile.subscription_grace_period_started_at
          ? new Date(profile.subscription_grace_period_started_at).getTime()
          : null;

        const withinGracePeriod =
          graceStarted !== null &&
          Date.now() - graceStarted < 7 * 24 * 60 * 60 * 1000;

        const paymentWarning =
          (profile.subscription_status === "past_due" ||
            profile.subscription_status === "unpaid") &&
          withinGracePeriod &&
          !profile.subscription_access_revoked_at;

        const cancellationStillPaid =
          profile.subscription_status === "canceled" &&
          profile.subscription_current_period_end &&
          new Date(profile.subscription_current_period_end).getTime() >
            Date.now();

        const subscriptionEntitled =
          profile.subscription_status === "active" ||
          paymentWarning ||
          cancellationStillPaid;

        setIsPaymentWarning(
          profile.verification_status === "verified" && paymentWarning,
        );

        setHasVerifiedEntitlement(
          profile.verification_status === "verified" &&
            subscriptionEntitled &&
            !profile.subscription_access_revoked_at,
        );
        const preferences = preferencesResult.data;

        setFullName(profile.full_name ?? "");
        setIsPrivate(profile.is_private ?? false);
        const savedAvatarPath = profile.avatar_url ?? "";
        setAvatarPath(savedAvatarPath);

        if (savedAvatarPath) {
          const { data, error } = await supabase.storage
            .from("avatars")
            .createSignedUrl(savedAvatarPath, 60 * 60);

          if (error) throw error;

          setAvatarUrl(data.signedUrl);
        } else {
          setAvatarUrl("");
        }

        setDateOfBirth(profile.date_of_birth ?? "");

        setHeightCm(
          profile.height_cm == null ? null : Number(profile.height_cm),
        );

        setWeightKg(
          profile.weight_kg == null ? null : Number(profile.weight_kg),
        );

        setExperienceLevel(preferences.experience_level ?? "beginner");

        setFitnessGoal(preferences.fitness_goal ?? "");
        setDuration(preferences.preferred_duration ?? 45);
        setWorkoutsPerWeek(preferences.workouts_per_week ?? 3);

        setEquipment(preferences.available_equipment ?? []);
        setMuscleGroups(preferences.preferred_muscle_groups ?? []);

        setMeasurementSystem(preferences.measurement_system ?? "imperial");
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load your profile.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();

    const paymentStatus = new URLSearchParams(window.location.search).get(
      "identity_payment",
    );

    if (paymentStatus === "cancelled") {
      setError("Identity verification payment was cancelled.");
      window.history.replaceState({}, "", "/profile");
    }

    if (paymentStatus === "success") {
      window.history.replaceState({}, "", "/profile");

      async function confirmIdentityPayment() {
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (!user) return;

          for (let attempt = 0; attempt < 15; attempt++) {
            const { data, error: paymentError } = await supabase
              .from("profiles")
              .select("identity_verification_paid")
              .eq("id", user.id)
              .single();

            if (paymentError) throw paymentError;

            if (data?.identity_verification_paid) {
              await startIdentityVerification();
              return;
            }

            await new Promise((resolve) => setTimeout(resolve, 2000));
          }

          setError(
            "Your payment is still processing. Please wait a moment and try again.",
          );
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to confirm your payment.",
          );
        }
      }

      confirmIdentityPayment();
    }
  }, []);

  function toggleEquipment(value: string) {
    setEquipment((previous) =>
      previous.includes(value)
        ? previous.filter((item) => item !== value)
        : [...previous, value],
    );
  }

  function toggleMuscleGroup(value: string) {
    setMuscleGroups((previous) =>
      previous.includes(value)
        ? previous.filter((item) => item !== value)
        : [...previous, value],
    );
  }

  async function saveProfile() {
    if (!userId || saving) return;

    setSaving(true);
    setSuccess("");
    setError("");

    try {
      if (heightCm !== null && heightCm <= 0) {
        throw new Error("Please enter a valid height.");
      }

      if (weightKg !== null && weightKg <= 0) {
        throw new Error("Please enter a valid weight.");
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim() || null,
          is_private: isPrivate,
          date_of_birth: dateOfBirth || null,
          height_cm: heightCm === null ? null : Number(heightCm.toFixed(2)),
          weight_kg: weightKg === null ? null : Number(weightKg.toFixed(2)),
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);

      if (profileError) throw profileError;

      const { error: preferencesError } = await supabase
        .from("user_preferences")
        .update({
          experience_level: experienceLevel,
          fitness_goal: fitnessGoal || null,
          preferred_duration: duration,
          workouts_per_week: workoutsPerWeek,
          available_equipment: equipment,
          preferred_muscle_groups: muscleGroups,
          measurement_system: measurementSystem,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", userId);

      if (preferencesError) throw preferencesError;

      setSuccess("Your profile and preferences have been saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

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
        const verificationResponse = await fetch("/api/stripe/identity", {
          method: "POST",
        });

        const verificationResult = await verificationResponse.json();

        if (!verificationResponse.ok) {
          throw new Error(
            verificationResult.error ||
              "Unable to start identity verification.",
          );
        }

        if (!verificationResult.url) {
          throw new Error("Stripe did not return a verification URL.");
        }

        window.location.assign(verificationResult.url);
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

  async function startIdentityVerification() {
    if (startingVerification) return;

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
  }

  const totalInches = heightCm === null ? null : Math.round(heightCm / 2.54);

  const heightFeet = totalInches === null ? "" : Math.floor(totalInches / 12);

  const heightInches = totalInches === null ? "" : totalInches % 12;

  const displayWeight =
    weightKg === null
      ? ""
      : measurementSystem === "imperial"
        ? Number((weightKg * 2.2046226218).toFixed(1))
        : Number(weightKg.toFixed(1));

  if (loading) {
    return (
      <div className='flex min-h-[70vh] items-center justify-center'>
        <Loader2
          className='animate-spin text-[#A4FF00]'
          size={32}
        />
      </div>
    );
  }

  return (
    <main className='mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10'>
      {/* PAGE HEADER */}

      <div className='mb-8'>
        <p className='mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#8E8E93]'>
          <span className='h-1.5 w-1.5 rounded-full bg-[#A4FF00]' />
          Account Settings
        </p>

        <div className='flex flex-wrap items-center gap-3'>
          <h1 className='text-3xl font-bold tracking-tight sm:text-4xl'>
            Your Profile
          </h1>

          {badges.map((badge) => (
            <span
              key={badge.id}
              title={
                badge.badge_type === "founder"
                  ? "SyntraFit Founder"
                  : "SyntraFit Team"
              }
              className='inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-white'
            >
              <svg
                width='18'
                height='18'
                viewBox='0 0 24 24'
                fill='none'
                aria-hidden='true'
              >
                <path
                  d='M12 2L3.5 5.2V11C3.5 16.4 7.1 21.1 12 22.5C16.9 21.1 20.5 16.4 20.5 11V5.2L12 2Z'
                  fill='#1877F2'
                />
                <path
                  d='M8.5 12.1L10.8 14.3L15.8 9.4'
                  stroke='#FFFFFF'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>

              {badge.badge_type === "founder" ? "Founder" : "Team"}
            </span>
          ))}

          {hasVerifiedEntitlement && !isPaymentWarning && (
            <span
              title='SyntraFit Verified'
              className='inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-semibold text-white'
            >
              <svg
                width='18'
                height='18'
                viewBox='0 0 24 24'
                fill='none'
                aria-hidden='true'
              >
                <path
                  d='M12 2L3.5 5.2V11C3.5 16.4 7.1 21.1 12 22.5C16.9 21.1 20.5 16.4 20.5 11V5.2L12 2Z'
                  fill='#1877F2'
                />
                <path
                  d='M8.5 12.1L10.8 14.3L15.8 9.4'
                  stroke='#FFFFFF'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>
              Verified
            </span>
          )}

          {isPaymentWarning && (
            <span
              title='Payment required to maintain Verified access'
              className='inline-flex items-center gap-1.5 rounded-full border border-yellow-500/30 bg-yellow-500/10 px-3 py-1.5 text-xs font-semibold text-yellow-400'
            >
              <svg
                width='18'
                height='18'
                viewBox='0 0 24 24'
                fill='none'
                aria-hidden='true'
              >
                <path
                  d='M12 2L3.5 5.2V11C3.5 16.4 7.1 21.1 12 22.5C16.9 21.1 20.5 16.4 20.5 11V5.2L12 2Z'
                  fill='#EAB308'
                />
                <path
                  d='M9 9L15 15M15 9L9 15'
                  stroke='#FFFFFF'
                  strokeWidth='2'
                  strokeLinecap='round'
                  strokeLinejoin='round'
                />
              </svg>
              Payment Required
            </span>
          )}
        </div>

        <p className='mt-2 text-sm text-zinc-400'>
          Personalize your SyntraFit training experience.
        </p>
      </div>

      {error && (
        <div className='mb-6 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400'>
          <AlertCircle
            size={20}
            className='shrink-0'
          />
          {error}
        </div>
      )}

      {success && (
        <div className='mb-6 flex items-center gap-3 rounded-xl border border-[#A4FF00]/20 bg-[#A4FF00]/10 p-4 text-sm text-[#A4FF00]'>
          <CheckCircle2
            size={20}
            className='shrink-0'
          />
          {success}
        </div>
      )}

      <div className='grid gap-6 lg:grid-cols-2'>
        {/* PERSONAL INFORMATION */}

        <section className={cardClass}>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/5'>
              <User
                className='text-white'
                size={23}
              />
            </div>

            <div>
              <h2 className='font-semibold'>Personal Information</h2>
              <p className='text-xs text-zinc-500'>
                Manage your personal details
              </p>
            </div>
          </div>

          <div className='mb-6 flex items-center gap-5'>
            <div className='flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/25 bg-[#1c1c1c]'>
              {avatarPreview || avatarUrl ? (
                <img
                  src={avatarPreview || avatarUrl}
                  alt='Profile picture'
                  className='h-full w-full object-cover'
                />
              ) : (
                <User
                  size={32}
                  className='text-zinc-500'
                />
              )}
            </div>

            <div>
              <p className='text-sm font-semibold text-white'>
                Profile Picture
              </p>
              <p className='mt-1 text-xs text-zinc-500'>
                JPG or PNG, maximum 5 MB
              </p>

              <button
                type='button'
                onClick={() => fileInputRef.current?.click()}
                className='mt-3 flex items-center gap-2 rounded-lg border border-white/5 bg-white/5 px-3 py-2 text-xs font-semibold text-[#A4FF00] transition hover:bg-white/10'
              >
                <Camera size={15} />
                Choose Image
              </button>

              <input
                ref={fileInputRef}
                type='file'
                accept='image/jpeg,image/jpg,image/png'
                className='hidden'
                onChange={(e) => handleAvatarSelect(e.target.files?.[0])}
              />
              {avatarFile && (
                <button
                  type='button'
                  onClick={uploadAvatar}
                  disabled={uploadingAvatar}
                  className='mt-3 flex items-center gap-2 rounded-lg border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-4 py-2 text-xs font-bold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50'
                >
                  {uploadingAvatar ? (
                    <>
                      <Loader2
                        size={15}
                        className='animate-spin'
                      />
                      Uploading...
                    </>
                  ) : (
                    "Upload Picture"
                  )}
                </button>
              )}
              {avatarUrl && !avatarFile && (
                <button
                  type='button'
                  onClick={removeAvatar}
                  disabled={uploadingAvatar}
                  className='mt-3 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50'
                >
                  <X size={15} />
                  Remove Picture
                </button>
              )}
            </div>
          </div>

          <div className='space-y-5'>
            <div>
              <label className={labelClass}>Full Name</label>
              <input
                className={inputClass}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder='Your full name'
              />
            </div>

            <div>
              <label className={labelClass}>Email Address</label>
              <input
                className={`${inputClass} cursor-not-allowed opacity-60`}
                value={email}
                readOnly
              />
              <p className='mt-2 text-xs text-zinc-500'>
                Linked to your SyntraFit account.
              </p>
            </div>

            <div>
              <label className={labelClass}>Date of Birth</label>
              <input
                type='date'
                className={`${inputClass} [color-scheme:dark]`}
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </div>

            <div>
              <label className={labelClass}>Measurement System</label>

              <div className='grid grid-cols-2 gap-2'>
                {["imperial", "metric"].map((system) => (
                  <button
                    key={system}
                    type='button'
                    onClick={() => setMeasurementSystem(system)}
                    className={`rounded-xl border px-4 py-3 text-sm font-medium capitalize transition ${
                      measurementSystem === system
                        ? "border-[#A4FF00] bg-white/5 text-white"
                        : "border-white/10 bg-[#1c1c1c] text-zinc-400"
                    }`}
                  >
                    {system}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass}>Height</label>

              {measurementSystem === "imperial" ? (
                <div className='grid grid-cols-2 gap-3'>
                  <div>
                    <input
                      type='number'
                      min='0'
                      className={inputClass}
                      placeholder='Feet'
                      value={heightFeet}
                      onChange={(e) => {
                        const feet = Number(e.target.value);
                        const inches = Number(heightInches || 0);

                        setHeightCm(
                          e.target.value === "" && inches === 0
                            ? null
                            : (feet * 12 + inches) * 2.54,
                        );
                      }}
                    />
                    <p className='mt-1 text-xs text-zinc-500'>Feet</p>
                  </div>

                  <div>
                    <input
                      type='number'
                      min='0'
                      max='11'
                      className={inputClass}
                      placeholder='Inches'
                      value={heightInches}
                      onChange={(e) => {
                        const inches = Math.min(
                          11,
                          Math.max(0, Number(e.target.value)),
                        );

                        const feet = Number(heightFeet || 0);

                        setHeightCm((feet * 12 + inches) * 2.54);
                      }}
                    />
                    <p className='mt-1 text-xs text-zinc-500'>Inches</p>
                  </div>
                </div>
              ) : (
                <input
                  type='number'
                  min='0'
                  step='0.1'
                  className={inputClass}
                  placeholder='Height in cm'
                  value={heightCm === null ? "" : Number(heightCm.toFixed(1))}
                  onChange={(e) =>
                    setHeightCm(
                      e.target.value === "" ? null : Number(e.target.value),
                    )
                  }
                />
              )}
            </div>

            <div>
              <label className={labelClass}>
                Weight ({measurementSystem === "imperial" ? "lbs" : "kg"})
              </label>

              <input
                type='number'
                min='0'
                step='0.1'
                className={inputClass}
                value={displayWeight}
                placeholder='Enter your weight'
                onChange={(e) => {
                  if (e.target.value === "") {
                    setWeightKg(null);
                    return;
                  }

                  const value = Number(e.target.value);

                  setWeightKg(
                    measurementSystem === "imperial"
                      ? value / 2.2046226218
                      : value,
                  );
                }}
              />
            </div>
          </div>
        </section>

        {/* MEASUREMENTS */}

        <section className={cardClass}>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/5'>
              <Ruler
                className='text-white'
                size={23}
              />
            </div>

            <div>
              <h2 className='font-semibold'>Measurements</h2>
              <p className='text-xs text-zinc-500'>
                Track your body measurements and progress
              </p>
            </div>
          </div>

          <p className='mb-6 text-sm leading-relaxed text-zinc-400'>
            Record your weight, body fat, and body measurements to monitor
            changes over time.
          </p>

          <Link
            href='/measurements'
            className='flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:border-[#A4FF00]/40 hover:bg-white/10'
          >
            <Ruler size={16} />
            Add Measurements
            <ArrowRight size={16} />
          </Link>
        </section>

        {/* VERIFIED BADGE */}

        <section className={cardClass}>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/5'>
              <ShieldCheck
                className='text-white'
                size={23}
              />
            </div>

            <div>
              <h2 className='font-semibold'>SyntraFit Verified</h2>
              <p className='text-xs text-zinc-500'>
                Verify your identity and earn your badge
              </p>
            </div>
          </div>

          <p className='mb-6 text-sm leading-relaxed text-zinc-400'>
            Confirm your identity to receive a verified badge on your SyntraFit
            profile. Your badge remains active while your subscription is
            maintained.
          </p>

          {isIdentityVerified ? (
            <div className='flex w-full items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm font-semibold text-white'>
              <ShieldCheck size={16} />
              Identity Verified
            </div>
          ) : (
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
                  Get Verified — CA$2.00
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          )}
          <p className='mt-3 text-center text-xs text-zinc-500'>
            Identity verification is securely handled by Stripe.
          </p>
        </section>

        {/* FITNESS PREFERENCES */}

        <section className={cardClass}>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/5'>
              <Target
                className='text-white'
                size={23}
              />
            </div>

            <div>
              <h2 className='font-semibold'>Fitness Preferences</h2>
              <p className='text-xs text-zinc-500'>
                Customize your training experience
              </p>
            </div>
          </div>

          <div className='space-y-5'>
            <div>
              <label className={labelClass}>Primary Goal</label>
              <select
                className={inputClass}
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value)}
              >
                <option value=''>Select your goal</option>

                {FITNESS_GOALS.map((goal) => (
                  <option
                    key={goal.value}
                    value={goal.value}
                  >
                    {goal.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Experience Level</label>

              <div className='grid gap-2'>
                {[
                  {
                    value: "beginner",
                    label: "Beginner",
                    description: "New to structured training",
                  },
                  {
                    value: "intermediate",
                    label: "Intermediate",
                    description: "Regular training experience",
                  },
                  {
                    value: "advanced",
                    label: "Advanced",
                    description: "Extensive training experience",
                  },
                ].map((level) => (
                  <button
                    type='button'
                    key={level.value}
                    onClick={() => setExperienceLevel(level.value)}
                    className={`rounded-xl border p-4 text-left transition ${
                      experienceLevel === level.value
                        ? "border-[#A4FF00] bg-white/5"
                        : "border-white/10 bg-[#1c1c1c]"
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold ${
                        experienceLevel === level.value
                          ? "text-[#A4FF00]"
                          : "text-white"
                      }`}
                    >
                      {level.label}
                    </p>

                    <p className='mt-1 text-xs text-zinc-500'>
                      {level.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass}>Preferred Workout Duration</label>

              <select
                className={inputClass}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              >
                {[15, 20, 30, 45, 60, 75, 90].map((minutes) => (
                  <option
                    key={minutes}
                    value={minutes}
                  >
                    {minutes} minutes
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Workouts Per Week</label>

              <div className='grid grid-cols-7 gap-1.5'>
                {[1, 2, 3, 4, 5, 6, 7].map((days) => (
                  <button
                    type='button'
                    key={days}
                    onClick={() => setWorkoutsPerWeek(days)}
                    className={`rounded-lg border py-3 text-sm font-semibold transition ${
                      workoutsPerWeek === days
                        ? "border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] text-black"
                        : "border-white/10 bg-[#1c1c1c] text-zinc-400"
                    }`}
                  >
                    {days}
                  </button>
                ))}
              </div>

              <p className='mt-2 text-xs text-zinc-500'>
                {workoutsPerWeek} training{" "}
                {workoutsPerWeek === 1 ? "day" : "days"} per week
              </p>
            </div>
          </div>
        </section>

        {/* AVAILABLE EQUIPMENT */}

        <section className={cardClass}>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/5'>
              <Dumbbell
                className='text-white'
                size={23}
              />
            </div>

            <div>
              <h2 className='font-semibold'>Available Equipment</h2>
              <p className='text-xs text-zinc-500'>
                Select the equipment you can access
              </p>
            </div>
          </div>

          <div className='grid grid-cols-2 gap-2'>
            {EQUIPMENT.map((item) => {
              const selected = equipment.includes(item);

              return (
                <button
                  type='button'
                  key={item}
                  onClick={() => toggleEquipment(item)}
                  aria-pressed={selected}
                  className={`flex items-center gap-2 rounded-xl border p-3 text-left text-sm transition ${
                    selected
                      ? "border-[#A4FF00]/60 bg-white/5 text-white"
                      : "border-white/10 bg-[#1c1c1c] text-zinc-400"
                  }`}
                >
                  <div
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      selected
                        ? "border-[#A4FF00] bg-[#A4FF00]"
                        : "border-zinc-600"
                    }`}
                  >
                    {selected && (
                      <span className='text-xs font-bold text-black'>✓</span>
                    )}
                  </div>

                  {item}
                </button>
              );
            })}
          </div>

          <p className='mt-4 text-xs text-zinc-500'>
            {equipment.length} equipment options selected
          </p>
        </section>

        {/* PREFERRED MUSCLE GROUPS */}

        <section className={cardClass}>
          <div className='mb-6 flex items-center gap-3'>
            <div className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/5'>
              <Settings2
                className='text-white'
                size={23}
              />
            </div>

            <div>
              <h2 className='font-semibold'>Preferred Muscle Groups</h2>
              <p className='text-xs text-zinc-500'>
                Choose your training priorities
              </p>
            </div>
          </div>

          <div className='flex flex-wrap gap-2'>
            {MUSCLE_GROUPS.map((group) => {
              const selected = muscleGroups.includes(group);

              return (
                <button
                  type='button'
                  key={group}
                  aria-pressed={selected}
                  onClick={() => toggleMuscleGroup(group)}
                  className={`rounded-full border px-4 py-2.5 text-sm font-medium transition ${
                    selected
                      ? "border-[#A4FF00]/60 bg-white/5 text-white"
                      : "border-white/10 bg-[#1c1c1c] text-zinc-400"
                  }`}
                >
                  {group}
                </button>
              );
            })}
          </div>

          <p className='mt-4 text-xs leading-relaxed text-zinc-500'>
            Leave these unselected if you prefer balanced full-body training
            without specific muscle priorities.
          </p>
        </section>
      </div>

      <section className='mt-6 hidden p-5 md:block'>
        <div className='mb-4'>
          <h2 className='font-semibold text-white'>Account Privacy</h2>
          <p className='mt-1 text-xs leading-relaxed text-zinc-500'>
            Choose who can follow your account.
          </p>
        </div>

        <div className='flex items-center justify-start rounded-xl border border-white/10 bg-black/20 p-4'>
          <div>
            <p className='font-semibold text-white'>
              {isPrivate ? "Private Account" : "Public Account"}
            </p>
            <p className='mt-1 text-xs text-zinc-400'>
              {isPrivate
                ? "You will approve follow requests."
                : "Anyone can follow you."}
            </p>
          </div>

          <button
            type='button'
            role='switch'
            aria-checked={isPrivate}
            aria-label='Private account'
            onClick={() => setIsPrivate((current) => !current)}
            className={`ml-20 relative flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 ${
              isPrivate ? "bg-[#FFFFFF]/10" : "bg-zinc-600"
            }`}
          >
            <span
              className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                isPrivate ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        <p className='mt-3 text-xs leading-relaxed text-amber-400/80'>
          Privacy controls are being rolled out. Selecting Private saves your
          preference, but follow requests and private-content restrictions are
          not active yet.
        </p>
      </section>
      <section className='mt-6 rounded-2xl border border-white/10 bg-[#111111] p-5 sm:p-6'>
        <div className='mb-6 flex items-center gap-3'>
          <div className='rounded-xl bg-white/5 p-3'>
            <ShieldCheck
              size={22}
              className='text-zinc-300'
            />
          </div>
          <div>
            <h2 className='font-semibold text-white'>Password & Security</h2>
            <p className='mt-1 text-xs text-zinc-400'>
              Update your account password.
            </p>
          </div>
        </div>

        <form
          onSubmit={changePassword}
          className='max-w-xl space-y-5'
        >
          <div>
            <label className={labelClass}>Current Password</label>
            <div className='relative'>
              <input
                type={showCurrentPassword ? "text" : "password"}
                autoComplete='current-password'
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={`${inputClass} pr-12`}
                placeholder='Enter current password'
                required
              />
              <button
                type='button'
                onClick={() => setShowCurrentPassword((current) => !current)}
                aria-label={
                  showCurrentPassword
                    ? "Hide current password"
                    : "Show current password"
                }
                className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 transition hover:text-white'
              >
                {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <label className={labelClass}>New Password</label>
            <div className='relative'>
              <input
                type={showNewPassword ? "text" : "password"}
                autoComplete='new-password'
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`${inputClass} pr-12`}
                placeholder='Enter new password'
                minLength={8}
                required
              />
              <button
                type='button'
                onClick={() => setShowNewPassword((current) => !current)}
                aria-label={
                  showNewPassword ? "Hide new password" : "Show new password"
                }
                className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 transition hover:text-white'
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
                autoComplete='new-password'
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`${inputClass} pr-12`}
                placeholder='Confirm new password'
                minLength={8}
                required
              />
              <button
                type='button'
                onClick={() => setShowConfirmPassword((current) => !current)}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirmation password"
                    : "Show confirmation password"
                }
                className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 transition hover:text-white'
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {passwordError && (
            <p className='text-sm text-red-400'>{passwordError}</p>
          )}

          {passwordSuccess && (
            <p className='text-sm text-emerald-400'>{passwordSuccess}</p>
          )}

          <button
            type='submit'
            disabled={changingPassword}
            className='flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50'
          >
            {changingPassword ? (
              <Loader2
                size={18}
                className='animate-spin'
              />
            ) : (
              <ShieldCheck size={18} />
            )}
            {changingPassword ? "Updating Password..." : "Update Password"}
          </button>
        </form>
      </section>
      <div className='mt-6'>
        <NotificationSettings userId={userId} />
      </div>

      {/* SAVE BUTTON */}

      <div className='mt-8 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between'>
        <p className='text-xs text-zinc-500'>
          Your preferences will be used to personalize future workouts.
        </p>

        <button
          type='button'
          onClick={saveProfile}
          disabled={saving || !userId}
          className='flex items-center justify-center gap-2 rounded-xl border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] px-7 py-3.5 text-sm font-bold text-black transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50'
        >
          {saving ? (
            <Loader2
              size={18}
              className='animate-spin'
            />
          ) : (
            <Save size={18} />
          )}

          {saving ? "Saving..." : "Save Profile"}
        </button>
      </div>
      <button
        type='button'
        onClick={() => setPrivacyDrawerOpen(true)}
        className='mt-6 flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#1c1c1c] p-5 text-left transition hover:bg-white/5 md:hidden'
      >
        <div>
          <p className='font-semibold text-white'>Account Settings</p>
          <p className='mt-1 text-xs text-zinc-400'>
            Manage your account preferences
          </p>
        </div>
        <span className='text-zinc-400'>›</span>
      </button>
      {privacyDrawerOpen && (
        <div className='fixed inset-0 z-50 md:hidden'>
          <button
            type='button'
            aria-label='Close privacy menu'
            onClick={() => setPrivacyDrawerOpen(false)}
            className='absolute inset-0 bg-black/70'
          />

          {/* ACCOUNT */}

          <aside className='absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col border-l border-white/10 bg-[#111111] p-6 shadow-2xl'>
            {passwordSettingsOpen ? (
              <div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
                <div className='mb-8 flex items-center justify-between'>
                  <div className='flex items-center gap-3'>
                    <button
                      type='button'
                      aria-label='Back to Account Settings'
                      onClick={() => setPasswordSettingsOpen(false)}
                      className='rounded-full p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white'
                    >
                      ←
                    </button>
                    <h2 className='text-lg font-semibold text-white'>
                      Change Password
                    </h2>
                  </div>
                  <button
                    type='button'
                    aria-label='Close settings menu'
                    onClick={() => setPrivacyDrawerOpen(false)}
                    className='rounded-full p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white'
                  >
                    <X size={20} />
                  </button>
                </div>

                <form
                  onSubmit={changePassword}
                  className='space-y-5'
                >
                  <div>
                    <label className={labelClass}>Current Password</label>
                    <div className='relative'>
                      <input
                        type={showCurrentPassword ? "text" : "password"}
                        autoComplete='current-password'
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className={`${inputClass} pr-12`}
                        placeholder='Enter current password'
                        required
                      />
                      <button
                        type='button'
                        onClick={() =>
                          setShowCurrentPassword((current) => !current)
                        }
                        className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400'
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
                        autoComplete='new-password'
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className={`${inputClass} pr-12`}
                        placeholder='Enter new password'
                        minLength={8}
                        required
                      />
                      <button
                        type='button'
                        onClick={() =>
                          setShowNewPassword((current) => !current)
                        }
                        className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400'
                      >
                        {showNewPassword ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                    <p className='mt-2 text-xs text-zinc-500'>
                      Minimum 8 characters.
                    </p>
                  </div>

                  <div>
                    <label className={labelClass}>Confirm New Password</label>
                    <div className='relative'>
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        autoComplete='new-password'
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className={`${inputClass} pr-12`}
                        placeholder='Confirm new password'
                        minLength={8}
                        required
                      />
                      <button
                        type='button'
                        onClick={() =>
                          setShowConfirmPassword((current) => !current)
                        }
                        className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400'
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
                    <p className='text-sm text-red-400'>{passwordError}</p>
                  )}

                  {passwordSuccess && (
                    <p className='text-sm text-emerald-400'>
                      {passwordSuccess}
                    </p>
                  )}

                  <button
                    type='submit'
                    disabled={changingPassword}
                    className='flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/15 disabled:opacity-50'
                  >
                    {changingPassword ? (
                      <Loader2
                        size={18}
                        className='animate-spin'
                      />
                    ) : (
                      <ShieldCheck size={18} />
                    )}
                    {changingPassword
                      ? "Updating Password..."
                      : "Update Password"}
                  </button>
                </form>
              </div>
            ) : !privacySettingsOpen ? (
              <>
                <div className='mb-8 flex items-center justify-between border-b border-white/10'>
                  <h2 className='text-lg font-semibold text-white'>
                    Account Settings
                  </h2>
                  <button
                    type='button'
                    aria-label='Close settings menu'
                    onClick={() => setPrivacyDrawerOpen(false)}
                    className='rounded-full p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white'
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className='mt-4 mb-4 pt-4'>
                  <h2 className='text-lg font-semibold text-white'>
                    Privacy & Security
                  </h2>
                </div>
                <button
                  type='button'
                  onClick={() => setPrivacySettingsOpen(true)}
                  className='mb-4 flex w-full items-center justify-between p-4 text-left'
                >
                  <span className='font-medium text-white'>
                    Privacy Settings
                  </span>
                  <span className='text-xl text-zinc-400'>›</span>
                </button>
                <button
                  type='button'
                  onClick={() => setPasswordSettingsOpen(true)}
                  className='mb-4 flex w-full items-center justify-between p-4 text-left'
                >
                  <span className='font-medium text-white'>
                    Change Password
                  </span>
                  <span className='text-xl text-zinc-400'>›</span>
                </button>
                <div className='mt-4 border-t border-white/10 pt-4'>
                  <Link
                    href='/terms'
                    onClick={() => setPrivacyDrawerOpen(false)}
                    className='mt-3 flex w-full items-center justify-between p-4 text-left'
                  >
                    <span className='font-medium text-white'>
                      Terms of Service
                    </span>
                  </Link>
                  <Link
                    href='/acceptable-use'
                    onClick={() => setPrivacyDrawerOpen(false)}
                    className='mt-3 flex w-full items-center justify-between p-4 text-left'
                  >
                    <span className='font-medium text-white'>
                      Acceptable Use
                    </span>
                  </Link>
                  <Link
                    href='/privacy'
                    onClick={() => setPrivacyDrawerOpen(false)}
                    className='mt-3 flex w-full items-center justify-between p-4 text-left'
                  >
                    <span className='font-medium text-white'>
                      Privacy Policy
                    </span>
                  </Link>
                </div>
                <div className='mt-4 border-t border-white/10 pt-4'>
                  <SignOutButton />
                </div>
              </>
            ) : (
              <>
                <div className='mb-8 flex items-center justify-between'>
                  <div className='flex items-center gap-3'>
                    <button
                      type='button'
                      aria-label='Back to Account Settings'
                      onClick={() => setPrivacySettingsOpen(false)}
                      className='rounded-full p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white'
                    >
                      ←
                    </button>
                    <h2 className='text-lg font-semibold text-white'>
                      Privacy Settings
                    </h2>
                  </div>

                  <button
                    type='button'
                    aria-label='Close settings menu'
                    onClick={() => setPrivacyDrawerOpen(false)}
                    className='rounded-full p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white'
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className='flex items-center justify-between rounded-xl border border-white/10 bg-white/5 p-4'>
                  <div>
                    <p className='font-semibold text-white'>
                      {isPrivate ? "Private Account" : "Public Account"}
                    </p>
                    <p className='mt-1 text-xs text-zinc-400'>
                      {isPrivate
                        ? "You will approve follow requests."
                        : "Anyone can follow you."}
                    </p>
                  </div>

                  <button
                    type='button'
                    role='switch'
                    aria-checked={isPrivate}
                    aria-label='Private account'
                    onClick={() => setIsPrivate((current) => !current)}
                    className={`relative flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 ${
                      isPrivate ? "bg-[#FFFFFF]/10" : "bg-zinc-600"
                    }`}
                  >
                    <span
                      className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                        isPrivate ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <p className='mt-4 text-xs leading-relaxed text-amber-400/80'>
                  Privacy controls are being rolled out. Selecting Private saves
                  your preference, but follow requests and private-content
                  restrictions are not active yet.
                </p>
              </>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
