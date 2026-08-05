import { Cta } from "@/components/home/Cta";
import { Faq } from "@/components/home/Faq";
import { Features } from "@/components/home/Features";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PlatformsMarquee } from "@/components/home/PlatformsMarquee";

export default function HomePage() {
  return (
    <>
      <Hero />
      <PlatformsMarquee />
      <Features />
      <HowItWorks />
      <Faq />
      <Cta />
    </>
  );
}
