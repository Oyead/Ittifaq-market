"use client";

import { useEffect, useState } from "react";

type Palette = "market" | "warm";

const STORAGE_PALETTE = "ittifaq.palette";
const STORAGE_LABELS = "ittifaq.platform-labels";

export function ViewControls() {
  const [palette, setPalette] = useState<Palette>("market");
  const [labels, setLabels] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storedPalette = window.localStorage.getItem(STORAGE_PALETTE);
      const storedLabels = window.localStorage.getItem(STORAGE_LABELS);
      const nextPalette: Palette = storedPalette === "warm" ? "warm" : "market";
      const nextLabels = storedLabels === "on";

      setPalette(nextPalette);
      setLabels(nextLabels);
      document.documentElement.dataset.palette = nextPalette;
      document.documentElement.dataset.platformLabels = nextLabels ? "on" : "off";
      setReady(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  function applyPalette(next: Palette) {
    setPalette(next);
    document.documentElement.dataset.palette = next;
    window.localStorage.setItem(STORAGE_PALETTE, next);
  }

  function toggleLabels() {
    const next = !labels;
    setLabels(next);
    document.documentElement.dataset.platformLabels = next ? "on" : "off";
    window.localStorage.setItem(STORAGE_LABELS, next ? "on" : "off");
  }

  return (
    <div className="fixed bottom-24 right-4 z-[70] flex flex-col items-end gap-2 md:bottom-6">
      <button
        aria-label={`Switch to ${palette === "market" ? "warm sand" : "cool mist"} palette`}
        aria-pressed={palette === "warm"}
        className="group flex items-center gap-2 rounded-full border border-line bg-white/95 py-2 pl-2 pr-3 text-xs font-semibold text-charcoal shadow-card backdrop-blur transition hover:border-charcoal/30"
        onClick={() => applyPalette(palette === "market" ? "warm" : "market")}
        title="Switch palette"
        type="button"
      >
        <span className="flex items-center gap-1">
          <span
            className={`h-5 w-5 rounded-full border-2 border-white shadow-sm ${
              palette === "market" ? "bg-mist ring-2 ring-teal" : "bg-mist"
            }`}
          />
          <span
            className={`h-5 w-5 rounded-full border-2 border-white shadow-sm ${
              palette === "warm" ? "bg-copper-soft ring-2 ring-copper" : "bg-copper-soft"
            }`}
          />
        </span>
        <span className="hidden sm:inline">{palette === "market" ? "Mist" : "Sand"}</span>
      </button>

      <button
        aria-label={labels ? "Hide platform labels" : "Show platform labels"}
        aria-pressed={labels}
        className={`flex items-center gap-2 rounded-full border py-2 pl-3 pr-3 text-xs font-semibold shadow-card backdrop-blur transition ${
          labels
            ? "border-[#E3C24D] bg-[#F8DE7E] text-charcoal"
            : "border-line bg-white/95 text-ink-soft hover:border-charcoal/30 hover:text-charcoal"
        } ${ready ? "" : "pointer-events-none opacity-60"}`}
        onClick={toggleLabels}
        title="Show which platform each section borrows from"
        type="button"
      >
        <span className="grid h-5 w-5 place-items-center rounded-full bg-charcoal text-[0.58rem] font-black text-[#F8DE7E]">
          Aa
        </span>
        <span className="hidden sm:inline">Labels</span>
      </button>
    </div>
  );
}
