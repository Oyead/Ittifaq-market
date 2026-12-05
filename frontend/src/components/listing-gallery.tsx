"use client";

import { useEffect, useState } from "react";

import type { MarketTone } from "@/lib/marketplace";

import { MashrabiyaOverlay, MarketGlyph, type MarketGlyphName } from "./ornaments";

type ListingGalleryProps = {
  category: string;
  glyph: MarketGlyphName;
  listingId: string;
  title: string;
  tone: MarketTone;
};

const toneClasses: Record<MarketTone, string> = {
  clay: "from-terracotta via-[#b45d2f] to-[#7a2f1f]",
  teal: "from-deep-teal via-[#39736b] to-navy",
  gold: "from-gold via-ochre to-terracotta",
  ruby: "from-[#b7453d] via-ruby to-[#5e1715]",
};

const gallerySize = 4;

export function ListingGallery({
  category,
  glyph,
  listingId,
  title,
  tone,
}: ListingGalleryProps) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const enlarge = (index: number) => {
    setActive(index);
    setOpen(true);
  };

  return (
    <>
      <button
        aria-label={`Enlarge image of ${title}`}
        className={`arch-card group relative block aspect-[4/3] w-full cursor-pointer overflow-hidden border border-gold/40 bg-linear-to-br ${toneClasses[tone]} text-left shadow-lantern`}
        onClick={() => enlarge(active)}
        type="button"
      >
        <MashrabiyaOverlay
          className="pointer-events-none absolute inset-0 text-cream opacity-[0.16]"
          id={`listing-${listingId}-main`}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_18%,rgba(255,249,239,0.38),transparent_40%)]" />
        <div className="relative flex h-full flex-col items-center justify-center gap-4 p-6 text-cream transition duration-300 group-hover:scale-105 sm:gap-5 sm:p-10">
          <span className="grid h-32 w-24 place-items-center rounded-t-[5rem] border border-cream/35 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-sm sm:h-40 sm:w-32 sm:rounded-t-[7rem]">
            <MarketGlyph className="h-20 w-20" name={glyph} />
          </span>
          <span className="text-xs font-bold uppercase tracking-[0.26em] text-cream/75">
            {category}
          </span>
        </div>
      </button>

      <div className="mt-3 grid grid-cols-4 gap-3">
        {Array.from({ length: gallerySize }, (_, image) => (
          <button
            aria-label={`Enlarge image ${image + 1} of ${title}`}
            className={`relative aspect-square cursor-pointer overflow-hidden rounded-2xl border bg-linear-to-br ${toneClasses[tone]} ${
              image === active
                ? "border-gold/70 opacity-100"
                : "border-terracotta/15 opacity-70 hover:opacity-100"
            }`}
            key={image}
            onClick={() => enlarge(image)}
            type="button"
          >
            <MashrabiyaOverlay
              className="pointer-events-none absolute inset-0 text-cream opacity-[0.15]"
              id={`listing-${listingId}-thumb-${image}`}
            />
            <MarketGlyph
              className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 text-cream"
              name={glyph}
            />
          </button>
        ))}
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-night/80 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            aria-label={`${title} enlarged`}
            aria-modal="true"
            className="relative w-full max-w-[min(64rem,calc((100dvh_-_2rem)*4/3))]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <button
              aria-label="Close enlarged image"
              className="absolute -top-3 -right-3 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-gold/50 bg-night text-xl text-cream shadow-market transition hover:bg-navy"
              onClick={() => setOpen(false)}
              type="button"
            >
              ×
            </button>
            <div
              className={`arch-card relative aspect-[4/3] overflow-hidden border border-gold/40 bg-linear-to-br ${toneClasses[tone]} shadow-lantern`}
            >
              <MashrabiyaOverlay
                className="pointer-events-none absolute inset-0 text-cream opacity-[0.16]"
                id={`listing-${listingId}-enlarged`}
              />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_18%,rgba(255,249,239,0.38),transparent_40%)]" />
              <div className="relative flex h-full flex-col items-center justify-center gap-4 p-6 text-cream sm:gap-6 sm:p-10">
                <span className="grid h-32 w-24 place-items-center rounded-t-[5rem] border border-cream/35 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-sm sm:h-56 sm:w-44 sm:rounded-t-[9rem]">
                  <MarketGlyph className="h-28 w-28" name={glyph} />
                </span>
                <span className="text-sm font-bold uppercase tracking-[0.26em] text-cream/75">
                  {category}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
