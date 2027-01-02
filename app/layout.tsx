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

const description =
  "Intelligent workout planning, personalized strength training and performance tracking. Build strength, track your progress and train smarter with Rep Almanac.";

export const metadata: Metadata = {
  metadataBase: new URL("https://syntrafit.app"),
  title: {
    default: "Rep Almanac | Train Smarter. Become Stronger.",
    template: "%s | Rep Almanac",
  },
  description,
  applicationName: "Rep Almanac",
  verification: {
    google: "oQZ5PqHrv-CvQCG_xAPc1ZiTj_LcaGhDCzlc1rCGJnM",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Rep Almanac",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    type: "website",
    locale: "en_CA",
    siteName: "Rep Almanac",
    title: "Rep Almanac | Train Smarter. Become Stronger.",
    description:
      "Personalized workout planning, strength training and performance tracking. Train smarter with Rep Almanac.",
    url: "https://syntrafit.app",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rep Almanac | Train Smarter. Become Stronger.",
    description:
      "Personalized workout planning, strength training and performance tracking with Rep Almanac.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang='en'
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className='min-h-full flex flex-col'>
        <script
          type='application/ld+json'
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              name: "Rep Almanac",
              applicationCategory: "HealthApplication",
              operatingSystem: "Web",
              url: "https://syntrafit.app",
              description,
            }),
          }}
        />
        <ServiceWorkerRegistration />
        {children}
      </body>
    </html>
  );
}
