import Link from "next/link";

import { HomeCta } from "@/components/home-cta";
import LanternScene from "@/components/lantern-scene";
import { ListingCard } from "@/components/listing-card";
import { ArrowRight } from "@/components/icons";
import {
  LanternIcon,
  MarketGlyph,
} from "@/components/ornaments";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCategories, getListings } from "@/lib/marketplace";

const trustItems = [
  {
    title: "Phone-verified people",
    body: "Every seller confirms a phone number before opening a stall. Fewer strangers, more neighbors.",
  },
  {
    title: "Secure local payments",
    body: "Pay through regional providers with clear records for both sides of the deal.",
  },
  {
    title: "A fair place to bargain",
    body: "Transparent listings, saved conversations, and a simple path to resolve issues.",
  },
];

export default async function Home() {
  const [featuredListings, marketCategories] = await Promise.all([
    getListings().catch(() => []),
    getCategories().catch(() => []),
  ]);
  const featured = featuredListings.slice(0, 3);

  return (
    <main className="overflow-hidden">
      <SiteHeader />

      <section className="hero-lattice px-4 pb-16 pt-10 sm:px-6 lg:px-10 lg:pb-24 lg:pt-16">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-gold">
              <LanternIcon className="h-4 w-4" />
              The lanterns are lit
            </div>
            <h1 className="mt-6 font-display text-5xl leading-[0.98] tracking-[-0.02em] text-cream sm:text-6xl lg:text-7xl">
              Find what matters
              <span className="block text-gold">in your market.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-cream/85">
              A warmer way to buy and sell in Cairo. Browse thoughtful finds from verified
              people, pay with confidence, and keep the spirit of the market alive.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link className="btn-primary" href="/browse">
                Browse the market
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link className="btn-secondary !border-white/60 !text-cream hover:!bg-white/10" href="/sell">
                Open a stall
              </Link>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-3 border-t border-white/20 pt-6">
              {[
                ["12k+", "curated finds"],
                ["4.8", "buyer rating"],
                ["24h", "seller replies"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="font-display text-3xl text-gold">{value}</dt>
                  <dd className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-cream/75">
                    {label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:mx-0">
            <div className="arch-card relative overflow-hidden border border-gold/40 bg-brand-deep p-3 shadow-card">
              <div className="arch-card-sm relative overflow-hidden bg-brand-deep">
                <LanternScene framed={false} />
                <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/10 bg-[#4a111b]/90 p-4 text-cream backdrop-blur-md sm:inset-x-6">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[0.66rem] font-bold uppercase tracking-[0.2em] text-gold">
                        Evening pick
                      </p>
                      <p className="mt-1 font-display text-2xl leading-tight">
                        Brass lantern, hand-cut
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-gold px-3 py-1 text-xs font-bold text-ink">
                      EGP 240
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-24"
        id="categories"
      >
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">
              Explore the market
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl leading-tight text-ink sm:text-5xl">
              Every corner has something worth finding.
            </h2>
          </div>
          <Link className="btn-secondary self-start sm:self-auto" href="/sell">
            Open a stall
          </Link>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {marketCategories.map((category) => (
            <Link
              className="group relative overflow-hidden rounded-[10px] border border-border bg-cream p-6 transition duration-200 hover:-translate-y-0.5 hover:border-gold/70 hover:shadow-soft"
              href={`/browse?category=${category.slug}`}
              key={category.name}
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-lg bg-brand/8 text-brand transition group-hover:bg-gold/15 group-hover:text-brand">
                  <MarketGlyph className="h-6 w-6" name={category.glyph} />
                </span>
                <span className="rounded-full border border-border bg-parchment px-3 py-1 text-xs font-semibold text-ink-soft">
                  {category.count} {category.count === 1 ? "find" : "finds"}
                </span>
              </div>
              <h3 className="mt-5 font-display text-2xl text-ink transition group-hover:text-brand">
                {category.name}
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-ink-soft">
                {category.blurb}
              </p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand">
                Wander in
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section
        className="relative overflow-hidden border-y border-border bg-sand py-16 lg:py-24"
        id="featured"
      >
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">
                Handpicked tonight
              </p>
              <h2 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
                Finds with a little soul.
              </h2>
            </div>
            <Link className="btn-secondary self-start sm:self-auto" href="/browse">
              See all finds
            </Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {featured.map((listing) => (
              <ListingCard
                badge={listing.badge}
                category={listing.category}
                glyph={listing.glyph}
                href={`/listing/${listing.id}`}
                key={listing.id}
                location={listing.location}
                note={listing.note}
                patternId={`featured-${listing.id}`}
                price={listing.price}
                title={listing.title}
                tone={listing.tone}
              />
            ))}
          </div>
        </div>
      </section>

      <section
        className="relative overflow-hidden bg-brand py-16 text-cream lg:py-24"
        id="trust"
      >
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:px-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
              Why Ittifaq
            </p>
            <h2 className="mt-3 max-w-xl font-display text-4xl leading-tight text-cream sm:text-5xl">
              A market built on trust.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-8 text-cream/85">
              The best markets run on reputation. We keep that warmth and add
              the clarity of a modern marketplace, so every deal feels personal
              and protected.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="btn-primary" href="/register">
                Join the market
              </Link>
              <Link
                className="btn-secondary !border-white/45 !text-cream hover:!bg-white/10"
                href="/login"
              >
                Sign in
              </Link>
            </div>
          </div>
          <div className="space-y-3">
            {trustItems.map((item, index) => (
              <div
                className="relative overflow-hidden rounded-[1.25rem] border border-white/15 bg-white/5 p-5 sm:p-6"
                key={item.title}
              >
                <div className="flex gap-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/35 bg-gold/10 text-gold">
                    {index === 0 ? (
                      <LanternIcon className="h-6 w-6" />
                    ) : (
                      <span className="font-display text-xl">{`0${index + 1}`}</span>
                    )}
                  </span>
                  <div>
                    <h3 className="font-display text-2xl text-cream">{item.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-cream/75">
                      {item.body}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <HomeCta />

      <SiteFooter />
    </main>
  );
}

export const instant = false;
