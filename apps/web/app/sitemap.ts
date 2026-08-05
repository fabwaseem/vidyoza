import { PLATFORMS, PLATFORM_META } from "@vidyoza/shared";
import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: siteUrl, lastModified: now, changeFrequency: "weekly", priority: 1 },
    ...PLATFORMS.map((p) => ({
      url: `${siteUrl}/${PLATFORM_META[p].slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    { url: `${siteUrl}/downloads`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
  ];
}
