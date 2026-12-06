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
  images?: string[];
};

const toneClasses: Record<MarketTone, string> = {
  clay: "from-brand via-[#8f2a38] to-brand-deep",
  teal: "from-[#3f6b5e] via-[#5a7a6e] to-brand",
  gold: "from-gold via-[#d49e32] to-brand",
  ruby: "from-[#b7453d] via-ruby to-[#5e1715]",
};

const gallerySize = 4;

export function ListingGallery({
  category,
  glyph,
  listingId,
  title,
  tone,
  images,
}: ListingGalleryProps) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const photoList = images?.filter(Boolean) ?? [];
  const hasPhotos = photoList.length > 0;
  const activePhoto = hasPhotos ? photoList[Math.min(active, photoList.length - 1)] : null;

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
        className={`arch-card group relative block aspect-[4/3] w-full cursor-pointer overflow-hidden border border-gold/40 bg-linear-to-br ${toneClasses[tone]} text-left shadow-card`}
        onClick={() => enlarge(active)}
        type="button"
      >
        {activePhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt={title}
            className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
            src={activePhoto}
          />
        ) : (
          <div className="relative flex h-full flex-col items-center justify-center gap-4 p-6 text-cream transition duration-300 group-hover:scale-105 sm:gap-5 sm:p-10">
            <span className="grid h-32 w-24 place-items-center rounded-t-[5rem] border border-cream/35 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-sm sm:h-40 sm:w-32 sm:rounded-t-[7rem]">
              <MarketGlyph className="h-20 w-20" name={glyph} />
            </span>
            <span className="text-xs font-bold uppercase tracking-[0.26em] text-cream/75">
              {category}
            </span>
          </div>
        )}
        <MashrabiyaOverlay
          className="pointer-events-none absolute inset-0 text-cream opacity-[0.16]"
          id={`listing-${listingId}-main`}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_18%,rgba(255,249,239,0.38),transparent_40%)]" />
        {activePhoto ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-night/60 to-transparent" />
        ) : null}
      </button>

      <div className="mt-3 grid grid-cols-4 gap-3">
        {hasPhotos
          ? photoList.map((photo, image) => (
              <button
                aria-label={`Enlarge image ${image + 1} of ${title}`}
                className={`relative aspect-square cursor-pointer overflow-hidden rounded-2xl border bg-linear-to-br ${toneClasses[tone]} ${
                  image === active
                    ? "border-gold/70 opacity-100"
                    : "border-border opacity-70 hover:opacity-100"
                }`}
                key={`${image}-${photo.slice(-24)}`}
                onClick={() => enlarge(image)}
                type="button"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt={`${title} photo ${image + 1}`}
                  className="h-full w-full object-cover"
                  src={photo}
                />
              </button>
            ))
          : Array.from({ length: gallerySize }, (_, image) => (
              <button
                aria-label={`Enlarge image ${image + 1} of ${title}`}
                className={`relative aspect-square cursor-pointer overflow-hidden rounded-2xl border bg-linear-to-br ${toneClasses[tone]} ${
                  image === active
                    ? "border-gold/70 opacity-100"
                    : "border-border opacity-70 hover:opacity-100"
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
          className="fixed inset-0 z-[100] flex items-center justify-center bg-brand-deep/80 p-4 backdrop-blur-sm"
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
              className="absolute -top-3 -right-3 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-gold/50 bg-brand-deep text-xl text-cream shadow-soft transition hover:bg-brand"
              onClick={() => setOpen(false)}
              type="button"
            >
              ×
            </button>
            <div
              className={`arch-card relative aspect-[4/3] overflow-hidden border border-gold/40 bg-linear-to-br ${toneClasses[tone]} shadow-card`}
            >
              {activePhoto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  alt={title}
                  className="absolute inset-0 h-full w-full object-contain"
                  src={activePhoto}
                />
              ) : (
                <>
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
                </>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
