import { cn } from "@/lib/utils";

/*
  The atmosphere behind the hero.

  Layered back to front: a deep base, three slow-drifting light masses, a very
  slow conic sweep that reads as a moving light source, a centre lift under the
  content, a radially-masked grid for structure, a vignette, and film grain.

  Everything animated is transform-only, so it stays on the compositor: no
  canvas, no WebGL, nothing blocking first paint. Reduced-motion callers get the
  same composition, frozen.
*/
export function ShaderField({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "grain pointer-events-none absolute inset-0 overflow-hidden bg-[var(--field-base)]",
        className,
      )}
    >
      {/* Ember mass — the warm centre of gravity, upper left. */}
      <div className="absolute -left-[20%] -top-[30%] h-[100vh] w-[80vw] animate-[field-drift-a_30s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,var(--field-ember),transparent_65%)] blur-[110px] will-change-transform" />

      {/* Amber mass — lifts the opposite corner so the field has a diagonal. */}
      <div className="absolute -right-[25%] top-[10%] h-[90vh] w-[75vw] animate-[field-drift-b_38s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,var(--field-light),transparent_68%)] blur-[100px] will-change-transform" />

      {/* Deep mass — weights the base and keeps the lower half from flattening. */}
      <div className="absolute -bottom-[35%] left-[8%] h-[75vh] w-[85vw] animate-[field-drift-c_46s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle,var(--field-sand),transparent_66%)] blur-[120px] will-change-transform" />

      {/* Conic sweep — one rotation every two minutes; felt, not seen. */}
      <div className="absolute left-1/2 top-1/2 aspect-square w-[160vw] -translate-x-1/2 -translate-y-1/2 animate-[field-sweep_120s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,var(--field-lift)_60deg,transparent_140deg,transparent_240deg,var(--field-lift)_300deg,transparent_360deg)] opacity-50 blur-[90px] will-change-transform" />

      {/* Centre lift — stops the middle, where the paste box sits, going dead. */}
      <div className="absolute left-1/2 top-1/2 h-[65vh] w-[75vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse,var(--field-lift),transparent_70%)] blur-[80px]" />

      <div className="field-grid absolute inset-0" />
      <div className="field-vignette absolute inset-0" />

      {/* Dissolve into the page background so the section boundary disappears. */}
      <div className="absolute inset-x-0 bottom-0 h-56 bg-[linear-gradient(to_bottom,transparent,var(--bg))]" />
    </div>
  );
}
