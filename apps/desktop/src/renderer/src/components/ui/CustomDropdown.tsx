import { useState, useRef, useEffect } from "react";
import { ArrowDown01Icon, Tick01Icon } from "hugeicons-react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";

export interface DropdownOption<T = string> {
  value: T;
  label: string;
  badge?: string;
  icon?: React.ReactNode;
  description?: string;
}

interface CustomDropdownProps<T = string> {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  label?: string;
  icon?: React.ReactNode;
  className?: string;
  menuClassName?: string;
}

export function CustomDropdown<T extends string = string>({
  value,
  options,
  onChange,
  label,
  icon,
  className,
  menuClassName,
}: CustomDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div ref={dropdownRef} className={cn("relative inline-block text-left select-none", className)}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-sunk)] px-3 py-1.5 text-xs font-bold text-[var(--fg)] border transition-all cursor-pointer",
          isOpen
            ? "border-[var(--accent)] ring-1 ring-[var(--accent)]/30 bg-[var(--surface)]"
            : "border-[var(--line)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-hover)]",
        )}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          {icon && <span className="text-[var(--accent)] shrink-0">{icon}</span>}
          {label && <span className="text-[var(--muted)] font-normal">{label}:</span>}
          <span className="font-mono truncate">{selectedOption?.label}</span>
          {selectedOption?.badge && (
            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.2 text-[9px] font-mono font-bold text-[var(--accent)]">
              {selectedOption.badge}
            </span>
          )}
        </div>

        <ArrowDown01Icon
          size={13}
          className={cn(
            "text-[var(--muted)] transition-transform duration-200 shrink-0",
            isOpen && "rotate-180 text-[var(--accent)]",
          )}
        />
      </button>

      {/* Floating Menu Popover */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className={cn(
              "absolute left-0 top-full mt-1.5 z-50 min-w-[180px] max-h-60 overflow-y-auto rounded-lg bg-[var(--surface)] p-1 border border-[var(--line-strong)] shadow-xl backdrop-blur-lg",
              menuClassName,
            )}
          >
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-xs font-mono transition-colors cursor-pointer text-left",
                    isSelected
                      ? "bg-[var(--accent-soft)] text-[var(--accent)] font-bold"
                      : "text-[var(--fg)] hover:bg-[var(--surface-sunk)]",
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {option.icon && <span className="shrink-0">{option.icon}</span>}
                    <div className="truncate">
                      <div>{option.label}</div>
                      {option.description && (
                        <div className="text-[10px] text-[var(--muted)] font-sans">
                          {option.description}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {option.badge && (
                      <span className="rounded bg-[var(--surface-sunk)] px-1.5 py-0.2 text-[9px] font-mono text-[var(--muted)] border border-[var(--line)]">
                        {option.badge}
                      </span>
                    )}
                    {isSelected && <Tick01Icon size={13} className="text-[var(--accent)]" />}
                  </div>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
