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
        className="group flex h-12 w-full items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 text-left text-sm font-medium text-charcoal transition hover:border-charcoal/30 focus-visible:border-teal focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal/15"
        onClick={() => setOpen((c) => !c)}
        type="button"
      >
        <span className={selected ? "text-ink" : "text-ink-soft"}>
          {selected?.label ?? placeholder}
        </span>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mist text-charcoal transition group-hover:bg-teal-soft group-hover:text-teal-deep">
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
          className="absolute left-0 z-30 mt-2 w-full overflow-hidden rounded-2xl border border-border bg-cream p-1.5 shadow-soft"
          role="listbox"
        >
          {normalized.map((option) => {
            const active = option.value === value;
            return (
              <button
                aria-selected={active}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                  active
                    ? "bg-teal-soft font-semibold text-teal-deep"
                    : "font-medium text-ink-soft hover:bg-mist hover:text-charcoal"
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
