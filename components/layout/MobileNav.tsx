"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

import {
  LayoutDashboard,
  Dumbbell,
  Zap,
  BookOpen,
  User,
  Users,
  Book,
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
      <div className='mx-auto flex max-w-md items-center justify-around rounded-full border border-white/10 bg-[#171717]/95 px-2 py-2 shadow-2xl backdrop-blur-xl'>
        {navigation.map((item) => {
          const Icon = item.icon;
          const href = item.href;
          const active = pathname === href || pathname.startsWith(href + "/");

          const isGenerator = item.name === "Generate";

          const content = (
            <>
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full ${
                  isGenerator
                    ? "border border-[#C6FF4D]/50 bg-gradient-to-r from-[#B8FF2C] via-[#A4FF00] to-[#8CE800] text-black shadow-[0_6px_18px_-6px_rgba(164,255,0,0.25)]"
                    : active
                      ? "text-[#A4FF00]"
                      : "text-zinc-500"
                }`}
              >
                <Icon size={22} />
              </div>

              <span
                className={`text-[10px] font-medium ${
                  active ? "text-[#A4FF00]" : "text-zinc-500"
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
