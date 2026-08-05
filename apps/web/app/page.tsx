import { Faq } from "@/components/home/Faq";
import { Features } from "@/components/home/Features";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PlatformRail } from "@/components/home/PlatformRail";

export default function HomePage() {
  return (
    <>
      <Hero />
      <PlatformRail />
      <Features />
      <HowItWorks />
      <Faq />
    </>
  );
}
