import { ShaderField } from "@/components/motion/ShaderField";
import { RollLink } from "@/components/ui/RollButton";

export default function NotFound() {
  return (
    <section className="relative isolate flex min-h-dvh items-center overflow-hidden">
      <ShaderField />

      <div className="relative z-10 w-full pt-32 pb-20">
        <div className="shell flex flex-col items-center text-center">
          <p className="tabular font-mono text-[13px] text-accent">404</p>

          <h1 className="display mt-5 max-w-[14ch] text-[clamp(2.25rem,8vw,4.4rem)] text-fg">
            This page doesn&apos;t exist.
          </h1>

          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-muted sm:text-[17px]">
            The link you followed leads nowhere. Head back and grab a video instead.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <RollLink href="/#downloader" variant="ember">
              Back to the box
            </RollLink>
            <RollLink href="/downloads" variant="paper">
              Your downloads
            </RollLink>
          </div>
        </div>
      </div>
    </section>
  );
}
