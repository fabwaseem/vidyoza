/**
 * Supported platforms and URL detection shared by API and web.
 */
export const PLATFORMS = ["youtube", "instagram", "tiktok", "twitter", "facebook"] as const;

export type Platform = (typeof PLATFORMS)[number];

export interface PlatformMeta {
  id: Platform;
  name: string;
  /** Route slug used by the web app (`/youtube`, ...). */
  slug: string;
  /** Brand accent color used by the UI. */
  color: string;
  domains: string[];
  example: string;
  comingSoon?: boolean;
}

export const PLATFORM_META: Record<Platform, PlatformMeta> = {
  youtube: {
    id: "youtube",
    name: "YouTube",
    slug: "youtube",
    color: "#ff0033",
    domains: ["youtube.com", "youtu.be", "music.youtube.com"],
    example: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  },
  instagram: {
    id: "instagram",
    name: "Instagram",
    slug: "instagram",
    color: "#e1306c",
    domains: ["instagram.com", "instagr.am"],
    example: "https://www.instagram.com/reel/Cxyz.../",
  },
  tiktok: {
    id: "tiktok",
    name: "TikTok",
    slug: "tiktok",
    color: "#25f4ee",
    domains: ["tiktok.com", "vm.tiktok.com"],
    example: "https://www.tiktok.com/@user/video/1234567890",
  },
  twitter: {
    id: "twitter",
    name: "X / Twitter",
    slug: "twitter",
    color: "#1d9bf0",
    domains: ["twitter.com", "x.com", "t.co"],
    example: "https://x.com/user/status/1234567890",
  },
  facebook: {
    id: "facebook",
    name: "Facebook",
    slug: "facebook",
    color: "#1877f2",
    domains: ["facebook.com", "fb.watch", "fb.com", "m.facebook.com"],
    example: "https://www.facebook.com/watch?v=1234567890",
  },
};

const URL_PATTERNS: Record<Platform, RegExp[]> = {
  youtube: [
    /^(https?:\/\/)?(www\.|m\.|music\.)?youtube\.com\/(watch\?v=|shorts\/|embed\/|live\/|playlist\?list=)[\w-]+/i,
    /^(https?:\/\/)?youtu\.be\/[\w-]+/i,
  ],
  instagram: [/^(https?:\/\/)?(www\.)?instagram\.com\/(p|reel|reels|tv|stories)\/[\w.-]+/i],
  tiktok: [
    /^(https?:\/\/)?(www\.|m\.)?tiktok\.com\/@[\w.-]+\/(video|photo)\/\d+/i,
    /^(https?:\/\/)?(vm|vt)\.tiktok\.com\/[\w-]+/i,
    /^(https?:\/\/)?(www\.)?tiktok\.com\/t\/[\w-]+/i,
  ],
  twitter: [/^(https?:\/\/)?(www\.|mobile\.)?(twitter|x)\.com\/[\w]+\/status\/\d+/i],
  facebook: [
    /^(https?:\/\/)?(www\.|m\.|web\.)?facebook\.com\/.+\/videos\/.+/i,
    /^(https?:\/\/)?(www\.|m\.|web\.)?facebook\.com\/(watch|reel|share)[/?].+/i,
    /^(https?:\/\/)?fb\.watch\/[\w-]+/i,
  ],
};

/** Returns the platform a URL belongs to, or null when unsupported. */
export function detectPlatform(url: string): Platform | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  for (const platform of PLATFORMS) {
    if (URL_PATTERNS[platform].some((re) => re.test(trimmed))) return platform;
  }
  // Fallback: match on hostname for shortened/odd links.
  try {
    const { hostname } = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    for (const platform of PLATFORMS) {
      if (
        PLATFORM_META[platform].domains.some(
          (d) => hostname === d || hostname.endsWith(`.${d}`),
        )
      ) {
        return platform;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
