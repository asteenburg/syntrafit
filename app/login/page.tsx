"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowRight,
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setError(error.message);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className='relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080808] px-5 py-16 text-white'>
      {/* BACKGROUND */}
      <div className='pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.035),transparent_55%)]' />

      <div className='relative w-full max-w-[420px]'>
        {/* BRANDING */}
        <div className='mb-9 text-center'>
          <Link
            href='/'
            className='inline-block'
          >
            <span className='text-3xl font-black tracking-tight text-white'>
              Rep<span className='text-[#8B5CF6]'>Almanac</span>
            </span>
          </Link>

          <p className='mt-2 text-sm text-zinc-500'>
            Sign in to continue your training.
          </p>
        </div>

        {/* LOGIN CARD */}
        <div className='rounded-2xl border border-white/10 bg-gradient-to-b from-[#1C1C20] to-[#141416] p-6 shadow-2xl shadow-black/40 sm:p-8'>
          <form
            onSubmit={handleLogin}
            className='space-y-5'
          >
            {/* ERROR MESSAGE */}
            {error && (
              <div
                role='alert'
                className='flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400'
              >
                <AlertCircle
                  size={19}
                  className='shrink-0'
                />
                <p>{error}</p>
              </div>
            )}

            {/* EMAIL */}
            <div>
              <label
                htmlFor='email'
                className='mb-2 block text-sm font-medium text-zinc-300'
              >
                Email address
              </label>

              <div className='relative'>
                <Mail
                  size={18}
                  className='absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500'
                />

                <input
                  id='email'
                  name='email'
                  type='email'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder='you@example.com'
                  autoComplete='email'
                  disabled={loading}
                  required
                  className='w-full rounded-xl border border-white/10 bg-[#191919] py-3.5 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-white/30 focus:bg-[#202020] disabled:opacity-50'
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label
                htmlFor='password'
                className='mb-2 block text-sm font-medium text-zinc-300'
              >
                Password
              </label>

              <div className='relative'>
                <Lock
                  size={18}
                  className='absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500'
                />

                <input
                  id='password'
                  name='password'
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder='Enter your password'
                  autoComplete='current-password'
                  disabled={loading}
                  required
                  className='w-full rounded-xl border border-white/10 bg-[#191919] py-3.5 pl-11 pr-12 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-white/30 focus:bg-[#202020] disabled:opacity-50'
                />

                <button
                  type='button'
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className='absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white'
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <div className='mt-3 text-right'>
                <Link
                  href='/forgot-password'
                  className='text-xs font-medium text-zinc-400 transition hover:text-[#8B5CF6]'
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            {/* SIGN IN BUTTON */}
            <button
              type='submit'
              disabled={loading}
              className='flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6] to-[#3B82F6] py-3.5 font-bold text-black shadow-lg shadow-[#8B5CF6]/10 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50'
            >
              {loading ? (
                <>
                  <Loader2
                    size={19}
                    className='animate-spin'
                  />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={19} />
                </>
              )}
            </button>
          </form>

          {/* DIVIDER */}
          <div className='my-7 h-px bg-white/[0.08]' />

          {/* REGISTRATION */}
          <p className='text-center text-sm text-zinc-500'>
            Don't have an account?{" "}
            <Link
              href='/signup'
              className='font-semibold text-white transition hover:text-[#8B5CF6]'
            >
              Create an account
            </Link>
          </p>
        </div>

        {/* MOBILE APP NOTICE */}
        <p className='mt-6 px-4 text-center text-xs leading-relaxed text-zinc-600'>
          Already using Rep Almanac Mobile? Sign in with your existing account
          to access your workout history and training data.
        </p>

        {/* COPYRIGHT */}
        <p className='mt-9 text-center text-xs text-zinc-700'>
          © 2026 Rep Almanac. All rights reserved.
        </p>
      </div>
    </main>
  );
}
