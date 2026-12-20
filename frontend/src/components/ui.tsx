"use client";

import {Link} from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { MarketTone } from "@/lib/marketplace";
import { Check } from "./icons";
import { MashrabiyaOverlay, MarketGlyph, type MarketGlyphName } from "./ornaments";

const toneClasses: Record<MarketTone, string> = {
  clay: "from-brand via-[#3a4048] to-brand-deep",
  teal: "from-teal via-[#3b8499] to-teal-deep",
  gold: "from-copper via-gold to-copper-deep",
  ruby: "from-[#c1544a] via-ruby to-[#7d1a12]",
};

const softToneClasses: Record<MarketTone, string> = {
  clay: "border-line bg-mist text-charcoal",
  teal: "border-teal/25 bg-teal-soft text-teal-deep",
  gold: "border-copper/25 bg-copper-soft text-copper-deep",
  ruby: "border-ruby/25 bg-error/10 text-ruby",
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
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1 text-xs font-bold ${softToneClasses[tone]} ${className}`}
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
      className={`inline-flex items-center whitespace-nowrap rounded-xl bg-mist px-3 py-1 text-sm font-bold text-charcoal ${className}`}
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
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl border border-white/20 bg-linear-to-br rtl:bg-linear-to-bl ${toneClasses[tone]} text-cream shadow-sm ${className}`}
    >
      <MashrabiyaOverlay
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        id={patternId}
      />
      <MarketGlyph className="relative text-[1.75rem]" name={glyph} />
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
  const valueClass = tone === "light" ? "text-cream/85" : "text-ink";
  const countClass = tone === "light" ? "text-cream/70" : "text-ink-soft";

  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <svg aria-hidden="true" className="shrink-0 text-gold" fill="currentColor" viewBox="0 0 20 20" style={{ width: "1em", height: "1em" }}>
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
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-copper-deep">{eyebrow}</p>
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
    <div className={`arch-card-sm border border-dashed border-border bg-cream/65 px-6 py-14 text-center ${className}`}>
      <span className="mx-auto grid h-16 w-14 place-items-center rounded-2xl border border-line bg-mist text-charcoal">
        <MarketGlyph className="h-7 w-7" name="collectible" />
      </span>
      <h3 className="mt-5 font-display text-3xl text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-ink-soft">{body}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function TrustStrip({
  items,
  tone = "light",
}: {
  items?: string[];
  tone?: "light" | "dark";
}) {
  const t = useTranslations("Ui.Common");
  const resolvedItems = items ?? [t("trustVerified"), t("trustPayments"), t("trustConversations")];
  const chip =
    tone === "dark"
      ? "border-white/20 bg-white/10 text-cream"
      : "border-success/20 bg-success/5 text-success";
  return (
    <div className="flex flex-wrap gap-2">
      {resolvedItems.map((item) => (
        <span
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${chip}`}
          key={item}
        >
          <Check />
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
  const t = useTranslations("Ui.Common");
  return (
    <nav
      aria-label={t("breadcrumbAria")}
      className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-border bg-cream/75 px-4 py-2 text-xs font-semibold text-ink-soft shadow-sm backdrop-blur-sm"
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1;

        return (
          <span className="inline-flex min-w-0 items-center gap-2" key={`${item.label}-${index}`}>
            {index > 0 ? (
              <svg
                aria-hidden="true"
                className="shrink-0 text-ink-soft/60"
                fill="none"
                viewBox="0 0 12 12"
                style={{ width: "0.75em", height: "0.75em" }}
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
                className="truncate rounded-xl px-1 py-0.5 transition hover:bg-teal-soft hover:text-teal-deep"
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
              className={`h-1.5 rounded-xl ${done ? "bg-linear-to-r from-teal to-teal-deep rtl:bg-linear-to-l" : "bg-sand"}`}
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
    <div className={`rounded-2xl border border-border bg-cream/70 p-4 ${className}`}>
      <p className="font-display text-3xl leading-none text-brand">{value}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">{label}</p>
    </div>
  );
}
