import {
  MinusSignIcon,
  SquareIcon,
  Cancel01Icon,
} from "hugeicons-react";
import {
  closeWindow,
  maximizeWindow,
  minimizeWindow,
} from "@/lib/api";

export function Titlebar() {
  return (
    <header className="drag-region h-8 w-full flex items-center justify-end px-2 select-none z-30 shrink-0">
      {/* Window Controls */}
      <div className="no-drag-region flex items-center gap-0.5">
        <button
          type="button"
          onClick={minimizeWindow}
          title="Minimize"
          className="flex size-6 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--line-strong)] hover:text-[var(--fg)] transition-colors cursor-pointer"
        >
          <MinusSignIcon size={13} />
        </button>
        <button
          type="button"
          onClick={maximizeWindow}
          title="Maximize"
          className="flex size-6 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--line-strong)] hover:text-[var(--fg)] transition-colors cursor-pointer"
        >
          <SquareIcon size={11} />
        </button>
        <button
          type="button"
          onClick={closeWindow}
          title="Close"
          className="flex size-6 items-center justify-center rounded-md text-[var(--muted)] hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
        >
          <Cancel01Icon size={12} />
        </button>
      </div>
    </header>
  );
}
