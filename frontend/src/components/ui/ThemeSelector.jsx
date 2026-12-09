// ============================================================
// ThemeSelector.jsx
// Dropdown for picking a color scheme (Default / Clubhouse /
// Study Slate / Board Contrast) — independent from the existing
// light/dark toggle, which stays untouched. Used in both the
// public Navbar and the admin Topbar.
//
// Each scheme is previewed with a small two-swatch chip (its
// primary accent + its board-square colors) so the choice is
// visual, not just a text label.
// ============================================================

import { useState, useRef, useEffect } from "react";
import { Palette, Check } from "lucide-react";
import { cn } from "@utils/cn";
import useUiStore, { COLOR_SCHEMES } from "@store/uiStore";

// Swatch preview colors per scheme — intentionally hardcoded here
// (rather than read from CSS vars) so the picker can show every
// option's colors simultaneously, regardless of which one is
// currently active on the page.
const PREVIEW = {
  default: { accent: "#15b18b", light: "#F0D9B5", dark: "#B58863" },
  clubhouse: { accent: "#C89B4A", light: "#EDE0C8", dark: "#7A5236" },
  slate: { accent: "#E0A63A", light: "#E8E4DC", dark: "#5B6668" },
  boardContrast: { accent: "#6B4A2E", light: "#F0E4C8", dark: "#6B4A2E" },
};

export default function ThemeSelector() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { colorScheme, setColorScheme } = useUiStore();

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        aria-label="Choose color theme"
        aria-expanded={open}
      >
        <Palette className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-56 rounded-lg border border-border bg-popover shadow-card-hover py-1.5 z-50 animate-slide-down"
          role="menu"
        >
          <p className="px-3 pt-1.5 pb-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
            Theme
          </p>
          {COLOR_SCHEMES.map((scheme) => {
            const preview = PREVIEW[scheme.id];
            const active = colorScheme === scheme.id;
            return (
              <button
                key={scheme.id}
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setColorScheme(scheme.id);
                  setOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-foreground hover:bg-secondary",
                )}
              >
                {/* Swatch chip: accent + two board squares */}
                <span className="flex items-center gap-1 shrink-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10"
                    style={{ backgroundColor: preview.accent }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-black/10"
                    style={{ backgroundColor: preview.light }}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-sm border border-black/10"
                    style={{ backgroundColor: preview.dark }}
                  />
                </span>
                <span className="flex-1 text-left">{scheme.label}</span>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
