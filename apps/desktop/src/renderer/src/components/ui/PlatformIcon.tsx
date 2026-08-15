import type { Platform } from "@vidyoza/shared";
import {
  YoutubeLogo,
  InstagramLogo,
  TiktokLogo,
  TwitterLogo,
  FacebookLogo,
  VideoCamera,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface PlatformIconProps {
  platform: Platform | string;
  size?: number;
  weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
  className?: string;
}

export function PlatformIcon({
  platform,
  size = 20,
  weight = "fill",
  className,
}: PlatformIconProps) {
  switch (platform) {
    case "youtube":
      return <YoutubeLogo size={size} weight={weight} className={cn("text-[#ff0033]", className)} />;
    case "instagram":
      return <InstagramLogo size={size} weight={weight} className={cn("text-[#e1306c]", className)} />;
    case "tiktok":
      return <TiktokLogo size={size} weight={weight} className={cn("text-[#25f4ee]", className)} />;
    case "twitter":
      return <TwitterLogo size={size} weight={weight} className={cn("text-[#1d9bf0]", className)} />;
    case "facebook":
      return <FacebookLogo size={size} weight={weight} className={cn("text-[#1877f2]", className)} />;
    default:
      return <VideoCamera size={size} weight={weight} className={cn("text-muted", className)} />;
  }
}
