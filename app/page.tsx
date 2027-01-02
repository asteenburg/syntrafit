"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowRight,
  Activity,
  Dumbbell,
  Zap,
  Target,
  ChartNoAxesCombined,
  Timer,
  Menu,
  X,
  ChevronRight,
  Check,
} from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Intelligent Workouts",
    description:
      "Personalized workouts built around your goals, experience, available equipment and schedule.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Track Your Progress",
    description:
      "Monitor your performance, track your lifts and see how far you've come.",
  },
  {
    icon: Target,
    title: "Train With Purpose",
    description:
      "Focus on the muscle groups and training styles that matter most to you.",
  },
];

const categories = [
  {
    title: "Strength",
    description: "Build muscle. Get stronger.",
    icon: Dumbbell,
  },
  {
    title: "Conditioning",
    description: "Push your endurance.",
    icon: Activity,
  },
  {
    title: "HIIT",
    description: "Maximum intensity.",
    icon: Zap,
  },
  {
    title: "Quick Workouts",
    description: "Make every minute count.",
    icon: Timer,
  },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <main className='min-h-screen overflow-hidden bg-[#080808] text-white selection:bg-[#8B5CF6] selection:text-black'>
      {/* NAVIGATION */}
      <header className='sticky top-0 z-50 border-b border-white/10 bg-[#080808]/80 backdrop-blur-xl'>
        <nav className='mx-auto flex h-20 max-w-7xl items-center justify-between px-6'>
          <Link
            href='/'
            className='flex items-center gap-2'
          >
            <div className='flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6] text-black'>
              <Activity
                size={25}
                strokeWidth={3}
              />
            </div>

            <span className='text-xl font-black tracking-[0.12em] text-white'>
              REP
              <span className='ml-1.5 bg-gradient-to-r from-[#A78BFA] to-[#60A5FA] bg-clip-text text-transparent'>
                ALMANAC
              </span>
            </span>
          </Link>

          <div className='hidden items-center gap-8 text-sm font-medium text-zinc-400 md:flex'>
            <Link
              href='#features'
              className='transition hover:text-white'
            >
              Features
            </Link>
            <Link
              href='#training'
              className='transition hover:text-white'
            >
              Training
            </Link>
            <Link
              href='#about'
              className='transition hover:text-white'
            >
              About
            </Link>
          </div>

          <div className='hidden items-center gap-5 md:flex'>
            <Link
              href='/login'
              className='text-sm font-medium'
            >
              Sign In
            </Link>

            <Link
              href='/signup'
              className='rounded-full bg-gradient-to-r from-[#AB5CF6] via-[#8A78BF] to-[#3B82F6] px-6 py-3 text-sm font-bold text-black transition hover:brightness-105'
            >
              Get Started
            </Link>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className='md:hidden'
            aria-label='Toggle navigation'
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </nav>

        {menuOpen && (
          <div className='space-y-5 border-t border-white/10 p-6 md:hidden'>
            {["Features", "Training", "About"].map((item) => (
              <Link
                key={item}
                href={`#${item.toLowerCase()}`}
                onClick={() => setMenuOpen(false)}
                className='block text-zinc-300'
              >
                {item}
              </Link>
            ))}

            <Link
              href='/login'
              className='block'
            >
              Sign In
            </Link>

            <Link
              href='/signup'
              className='block rounded-full bg-gradient-to-r from-[#AB5CF6] via-[#8A78BF] to-[#3B82F6] py-3 text-center font-bold text-black transition hover:brightness-105'
            >
              Get Started
            </Link>
          </div>
        )}
      </header>

      {/* HERO */}
      <section className='relative'>
        <div className='pointer-events-none absolute -right-40 top-0 h-[600px] w-[600px] rounded-full' />

        <div className='relative mx-auto grid min-h-[680px] max-w-7xl items-center gap-16 px-6 py-24 lg:grid-cols-2'>
          <div>
            {/*<div className='mb-8 inline-flex items-center gap-2 rounded-full border border-[#A4FF00]/20 bg-[#A4FF00]/5 px-4 py-2 text-xs font-semibold tracking-widest text-[#A4FF00]'>
              <span className='h-2 w-2 rounded-full bg-[#A4FF00]' />
              TEXT PLACEHOLDER
            </div> */}

            <h1 className='text-6xl font-black leading-[0.95] tracking-tighter sm:text-7xl lg:text-8xl'>
              Train smarter.
              <br />
              <span className='text-[#8B5CF6]'>Become stronger.</span>
            </h1>

            <p className='mt-8 max-w-xl text-lg leading-relaxed text-zinc-400'>
              Your goals. Your pace. Your potential. Rep Almanac brings
              intelligent workout planning, performance tracking and
              personalized fitness together in one powerful platform.
            </p>

            <div className='mt-10 flex flex-wrap gap-4'>
              <Link
                href='/signup'
                className='flex items-center gap-3 rounded-full bg-gradient-to-r from-[#AB5CF6] via-[#8A78BF] to-[#3B82F6] px-8 py-4 font-bold text-black transition hover:brightness-105'
              >
                Start Training
                <ArrowRight size={20} />
              </Link>

              <Link
                href='#features'
                className='rounded-full border border-white/15 px-8 py-4 font-semibold transition hover:bg-white/5'
              >
                Explore Features
              </Link>
            </div>

            <div className='mt-8 flex flex-wrap gap-5 text-sm text-zinc-500'>
              <span className='flex items-center gap-2'>
                <Check
                  size={16}
                  className='text-[#8A78BF]'
                />
                Personalized training
              </span>
              <span className='flex items-center gap-2'>
                <Check
                  size={16}
                  className='text-[#64D2FF]'
                />
                Built for every level
              </span>{" "}
            </div>
          </div>

          {/* HERO FITNESS IMAGE */}
          <div className='relative mx-auto w-full max-w-xl'>
            <div className='absolute -inset-4 rounded-[40px] bg-white/5 blur-3xl' />
            <div
              className='relative aspect-[4/5] overflow-hidden rounded-[32px] border border-white/10 bg-cover bg-center shadow-2xl'
              style={{ backgroundImage: "url('/images/hero-strength.png')" }}
            >
              <div className='absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/5' />
              <div className='absolute bottom-0 left-0 right-0 p-8 sm:p-10'>
                <div className='inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/40 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-white backdrop-blur-md'>
                  {/*<span className='h-2 w-2 rounded-full bg-[#A4FF00]' />*/}
                  {/*Built for your next level*/}
                </div>
                <h2 className='mt-5 text-4xl font-black tracking-tight text-white sm:text-5xl'>
                  Every rep.
                  <br />
                  Every step.
                  <br />
                  <span className='text-[#8A78BF]'>Stronger.</span>
                </h2>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BRAND STRIP */}
      <section className='border-y border-white/10 bg-white/[0.02]'>
        <div className='mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-10 text-center md:grid-cols-4'>
          {[
            ["Your Goals", "Personalized"],
            ["Your Schedule", "Flexible"],
            ["Your Progress", "Measurable"],
            ["Your Potential", "Unlimited"],
          ].map(([title, subtitle]) => (
            <div key={title}>
              <p className='text-xl font-black sm:text-2xl'>{title}</p>
              <p className='mt-2 text-[#8A78BF] text-xs font-medium uppercase tracking-widest'>
                {subtitle}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section
        id='features'
        className='mx-auto max-w-7xl scroll-mt-24 px-6 py-28'
      >
        <div className='mb-14 max-w-2xl'>
          <p className='text-sm font-bold uppercase tracking-widest text-[#8A78BF]'>
            Built around you
          </p>

          <h2 className='mt-4 text-4xl font-black tracking-tight sm:text-5xl'>
            Everything you need.
            <br />
            Nothing holding you back.
          </h2>

          <p className='mt-5 leading-relaxed text-zinc-400'>
            A smarter approach to fitness that adapts to your lifestyle and
            evolves with your progress.
          </p>
        </div>

        <div className='grid gap-6 md:grid-cols-3'>
          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <div
                key={feature.title}
                className='group rounded-3xl border border-white/10 bg-[#111111] p-8 transition hover:border-[#8A78BF]/40'
              >
                <div className='mb-8 inline-flex rounded-2xl bg-[#8A78BF]/10 p-4 text-[#8A78BF]'>
                  <Icon size={28} />
                </div>

                <h3 className='text-2xl font-bold'>{feature.title}</h3>

                <p className='mt-4 leading-relaxed text-zinc-400'>
                  {feature.description}
                </p>

                <ArrowUpRight className='mt-8 text-zinc-600 transition group-hover:text-[#8A78BF]' />
              </div>
            );
          })}
        </div>
      </section>

      {/* TRAINING CATEGORIES */}
      <section
        id='training'
        className='scroll-mt-20 border-y border-white/5 bg-[#0d0d0d]'
      >
        <div className='mx-auto max-w-7xl px-6 py-24'>
          <p className='text-sm font-bold uppercase tracking-widest text-[#8A78BF]'>
            Find your training style
          </p>

          <h2 className='mt-4 text-4xl font-black tracking-tight sm:text-5xl'>
            Your workout. Your rules.
          </h2>

          <div className='mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
            {categories.map((category) => {
              const Icon = category.icon;

              return (
                <Link
                  href='/signup'
                  key={category.title}
                  className='group flex min-h-56 flex-col justify-between rounded-3xl border border-white/10 bg-gradient-to-br from-[#1b1b1b] to-[#111111] p-6 transition hover:border-[#8A78BF]/50'
                >
                  <div className='flex items-center justify-between'>
                    <Icon
                      size={32}
                      className='text-[#8A78BF]'
                    />
                    <ChevronRight className='text-zinc-500 group-hover:text-[#8A78BF]' />
                  </div>

                  <div>
                    <h3 className='text-2xl font-bold'>{category.title}</h3>
                    <p className='mt-2 text-sm text-zinc-400'>
                      {category.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ABOUT / CALL TO ACTION */}
      <section
        id='about'
        className='mx-auto max-w-7xl scroll-mt-24 px-6 py-20'
      >
        <div
          className='relative isolate flex min-h-[440px] items-center overflow-hidden rounded-[36px] border border-white/5 bg-cover bg-center px-8 py-16 sm:px-14 lg:px-20'
          style={{
            backgroundImage:
              "url('/images/scott-webb-xwMlVSqP20U-unsplash.jpg')",
          }}
        >
          <div className='absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/30 to-black/35' />
          <div className='absolute inset-0 -z-10 bg-black/20' />

          <div className='max-w-2xl'>
            <p className='text-sm font-bold uppercase tracking-[0.22em] text-[#8A78BF]'>
              Your next chapter starts here
            </p>

            <h2 className='mt-6 text-5xl font-black leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl'>
              Stronger than
              <br />
              yesterday.
            </h2>

            <p className='mt-6 max-w-lg text-base leading-relaxed text-white/70 sm:text-lg'>
              Take control of your fitness. Build better habits. Unlock your
              potential with Rep Almanac.
            </p>

            <Link
              href='/signup'
              className='mt-9 inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6] to-[#3B82F6] px-8 py-4 font-bold text-black transition hover:scale-[1.03]'
            >
              Join Rep Almanac
              <ArrowRight size={20} />
            </Link>
          </div>
        </div>
      </section>
      {/* FOOTER */}
      <footer className='border-t border-white/10'>
        <div className='mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-10 md:flex-row'>
          <Link
            href='/'
            className='flex items-center gap-2'
          >
            <Activity
              size={26}
              className='text-[#8B5CF6]'
            />
            <span className='text-xl font-black'>
              Rep<span className='text-[#8B5CF6]'>Almanac</span>
            </span>
          </Link>

          <div className='flex gap-6 text-sm text-zinc-500'>
            <Link
              href='/privacy'
              className='hover:text-white'
            >
              Privacy
            </Link>
            <Link
              href='/terms'
              className='hover:text-white'
            >
              Terms
            </Link>
            <Link
              href='/contact'
              className='hover:text-white'
            >
              Contact
            </Link>
          </div>

          <p className='text-xs text-zinc-600'>
            &copy; 2026 Rep Almanac. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
