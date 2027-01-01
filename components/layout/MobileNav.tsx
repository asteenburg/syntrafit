"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

import {
  Dumbbell,
  Zap,
  BookOpen,
  User,
  Settings,
  House,
  Activity,
} from "lucide-react";

const navigation = [
  {
    name: "Home",
    href: "/dashboard",
    icon: House,
    enabled: true,
  },
  {
    name: "Feed",
    href: "/feed",
    icon: Activity,
    enabled: true,
  },
  {
    name: "Workouts",
    href: "/workouts",
    icon: Dumbbell,
    enabled: true,
  },
  {
    name: "Generate",
    href: "/generator",
    icon: Zap,
    enabled: true,
  },
  {
    name: "Exercises",
    href: "/exercises",
    icon: BookOpen,
    enabled: true,
  },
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
];

export default function MobileNav() {
  const pathname = usePathname();

  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    async function loadUser() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setUserId(user?.id ?? null);
    }

    loadUser();
  }, []);

  return (
    <nav
      aria-label='Mobile navigation'
      className='fixed inset-x-0 bottom-0 z-50 px-3 pb-3 lg:hidden'
    >
      <div className='mx-auto flex max-w-md items-center justify-around rounded-[24px] border border-white/[0.10] bg-[#09090D]/95 px-1.5 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-2xl'>
        {navigation.map((item) => {
          const Icon = item.icon;
          const href = item.href;
          const active = pathname === href || pathname.startsWith(href + "/");

          const isGenerator = item.name === "Generate";

          const content = (
            <>
              <div
                className={`relative flex h-10 w-10 items-center justify-center rounded-2xl transition-all duration-200 ${
                  isGenerator
                    ? "border border-violet-400/30 bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] text-white shadow-[0_4px_16px_rgba(139,92,246,0.30)]"
                    : active
                      ? "bg-gradient-to-br from-[#8B5CF6]/20 to-[#3B82F6]/15 text-white"
                      : "text-[#9292A1] hover:text-white"
                }`}
              >
                <Icon
                  size={20}
                  strokeWidth={active ? 2.2 : 1.8}
                />

                {active && !isGenerator && (
                  <span className='absolute -bottom-1 h-1 w-1 rounded-full bg-[#8B5CF6]' />
                )}
              </div>

              <span
                className={`whitespace-nowrap text-[10px] font-medium tracking-tight transition-colors ${
                  active || isGenerator ? "text-white" : "text-[#9292A1]"
                }`}
              >
                {item.name}
              </span>
            </>
          );

          if (!item.enabled) {
            return (
              <div
                key={item.name}
                aria-disabled='true'
                title='Coming soon'
                className='flex flex-1 cursor-not-allowed flex-col items-center gap-1'
              >
                {content}
              </div>
            );
          }

          return (
            <Link
              key={item.name}
              href={href}
              aria-current={active ? "page" : undefined}
              className='flex flex-1 flex-col items-center gap-1'
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
