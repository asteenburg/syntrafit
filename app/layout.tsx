import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Geist, Geist_Mono } from "next/font/google";
import ServiceWorkerRegistration from "@/components/layout/pwa/ServiceWorkerRegistration";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SyntraFit | Train Smarter. Become Stronger.",
  description:
    "Intelligent workout planning, personalized fitness and performance tracking. Unlock your potential with SyntraFit.",
  applicationName: "SyntraFit",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "SyntraFit",
    statusBarStyle: "black-translucent",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang='en'
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className='min-h-full flex flex-col'>
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
