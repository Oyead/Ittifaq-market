import Link from "next/link";
import type { ReactNode } from "react";

import type { MarketTone } from "@/lib/marketplace";
import { Check } from "./icons";
import { MashrabiyaOverlay, MarketGlyph, type MarketGlyphName } from "./ornaments";

const toneClasses: Record<MarketTone, string> = {
  clay: "from-terracotta via-[#b45d2f] to-[#7a2f1f]",
  teal: "from-deep-teal via-[#39736b] to-navy",
  gold: "from-gold via-ochre to-terracotta",
  ruby: "from-[#b7453d] via-ruby to-[#5e1715]",
};

const softToneClasses: Record<MarketTone, string> = {
  clay: "border-terracotta/25 bg-terracotta/10 text-terracotta",
  teal: "border-deep-teal/25 bg-deep-teal/10 text-deep-teal",
  gold: "border-ochre/30 bg-gold/15 text-[#8a611b]",
  ruby: "border-ruby/25 bg-ruby/10 text-ruby",
};

export function Badge({
  children,
  tone = "gold",
  className = "",
}: {
  children: ReactNode;
  tone?: MarketTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold ${softToneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function PriceTag({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full bg-terracotta/10 px-3 py-1 text-sm font-bold text-terracotta ${className}`}
    >
      {children}
    </span>
  );
}

export function Medallion({
  glyph,
  tone,
  className = "",
  patternId = "medallion-pattern",
}: {
  glyph: MarketGlyphName;
  tone: MarketTone;
  className?: string;
  patternId?: string;
}) {
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-t-[3.2rem] border border-cream/30 bg-linear-to-br ${toneClasses[tone]} text-cream shadow-sm ${className}`}
    >
      <MashrabiyaOverlay
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        id={patternId}
      />
      <MarketGlyph className="relative h-7 w-7" name={glyph} />
    </span>
  );
}

export function StarRating({
  rating,
  count,
  className = "",
  tone = "default",
}: {
  rating: string;
  count?: number;
  className?: string;
  tone?: "default" | "light";
}) {
  const valueClass = tone === "light" ? "text-sandstone" : "text-ink";
  const countClass = tone === "light" ? "text-sandstone/70" : "text-ink-soft";

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <svg aria-hidden="true" className="h-4 w-4 text-gold" fill="currentColor" viewBox="0 0 20 20">
        <path d="m10 1.5 2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8 2.4-5Z" />
      </svg>
      <span className={`font-bold ${valueClass}`}>{rating}</span>
      {count ? <span className={countClass}>({count})</span> : null}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col justify-between gap-5 sm:flex-row sm:items-end ${className}`}>
      <div>
        {eyebrow ? (
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-terracotta">{eyebrow}</p>
        ) : null}
        <h2 className="mt-2 font-display text-4xl leading-tight text-ink sm:text-5xl">{title}</h2>
        {description ? <p className="mt-3 max-w-2xl text-base leading-7 text-ink-soft">{description}</p> : null}
      </div>
      {action ? <div className="self-start sm:self-auto">{action}</div> : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
  className = "",
}: {
  title: string;
  body: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`arch-card-sm border border-dashed border-terracotta/30 bg-cream/65 px-6 py-14 text-center ${className}`}>
      <span className="mx-auto grid h-16 w-14 place-items-center rounded-t-[3rem] border border-terracotta/25 bg-sand/70 text-terracotta">
        <MarketGlyph className="h-7 w-7" name="collectible" />
      </span>
      <h3 className="mt-5 font-display text-3xl text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-ink-soft">{body}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function TrustStrip({
  items = ["Phone-verified sellers", "Secure local payments", "Saved conversations"],
}: {
  items?: string[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-deep-teal/20 bg-deep-teal/5 px-3 py-1.5 text-xs font-semibold text-deep-teal"
          key={item}
        >
          <Check className="h-3.5 w-3.5" />
          {item}
        </span>
      ))}
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full border border-terracotta/20 bg-cream/75 px-4 py-2 text-xs font-semibold text-ink-soft shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_8px_18px_rgba(27,42,74,0.06)] backdrop-blur-sm"
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1;

        return (
          <span className="inline-flex min-w-0 items-center gap-2" key={`${item.label}-${index}`}>
            {index > 0 ? (
              <svg
                aria-hidden="true"
                className="h-3 w-3 shrink-0 text-terracotta/50"
                fill="none"
                viewBox="0 0 12 12"
              >
                <path
                  d="m4.5 2.5 3.5 3.5-3.5 3.5"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                />
              </svg>
            ) : null}
            {item.href && !isLast ? (
              <Link
                className="truncate rounded-full px-1 py-0.5 transition hover:bg-gold/15 hover:text-terracotta"
                href={item.href}
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? "page" : undefined}
                className={`truncate ${isLast ? "font-bold text-ink" : "text-ink-soft"}`}
              >
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function ProgressSteps({
  steps,
  active,
}: {
  steps: string[];
  active: number;
}) {
  return (
    <ol className="grid gap-2 sm:grid-cols-5">
      {steps.map((step, index) => {
        const done = index <= active;
        return (
          <li className="relative" key={step}>
            <div
              className={`h-1.5 rounded-full ${done ? "bg-linear-to-r from-gold to-terracotta" : "bg-sand"}`}
            />
            <p className={`mt-2 text-xs font-semibold ${done ? "text-ink" : "text-ink-soft/60"}`}>
              {step}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function Stat({
  value,
  label,
  className = "",
}: {
  value: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-terracotta/15 bg-cream/70 p-4 ${className}`}>
      <p className="font-display text-3xl leading-none text-terracotta">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">{label}</p>
    </div>
  );
}
