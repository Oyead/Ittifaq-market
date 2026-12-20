"use client";

import {Link, useRouter} from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { formatPrice } from "@/lib/format";
import { resolveImageUrl } from "@/lib/images";
import { MarketSelect } from "./market-select";

type SearchItem = {
  id: string;
  title: string;
  price: string;
  category: string;
  image: string | null;
  location: string;
};

type ApiListing = {
  listing_id: number;
  slug: string;
  title: string;
  category_name: string;
  price: string;
  location: string | null;
  picture_url: string | null;
  images?: string[];
  seller?: { location: string | null } | null;
};

type ListingPage = { results?: ApiListing[] };

const navCategorySlugs: string[] = ["", "home-living", "devices", "fashion", "vehicles", "services", "collectibles"];
const navCategoryLabelKeys: Record<string, string> = {
  "": "allCategories",
  "home-living": "home-living",
  devices: "devices",
  fashion: "fashion",
  vehicles: "vehicles",
  services: "services",
  collectibles: "collectibles",
};
const englishCategoryNames: Record<string, string> = {
  "home-living": "Home & Living",
  devices: "Devices",
  fashion: "Fashion",
  vehicles: "Vehicles",
  services: "Services",
  collectibles: "Collectibles",
};
const categoryNameBySlug = new Map(
  Object.entries(englishCategoryNames).map(([slug, name]) => [slug, name.toLowerCase()]),
);

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "/api/v1";

function mapItem(record: ApiListing, locale: string, egypt: string): SearchItem {
  const image = record.images?.[0] ?? record.picture_url ?? null;
  return {
    id: record.slug || String(record.listing_id),
    title: record.title || record.category_name,
    price: formatPrice(record.price, locale),
    category: record.category_name,
    image,
    location: record.location ?? record.seller?.location ?? egypt,
  };
}

export function SearchForm({ className = "" }: { className?: string }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Ui.SearchForm");
  const tCat = useTranslations("Ui.Header.categories");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [results, setResults] = useState<SearchItem[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const cacheRef = useRef<SearchItem[] | null>(null);
  const requestRef = useRef(0);
  const navCategories = navCategorySlugs.map((slug) => ({
    slug,
    label: slug === "" ? t("allCategories") : tCat(navCategoryLabelKeys[slug]),
  }));

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) {
      return;
    }

    const current = ++requestRef.current;
    const timer = window.setTimeout(async () => {
      if (current !== requestRef.current) return;
      setLoading(true);
      try {
        if (!cacheRef.current) {
          const response = await fetch(`${API_BASE}/listings/?page_size=60`, {
            headers: { Accept: "application/json" },
          });
          if (!response.ok) throw new Error("search failed");
          const body = (await response.json()) as ListingPage;
          cacheRef.current = (body.results ?? []).map((record) => mapItem(record, locale, t("egypt")));
        }
        if (current !== requestRef.current) return;
        const filtered = (cacheRef.current ?? [])
          .filter((item) => {
            const haystack = [item.title, item.category, item.location]
              .join(" ")
              .toLowerCase();
            const matchesQuery = haystack.includes(q);
            const selectedCategory = categoryNameBySlug.get(category);
            const matchesCategory = selectedCategory
              ? item.category.toLowerCase() === selectedCategory
              : true;
            return matchesQuery && matchesCategory;
          })
          .slice(0, 6);
        setResults(filtered);
        setActiveIndex(-1);
      } catch {
        if (current !== requestRef.current) return;
        setResults([]);
      } finally {
        if (current === requestRef.current) setLoading(false);
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [query, category, locale, t]);

  function submitSearch() {
    const params = new URLSearchParams();
    const q = query.trim();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    const href = params.toString() ? `/browse?${params.toString()}` : "/browse";
    setOpen(false);
    router.push(href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open || visibleResults.length === 0) {
      if (event.key === "Escape") setOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, visibleResults.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      const item = visibleResults[activeIndex];
      if (item) {
        setOpen(false);
        router.push(`/listing/${item.id}`);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  const canSearch = query.trim().length >= 2;
  const showPanel = open && canSearch;
  const visibleResults = canSearch ? results : [];
  const isLoading = canSearch && loading;

  return (
    <div className={`relative ${className}`} ref={rootRef}>
      <form
        action="/browse"
        className="flex h-11 w-full min-w-0 items-center gap-2 rounded-lg border border-line bg-mist px-2 transition focus-within:border-teal focus-within:bg-cream"
        method="get"
        onSubmit={(event) => {
          event.preventDefault();
          submitSearch();
        }}
        role="search"
      >
        <MarketSelect
          ariaLabel={t("categoryAria")}
          className="shrink-0"
          defaultValue=""
          menuClassName="w-56"
          name="category"
          onValueChange={(value) => setCategory(value)}
          options={navCategories.map((c) => ({ label: c.label, value: c.slug }))}
          placeholder={t("allCategories")}
          size="compact"
          value={category}
        />
        <span aria-hidden="true" className="h-5 w-px bg-line" />
        <input
          aria-activedescendant={activeIndex >= 0 ? `search-option-${activeIndex}` : undefined}
          aria-autocomplete="list"
          aria-controls="search-preview"
          aria-expanded={showPanel}
          aria-label={t("searchAria")}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-sm text-charcoal outline-none placeholder:text-ink-soft/70"
          name="q"
        onChange={(event) => {
          const next = event.target.value;
          setQuery(next);
          const nextCanSearch = next.trim().length >= 2;
          setOpen(nextCanSearch);
          if (!nextCanSearch) {
            setResults([]);
            setActiveIndex(-1);
            setLoading(false);
          }
        }}
        onFocus={() => {
          if (query.trim().length >= 2) setOpen(true);
        }}
          onKeyDown={onKeyDown}
          placeholder={t("searchAria")}
          role="combobox"
          type="search"
          value={query}
        />
        <button
          aria-label={t("searchButtonAria")}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-charcoal text-[1rem] text-white transition hover:bg-charcoal-deep"
          type="submit"
        >
          <svg aria-hidden="true" className="shrink-0" fill="none" viewBox="0 0 24 24" style={{ width: "1em", height: "1em" }}>
            <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.7" />
            <path d="m16 16 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
          </svg>
        </button>
      </form>

      {showPanel ? (
        <div
          className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-50 overflow-hidden rounded-2xl border border-line bg-cream shadow-card"
          id="search-preview"
          role="listbox"
        >
          {isLoading ? (
            <div className="flex items-center gap-3 px-4 py-4 text-sm text-ink-soft">
              <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-teal" />
              {t("searching")}
            </div>
          ) : visibleResults.length > 0 ? (
            <ul className="divide-y divide-line/70">
              {visibleResults.map((item, index) => (
                <li key={item.id} id={`search-option-${index}`} role="option" aria-selected={index === activeIndex}>
                  <Link
                    className={`flex items-center gap-3 px-3 py-2.5 transition hover:bg-mist ${
                      index === activeIndex ? "bg-mist" : ""
                    }`}
                    href={`/listing/${item.id}`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-sand">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                          src={resolveImageUrl(item.image)}
                        />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-ink-soft/60">
                          <svg aria-hidden="true" className="shrink-0" fill="none" viewBox="0 0 24 24" style={{ width: "1.25em", height: "1.25em" }}>
                            <path d="M4 7h16v10H4z" stroke="currentColor" strokeWidth="1.5" />
                            <circle cx="9" cy="11" r="1.5" stroke="currentColor" strokeWidth="1.5" />
                            <path d="m4 16 5-5 3 3 2-2 6 4" stroke="currentColor" strokeWidth="1.5" />
                          </svg>
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-charcoal">{item.title}</span>
                      <span className="block truncate text-xs text-ink-soft">{item.category} · {item.location}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-teal-deep">{item.price}</span>
                  </Link>
                </li>
              ))}
              <li className="border-t border-line bg-mist/50">
                <button
                  className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-start text-sm font-semibold text-teal-deep transition hover:bg-mist"
                  onMouseDown={(event) => {
                    event.preventDefault();
                    submitSearch();
                  }}
                  type="button"
                >
                  <span>{t("viewAllResults")}</span>
                  <svg aria-hidden="true" className="shrink-0 rtl:-scale-x-100" fill="none" viewBox="0 0 24 24" style={{ width: "1em", height: "1em" }}>
                    <path d="M5 12h14m-6-5 5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
                  </svg>
                </button>
              </li>
            </ul>
          ) : (
            <div className="px-4 py-4 text-sm text-ink-soft">
              {t("noMatches", { query: query.trim() })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
