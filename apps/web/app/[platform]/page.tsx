import { PLATFORMS, PLATFORM_META, type Platform } from "@vidyoza/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlatformHero } from "@/components/downloader/PlatformHero";
import { Faq } from "@/components/home/Faq";
import { HowItWorks } from "@/components/home/HowItWorks";

type Params = { platform: string };

export function generateStaticParams(): Params[] {
  return PLATFORMS.map((p) => ({ platform: PLATFORM_META[p].slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { platform } = await params;
  const meta = PLATFORM_META[platform as Platform];
  if (!meta) return {};
  return {
    title: `${meta.name} Video Downloader`,
    description: `Download ${meta.name} videos in any quality — HD, 4K or audio-only. Free, fast and without watermarks.`,
    alternates: { canonical: `/${meta.slug}` },
  };
}

export default async function PlatformPage({ params }: { params: Promise<Params> }) {
  const { platform } = await params;
  if (!PLATFORMS.includes(platform as Platform)) notFound();

  return (
    <>
      <PlatformHero platform={platform as Platform} />
      <HowItWorks />
      <Faq />
    </>
  );
}
