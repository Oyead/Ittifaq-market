"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function BrowseSort({
  defaultValue,
  options,
}: {
  defaultValue: string;
  options: string[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function selectSort(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set("sort", value);
    } else {
      params.delete("sort");
    }
    params.delete("page");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
    setOpen(false);
  }

  const choices = [{ label: "No sorting", value: "" }]
    .concat(options.map((option) => ({ label: option, value: option })));

  return (
    <div className="relative" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        className="group flex h-12 w-64 items-center justify-between gap-3 rounded-full border border-terracotta/25 bg-cream pl-5 pr-2 text-left text-sm font-semibold shadow-market transition hover:border-gold/70 focus-visible:border-gold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-gold/20"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className={defaultValue ? "text-ink" : "text-ink-soft"}>
          {defaultValue || "Sort by"}
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta/10 text-terracotta transition group-hover:bg-terracotta/15">
          <svg
            aria-hidden="true"
            className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 16 16"
          >
            <path d="m4 6 4 4 4-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" />
          </svg>
        </span>
      </button>

      {open ? (
        <div
          className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-2xl border border-terracotta/20 bg-cream p-1.5 shadow-market"
          role="listbox"
        >
          {choices.map((choice) => {
            const active = choice.value === defaultValue;
            return (
              <button
                aria-selected={active}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                  active
                    ? "bg-gold/15 font-bold text-terracotta"
                    : "font-medium text-ink-soft hover:bg-sand/70 hover:text-terracotta"
                }`}
                key={choice.value || "none"}
                onClick={() => selectSort(choice.value)}
                role="option"
                type="button"
              >
                <span>{choice.label}</span>
                {active ? (
                  <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 16 16">
                    <path d="m3 8.5 3 3 7-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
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
