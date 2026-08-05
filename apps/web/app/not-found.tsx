import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <section className="relative flex min-h-dvh flex-col items-center justify-center pt-24 text-center">
      <div className="shell">
        <p className="heading text-gradient text-8xl font-extrabold sm:text-9xl">404</p>
        <h1 className="heading mt-4 text-2xl font-bold uppercase tracking-tight">
          This page drifted away
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
          The link you followed doesn&apos;t exist. Head back and grab a video instead.
        </p>
        <div className="mt-8 flex justify-center">
          <Link href="/">
            <Button size="lg">Back to home</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
