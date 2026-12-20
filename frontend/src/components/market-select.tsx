"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

type Option = { label: string; value: string };

type SelectSize = "field" | "compact" | "pill";

const buttonSizes: Record<SelectSize, string> = {
  field:
    "h-12 w-full rounded-xl border border-line bg-white px-4 text-sm font-medium text-charcoal hover:border-charcoal/30 focus-visible:border-teal",
  compact:
    "h-8 w-auto rounded-lg bg-transparent ps-3 pe-1 text-xs font-semibold text-charcoal hover:bg-cream/70 focus-visible:bg-cream/70",
  pill:
    "h-9 w-auto rounded-lg border border-line bg-white ps-3 pe-1 text-sm font-semibold text-charcoal hover:border-charcoal/30 focus-visible:border-teal",
};

export function MarketSelect({
  name,
  value,
  defaultValue,
  options,
  placeholder,
  className = "",
  menuClassName = "",
  onValueChange,
  size = "field",
  align = "left",
  id,
  ariaLabel,
  disabled = false,
}: {
  name?: string;
  value?: string;
  defaultValue?: string;
  options: Option[] | string[];
  placeholder?: string;
  className?: string;
  menuClassName?: string;
  onValueChange?: (value: string) => void;
  size?: SelectSize;
  align?: "left" | "right";
  id?: string;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const t = useTranslations("Ui.Common");
  const normalized: Option[] = options.map((o) =>
    typeof o === "string" ? { label: o, value: o } : o,
  );
  const initial =
    normalized.find((o) => o.value === defaultValue)?.value ??
    normalized[0]?.value ??
    "";
  const [internalValue, setInternalValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const controlled = value !== undefined;
  const currentValue = controlled ? value : internalValue;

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

  const selected = normalized.find((o) => o.value === currentValue);
  const compact = size === "compact";

  function choose(nextValue: string) {
    if (!controlled) setInternalValue(nextValue);
    setOpen(false);
    onValueChange?.(nextValue);
  }

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      {name ? <input name={name} type="hidden" value={currentValue} /> : null}
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        className={`group flex items-center justify-between gap-2 text-start transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal/15 disabled:cursor-not-allowed disabled:opacity-60 ${buttonSizes[size]}`}
        disabled={disabled}
        id={id}
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span
          className={`truncate ${selected ? "text-ink" : "text-ink-soft"} ${
            compact ? "text-charcoal" : ""
          }`}
        >
          {selected?.label ?? placeholder ?? t("select")}
        </span>
        {compact ? (
          <svg
            aria-hidden="true"
            className={`shrink-0 text-ink-soft transition-transform ${
              open ? "rotate-180" : ""
            }`}
            fill="none"
            viewBox="0 0 16 16"
            style={{ width: "0.875em", height: "0.875em" }}
          >
            <path
              d="m4 6 4 4 4-4"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.75"
            />
          </svg>
        ) : (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-mist text-charcoal transition group-hover:bg-teal-soft group-hover:text-teal-deep">
            <svg
              aria-hidden="true"
              className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 16 16"
              style={{ width: "1em", height: "1em" }}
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
        )}
      </button>

      {open ? (
        <div
          className={`absolute top-[calc(100%+0.6rem)] z-50 overflow-hidden rounded-2xl border border-line bg-cream p-1.5 text-charcoal shadow-card ${
            align === "right" ? "end-0" : "start-0"
          } ${menuClassName || "w-full"}`}
          role="listbox"
        >
          {normalized.map((option) => {
            const active = option.value === currentValue;
            return (
              <button
                aria-selected={active}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start text-sm transition ${
                  active
                    ? "bg-teal-soft font-semibold text-teal-deep"
                    : "font-medium text-ink-soft hover:bg-mist hover:text-charcoal"
                }`}
                key={option.value || option.label}
                onClick={() => choose(option.value)}
                role="option"
                type="button"
              >
                <span className="truncate">{option.label}</span>
                {active ? (
                  <svg aria-hidden="true" className="shrink-0" fill="none" viewBox="0 0 16 16" style={{ width: "1em", height: "1em" }}>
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
