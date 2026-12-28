import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/login",
          "/signup",
          "/dashboard",
          "/workouts",
          "/generator",
          "/exercises",
          "/followers",
          "/following",
          "/members",
          "/profile",
          "/progress",
          "/goals",
          "/measurements",
          "/workout-history",
          "/privacy",
          "/terms",
          "/acceptable-use",
        ],
      },
      {
        userAgent: "GPTBot",
        disallow: "/",
      },
    ],
    sitemap: "https://syntrafit.app/sitemap.xml",
    host: "https://syntrafit.app",
  };
}
