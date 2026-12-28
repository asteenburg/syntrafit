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
  metadataBase: new URL("https://syntrafit.app"),
  title: {
    default: "SyntraFit | Train Smarter. Become Stronger.",
    template: "%s | SyntraFit",
  },
  description:
    "Intelligent workout planning, personalized fitness and performance tracking. Build strength, track your progress and train smarter with SyntraFit.",
  applicationName: "SyntraFit",
  verification: {
    google: "oQZ5PqHrv-CvQCG_xAPc1ZiTj_LcaGhDCzlc1rCGJnM",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "SyntraFit",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    type: "website",
    locale: "en_CA",
    siteName: "SyntraFit",
    title: "SyntraFit | Train Smarter. Become Stronger.",
    description:
      "Personalized workout planning, strength training and performance tracking. Train smarter with SyntraFit.",
    url: "https://syntrafit.app",
  },
  twitter: {
    card: "summary_large_image",
    title: "SyntraFit | Train Smarter. Become Stronger.",
    description:
      "Personalized workout planning, strength training and performance tracking.",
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
