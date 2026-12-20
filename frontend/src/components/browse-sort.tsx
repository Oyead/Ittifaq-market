"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function BrowseSort({
  defaultValue,
  options,
}: {
  defaultValue: string;
  options: string[];
}) {
  const t = useTranslations("Ui.Sort");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const labels: Record<string, string> = {
    "": t("noSorting"),
    "Curated picks": t("curatedPicks"),
    "Newest first": t("newestFirst"),
    "Price: low to high": t("priceLowHigh"),
    "Price: high to low": t("priceHighLow"),
    "Nearest to me": t("nearestToMe"),
  };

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

  const choices = [{ label: labels[""], value: "" }]
    .concat(options.map((option) => ({ label: labels[option] ?? option, value: option })));

  return (
    <div className="relative" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        className="group flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-line bg-cream ps-4 pe-1.5 text-start text-sm font-semibold shadow-soft transition hover:border-charcoal/40 focus-visible:border-teal focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal/20 sm:w-60"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        <span className={defaultValue ? "text-ink" : "text-ink-soft"}>
          {defaultValue ? (labels[defaultValue] ?? defaultValue) : t("sortBy")}
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mist text-charcoal transition group-hover:bg-teal-soft group-hover:text-teal-deep">
          <svg
            aria-hidden="true"
            className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 16 16"
            style={{ width: "1em", height: "1em" }}
          >
            <path d="m4 6 4 4 4-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" />
          </svg>
        </span>
      </button>

      {open ? (
        <div
          className="absolute end-0 top-[calc(100%+0.6rem)] z-50 w-full overflow-hidden rounded-2xl border border-line bg-cream p-1.5 text-charcoal shadow-card sm:w-60"
          role="listbox"
        >
          {choices.map((choice) => {
            const active = choice.value === defaultValue;
            return (
              <button
                aria-selected={active}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm transition ${
                  active
                    ? "bg-teal-soft font-bold text-teal-deep"
                    : "font-medium text-ink-soft hover:bg-mist hover:text-charcoal"
                }`}
                key={choice.value || "none"}
                onClick={() => selectSort(choice.value)}
                role="option"
                type="button"
              >
                <span>{choice.label}</span>
                {active ? (
                  <svg aria-hidden="true" className="shrink-0" fill="none" viewBox="0 0 16 16" style={{ width: "1em", height: "1em" }}>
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
