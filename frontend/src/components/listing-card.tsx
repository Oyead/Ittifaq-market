"use client";

import { useTranslations } from "next-intl";

import { ShieldCheck } from "./icons";
import { IntentPrefetchLink } from "./intent-prefetch-link";
import { LazyListingImage } from "./lazy-listing-image";
import { MarketGlyph, type MarketGlyphName } from "./ornaments";

type ListingCardProps = {
  title: string;
  category: string;
  price: string;
  location: string;
  note: string;
  glyph: MarketGlyphName;
  tone: "clay" | "teal" | "gold" | "ruby";
  badge?: string;
  patternId: string;
  href?: string;
  handmade?: boolean;
  image?: string;
};

const tones = {
  clay: "from-brand via-[#3a4048] to-brand-deep",
  teal: "from-teal via-[#3b8499] to-teal-deep",
  gold: "from-copper via-gold to-copper-deep",
  ruby: "from-[#c1544a] via-ruby to-[#7d1a12]",
};

const placeholderColors = {
  clay: "3a4048",
  teal: "2f6f82",
  gold: "a4581f",
  ruby: "7d1a12",
};

function placeholderImage(_title: string, tone: ListingCardProps["tone"]) {
  return `https://placehold.co/800x600/${placeholderColors[tone]}/f4f7fa.png`;
}

export function ListingCard({
  title,
  category,
  price,
  location,
  note,
  glyph,
  tone,
  badge,
  href,
  handmade = ["Home & Living", "Fashion", "Collectibles"].includes(category),
  image,
}: ListingCardProps) {
  const t = useTranslations("Ui.ListingCard");
  const card = (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-line bg-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-charcoal/25 hover:shadow-card">
      <div
        className={`relative aspect-[4/3] overflow-hidden bg-linear-to-br rtl:bg-linear-to-bl ${tones[tone]}`}
      >
        <div className="relative flex h-full flex-col items-center justify-center gap-4 p-8 text-white">
          <span className="grid h-20 w-20 place-items-center rounded-2xl border border-white/20 bg-white/10">
            <MarketGlyph className="text-[2.5rem]" name={glyph} />
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75">
            {category}
          </span>
        </div>
        <LazyListingImage
          alt={title}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
          src={image || placeholderImage(title, tone)}
        />
        {handmade ? (
          <span className="absolute start-4 top-4 z-20 whitespace-nowrap rounded-xl bg-[#F8DE7E] px-3 py-1 text-[0.64rem] font-bold uppercase tracking-[0.1em] text-charcoal shadow-sm">
            {t("handmade")}
          </span>
        ) : null}
        {badge ? (
          <span className="absolute end-4 top-4 z-20 whitespace-nowrap rounded-xl border border-line bg-white/95 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.1em] text-teal-deep shadow-sm">
            {badge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h3 className="min-w-0 break-words font-display text-xl font-semibold leading-tight text-charcoal transition group-hover:text-teal-deep">
            {title}
          </h3>
          <p className="shrink-0 rounded-xl bg-mist px-3 py-1 text-sm font-semibold text-charcoal">
            {price}
          </p>
        </div>
        <p className="mt-3 text-sm leading-6 text-ink-soft">{note}</p>
        <div className="mt-auto flex flex-col gap-2 border-t border-line pt-4">
          <div className="flex items-center gap-2 text-xs font-medium text-ink-soft">
            <svg
              aria-hidden="true"
              className="shrink-0 text-teal"
              fill="none"
              viewBox="0 0 24 24"
              style={{ width: "1em", height: "1em" }}
            >
              <path
                d="M12 21s7-5.1 7-11a7 7 0 1 0-14 0c0 5.9 7 11 7 11Z"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            {location}
          </div>
          <p className="flex items-center gap-1.5 text-[0.7rem] font-semibold text-green-deep">
            <ShieldCheck />
            {t("buyerProtectionIncluded")}
          </p>
        </div>
      </div>
    </article>
  );

  if (!href) return card;

  return (
    <IntentPrefetchLink className="block h-full focus-visible:rounded-[1.25rem]" href={href}>
      {card}
    </IntentPrefetchLink>
  );
}
