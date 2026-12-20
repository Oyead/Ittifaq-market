"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import type { MarketTone } from "@/lib/marketplace";
import { resolveImageUrl } from "@/lib/images";

import { MarketGlyph, type MarketGlyphName } from "./ornaments";

type ListingGalleryProps = {
  category: string;
  glyph: MarketGlyphName;
  listingId: string;
  title: string;
  tone: MarketTone;
  images?: string[];
};

const toneClasses: Record<MarketTone, string> = {
  clay: "from-brand via-[#3a4048] to-brand-deep",
  teal: "from-teal via-[#3b8499] to-teal-deep",
  gold: "from-copper via-gold to-copper-deep",
  ruby: "from-[#c1544a] via-ruby to-[#7d1a12]",
};

const gallerySize = 4;

export function ListingGallery({
  category,
  glyph,
  title,
  tone,
  images,
}: ListingGalleryProps) {
  const t = useTranslations("Ui.ListingGallery");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const photoList = (images?.filter(Boolean) ?? []).map(resolveImageUrl);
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
        aria-label={t("enlargeImage", { title })}
        className={`arch-card group relative block aspect-[4/3] w-full cursor-pointer overflow-hidden border border-line bg-linear-to-br rtl:bg-linear-to-bl ${toneClasses[tone]} text-start shadow-card`}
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
          <div className="relative flex h-full flex-col items-center justify-center gap-4 p-6 text-white transition duration-300 group-hover:scale-105 sm:gap-5 sm:p-10">
            <span className="grid h-32 w-24 place-items-center rounded-2xl border border-white/20 bg-white/10 sm:h-40 sm:w-32">
              <MarketGlyph className="text-[5rem]" name={glyph} />
            </span>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-white/75">
              {category}
            </span>
          </div>
        )}
      </button>

      <div className="mt-3 grid grid-cols-4 gap-3">
        {hasPhotos
          ? photoList.map((photo, image) => (
              <button
                aria-label={t("enlargeImageN", { n: image + 1, title })}
                className={`relative aspect-square cursor-pointer overflow-hidden rounded-2xl border bg-linear-to-br rtl:bg-linear-to-bl ${toneClasses[tone]} ${
                  image === active
                    ? "border-teal opacity-100"
                    : "border-border opacity-70 hover:opacity-100"
                }`}
                key={`${image}-${photo.slice(-24)}`}
                onClick={() => enlarge(image)}
                type="button"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt={t("photoAlt", { n: image + 1, title })}
                  className="h-full w-full object-cover"
                  src={photo}
                />
              </button>
            ))
          : Array.from({ length: gallerySize }, (_, image) => (
              <button
                aria-label={t("enlargeImageN", { n: image + 1, title })}
                className={`relative aspect-square cursor-pointer overflow-hidden rounded-2xl border bg-linear-to-br rtl:bg-linear-to-bl ${toneClasses[tone]} ${
                  image === active
                    ? "border-teal opacity-100"
                    : "border-border opacity-70 hover:opacity-100"
                }`}
                key={image}
                onClick={() => enlarge(image)}
                type="button"
              >
                <MarketGlyph
                  className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 text-white"
                  name={glyph}
                />
              </button>
            ))}
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-charcoal-deep/80 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="presentation"
        >
          <div
            aria-label={t("enlargedLabel", { title })}
            aria-modal="true"
            className="relative w-full max-w-[min(64rem,calc((100dvh_-_2rem)*4/3))]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <button
              aria-label={t("closeEnlarged")}
              className="absolute -top-3 -end-3 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-xl border border-line bg-white text-xl text-charcoal shadow-soft transition hover:bg-mist"
              onClick={() => setOpen(false)}
              type="button"
            >
              ×
            </button>
            <div
              className={`arch-card relative aspect-[4/3] overflow-hidden border border-line bg-linear-to-br rtl:bg-linear-to-bl ${toneClasses[tone]} shadow-card`}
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
                  <div className="relative flex h-full flex-col items-center justify-center gap-4 p-6 text-white sm:gap-6 sm:p-10">
                    <span className="grid h-32 w-24 place-items-center rounded-2xl border border-white/20 bg-white/10 sm:h-56 sm:w-44">
                      <MarketGlyph className="text-[7rem]" name={glyph} />
                    </span>
                    <span className="text-sm font-bold uppercase tracking-[0.22em] text-white/75">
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
