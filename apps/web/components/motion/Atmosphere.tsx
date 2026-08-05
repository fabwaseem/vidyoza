"use client";

/**
 * Fixed cinematic backdrop: drifting aurora blobs, a masked grid and a
 * vignette. Pure CSS animation — cheap to render, sits behind everything.
 */
export function Atmosphere() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Aurora blobs */}
      <div
        className="animate-aurora absolute -top-[20%] left-[8%] h-[55vmax] w-[55vmax] rounded-full opacity-35 blur-[110px]"
        style={{
          background:
            "radial-gradient(closest-side, oklch(0.55 0.24 300 / 55%), transparent 70%)",
        }}
      />
      <div
        className="animate-aurora absolute -right-[12%] top-[25%] h-[45vmax] w-[45vmax] rounded-full opacity-30 blur-[100px]"
        style={{
          background:
            "radial-gradient(closest-side, oklch(0.7 0.16 195 / 45%), transparent 70%)",
          animationDelay: "-8s",
          animationDuration: "30s",
        }}
      />
      <div
        className="animate-aurora absolute bottom-[-25%] left-[30%] h-[40vmax] w-[40vmax] rounded-full opacity-25 blur-[120px]"
        style={{
          background:
            "radial-gradient(closest-side, oklch(0.6 0.2 260 / 45%), transparent 70%)",
          animationDelay: "-16s",
          animationDuration: "36s",
        }}
      />

      {/* Grid */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(to right, oklch(1 0 0 / 12%) 1px, transparent 1px), linear-gradient(to bottom, oklch(1 0 0 / 12%) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage:
            "radial-gradient(ellipse 90% 60% at 50% 0%, black 30%, transparent 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 90% 60% at 50% 0%, black 30%, transparent 75%)",
        }}
      />

      {/* Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 120% 90% at 50% 40%, transparent 55%, oklch(0.1 0.01 270 / 75%) 100%)",
        }}
      />
    </div>
  );
}
