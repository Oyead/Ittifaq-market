import { IntentPrefetchLink } from "./intent-prefetch-link";
import { LazyListingImage } from "./lazy-listing-image";
import { MashrabiyaOverlay, MarketGlyph, type MarketGlyphName } from "./ornaments";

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
};

const tones = {
  clay: "from-brand via-[#8f2a38] to-brand-deep",
  teal: "from-[#3f6b5e] via-[#5a7a6e] to-brand",
  gold: "from-gold via-[#d49e32] to-[#8a5a1a]",
  ruby: "from-[#8a3a3a] via-error to-brand-deep",
};

const placeholderColors = {
  clay: "7a2f1f",
  teal: "1e4d4f",
  gold: "8a5b1f",
  ruby: "5e1715",
};

function placeholderImage(title: string, tone: ListingCardProps["tone"]) {
  return `https://placehold.co/800x600/${placeholderColors[tone]}/fbf6ec.png?text=${encodeURIComponent(title)}`;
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
  patternId,
  href,
}: ListingCardProps) {
  const card = (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-border bg-cream shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-gold/70 hover:shadow-card">
      <div
        className={`relative aspect-[4/3] overflow-hidden bg-linear-to-br ${tones[tone]}`}
      >
        <div className="relative flex h-full flex-col items-center justify-center gap-4 p-8 text-cream">
          <span className="grid h-24 w-20 place-items-center rounded-t-[5rem] border border-cream/35 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-sm">
            <MarketGlyph className="h-12 w-12" name={glyph} />
          </span>
          <span className="text-xs font-semibold uppercase tracking-[0.24em] text-cream/75">
            {category}
          </span>
        </div>
        <LazyListingImage
          alt={title}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
          src={placeholderImage(title, tone)}
        />
        <MashrabiyaOverlay
          className="pointer-events-none absolute inset-0 z-10 text-cream opacity-[0.14]"
          id={patternId}
        />
        <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(circle_at_30%_18%,rgba(255,249,239,0.34),transparent_38%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-28 bg-linear-to-t from-night/55 to-transparent" />
        {badge ? (
          <span className="absolute bottom-4 right-4 z-20 whitespace-nowrap rounded-full border border-gold/60 bg-gold/95 px-3 py-1 text-[0.68rem] font-bold uppercase tracking-[0.12em] text-night shadow-sm">
            {badge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h3 className="min-w-0 break-words font-display text-2xl leading-tight text-ink transition group-hover:text-brand">
            {title}
          </h3>
          <p className="shrink-0 rounded-full bg-brand/8 px-3 py-1 text-sm font-bold text-brand">
            {price}
          </p>
        </div>
        <p className="mt-3 text-sm leading-6 text-ink-soft">{note}</p>
        <div className="mt-auto flex items-center gap-2 border-t border-border pt-4 text-xs font-medium text-ink-soft">
          <svg
            aria-hidden="true"
            className="h-4 w-4 text-success"
            fill="none"
            viewBox="0 0 24 24"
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
      </div>
    </article>
  );

  if (!href) return card;

  return (
    <IntentPrefetchLink className="block h-full focus-visible:rounded-[8rem]" href={href}>
      {card}
    </IntentPrefetchLink>
  );
}
