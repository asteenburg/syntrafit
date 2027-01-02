import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your Rep Almanac account and start training smarter.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function SignupLayout({ children }: { children: ReactNode }) {
  return children;
}
