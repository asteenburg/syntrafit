"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import MemberSearchButton from "@/components/layout/MemberSearchButton";
import { createClient } from "@/lib/supabase/client";

import {
  Activity,
  LayoutDashboard,
  Dumbbell,
  Zap,
  BookOpen,
  ChartNoAxesCombined,
  Target,
  Ruler,
  User,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Mountain,
} from "lucide-react";

const navigation = [
  {
    title: "Training",
    items: [
      {
        name: "Home",
        href: "/dashboard",
        icon: User,
        enabled: true,
      },
      {
        name: "Generate",
        href: "/generator",
        icon: Zap,
        enabled: true,
      },
      {
        name: "Workouts",
        href: "/workouts",
        icon: Dumbbell,
        enabled: true,
      },
      {
        name: "Exercises",
        href: "/exercises",
        icon: BookOpen,
        enabled: true,
      },
    ],
  },
  {
    title: "Performance",
    items: [
      {
        name: "Progress",
        href: "/progress",
        icon: ChartNoAxesCombined,
        enabled: true,
      },
      {
        name: "Goals",
        href: "/goals",
        icon: Target,
        enabled: true,
      },
      {
        name: "Measurements",
        href: "/measurements",
        icon: Ruler,
        enabled: true,
      },
    ],
  },
  {
    title: "Community",
    items: [
      {
        name: "Feed",
        href: "/feed",
        icon: Activity,
        enabled: true,
      },
      {
        name: "Find Members",
        href: "/members",
        icon: Users,
        enabled: true,
      },
      {
        name: "Following",
        href: "/following",
        icon: Users,
        enabled: true,
      },
    ],
  },
  {
    title: "Account",
    items: [
      {
        name: "Profile",
        href: "/profile",
        icon: User,
        enabled: true,
      },
      {
        name: "Settings",
        href: "/settings",
        icon: Settings,
        enabled: true,
      },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    setError("");

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signOut();

      if (error) {
        setError(error.message);
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className='hidden lg:contents'>
      <header className='sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#09090D]/95 px-4 backdrop-blur-xl sm:px-6'>
        <div className='flex items-center gap-3 sm:gap-4'>
          <button
            type='button'
            onClick={() => setOpen(true)}
            aria-label='Open menu'
            aria-expanded={open}
            className='rounded-xl p-2 text-[#9292A1] transition hover:bg-white/5 hover:text-white'
          >
            <Menu size={22} />
          </button>

          <Link
            href='/dashboard'
            aria-label='Rep Almanac home'
            className='group flex items-center gap-2.5'
          >
            <Mountain
              size={29}
              strokeWidth={2.2}
              className='shrink-0 text-[#A78BFA] transition-colors group-hover:text-[#60A5FA]'
            />

            <span className='whitespace-nowrap text-sm font-black tracking-[0.12em] sm:text-base'>
              <span className='text-white'>REP</span>{" "}
              <span className='bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6] to-[#3B82F6] bg-clip-text text-transparent'>
                ALMANAC
              </span>
            </span>
          </Link>
        </div>

        <MemberSearchButton />
      </header>

      {open && (
        <div
          aria-hidden='true'
          onClick={() => setOpen(false)}
          className='fixed inset-0 z-40 bg-black/60'
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/10 bg-[#111111] transition-all duration-300 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <button
          type='button'
          onClick={() => setOpen(false)}
          aria-label='Close menu'
          className='absolute right-3 top-3 rounded-lg p-2 text-zinc-400 hover:text-white'
        >
          <X size={20} />
        </button>

        {/* Logo */}
        <div className='px-6 py-8'>
          <Link
            href='/dashboard'
            className='flex items-center gap-2'
          >
            <Mountain
              size={29}
              strokeWidth={2.2}
              className='shrink-0 text-[#A78BFA] transition-colors group-hover:text-[#60A5FA]'
            />

            <span className='whitespace-nowrap text-sm font-black tracking-[0.12em] sm:text-base'>
              <span className='text-white'>REP</span>{" "}
              <span className='bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6] to-[#3B82F6] bg-clip-text text-transparent'>
                ALMANAC
              </span>
            </span>
          </Link>
        </div>

        {/* Navigation */}
        <nav
          aria-label='Main navigation'
          className='flex-1 space-y-8 overflow-y-auto px-4 py-2'
        >
          {navigation.map((group) => (
            <div key={group.title}>
              <p className='mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-zinc-500'>
                {group.title}
              </p>

              <div className='space-y-1'>
                {group.items.map((item) => {
                  const active =
                    pathname === item.href ||
                    pathname.startsWith(item.href + "/");

                  const Icon = item.icon;

                  if (!item.enabled) {
                    return (
                      <div
                        key={item.name}
                        aria-disabled='true'
                        title='Coming soon'
                        className='flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-zinc-600'
                      >
                        <Icon size={20} />
                        {item.name}
                      </div>
                    );
                  }

                  return (
                    <Link
                      onClick={() => setOpen(false)}
                      key={item.name}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                        active
                          ? " bg-gradient-to-r from-[#A78BFA] via-[#8B5CF6] to-[#3B82F6] text-black shadow-[0_6px_18px_-6px_rgba(164,255,0,0.25)]"
                          : "text-zinc-400 hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <Icon size={20} />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sign out */}
        <div className='border-t border-white/10 p-4'>
          {error && (
            <p
              role='alert'
              className='mb-3 text-xs text-red-400'
            >
              {error}
            </p>
          )}

          <button
            type='button'
            onClick={handleSignOut}
            disabled={signingOut}
            className='flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-zinc-400 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50'
          >
            <LogOut size={20} />

            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </aside>
    </div>
  );
}
