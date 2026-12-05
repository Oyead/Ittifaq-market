"use client";

import { useEffect, useRef, useState } from "react";

type Option = { label: string; value: string };

export function MarketSelect({
  name,
  defaultValue,
  options,
  placeholder = "Select",
  className = "",
  onValueChange,
}: {
  name?: string;
  defaultValue?: string;
  options: Option[] | string[];
  placeholder?: string;
  className?: string;
  onValueChange?: (value: string) => void;
}) {
  const normalized: Option[] = options.map((o) =>
    typeof o === "string" ? { label: o, value: o } : o,
  );
  const initial =
    normalized.find((o) => o.value === defaultValue)?.value ??
    normalized[0]?.value ??
    "";
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const selected = normalized.find((o) => o.value === value);

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      {name ? <input name={name} type="hidden" value={value} /> : null}
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        className="group flex min-h-12 w-full items-center justify-between gap-3 rounded-[0.95rem] border border-terracotta/28 bg-[rgba(255,250,242,0.72)] px-4 py-3 text-left text-sm font-medium text-ink shadow-[inset_0_2px_4px_rgba(43,36,30,0.06),inset_0_-1px_0_rgba(255,255,255,0.45)] transition hover:border-gold/70 focus-visible:border-gold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold/20"
        onClick={() => setOpen((c) => !c)}
        type="button"
      >
        <span className={selected ? "text-ink" : "text-ink-soft"}>
          {selected?.label ?? placeholder}
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-terracotta/10 text-terracotta transition group-hover:bg-terracotta/15">
          <svg
            aria-hidden="true"
            className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 16 16"
          >
            <path
              d="m4 6 4 4 4-4"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.75"
            />
          </svg>
        </span>
      </button>

      {open ? (
        <div
          className="absolute left-0 z-30 mt-2 w-full overflow-hidden rounded-2xl border border-terracotta/20 bg-cream p-1.5 shadow-market"
          role="listbox"
        >
          {normalized.map((option) => {
            const active = option.value === value;
            return (
              <button
                aria-selected={active}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                  active
                    ? "bg-gold/15 font-bold text-terracotta"
                    : "font-medium text-ink-soft hover:bg-sand/70 hover:text-terracotta"
                }`}
                key={option.value}
                onClick={() => {
                  setValue(option.value);
                  setOpen(false);
                  onValueChange?.(option.value);
                }}
                role="option"
                type="button"
              >
                <span>{option.label}</span>
                {active ? (
                  <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 16 16">
                    <path
                      d="m3 8.5 3 3 7-7"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="1.8"
                    />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
