import Link from "next/link";

import { ListingCard } from "@/components/listing-card";
import {
  LanternIcon,
  MashrabiyaOverlay,
  OrnateDivider,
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
    getListings(),
    getCategories(),
  ]);
  const featured = featuredListings.slice(0, 3);

  return (
    <main className="overflow-hidden">
      <SiteHeader />

      <section className="relative isolate overflow-hidden px-4 pb-16 pt-10 sm:px-6 lg:px-10 lg:pb-24 lg:pt-16">
        <div className="absolute inset-0 -z-10 bg-market-glow" />
        <MashrabiyaOverlay
          className="pointer-events-none absolute inset-0 -z-10 text-terracotta opacity-[0.05]"
          id="hero-mashrabiya"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-terracotta/25 bg-cream/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-terracotta shadow-sm">
              <LanternIcon className="h-4 w-4" />
              The lanterns are lit
            </div>
            <h1 className="mt-6 font-display text-5xl leading-[0.98] text-ink sm:text-6xl lg:text-7xl">
              Find what matters
              <span className="block text-terracotta">in your market.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-ink-soft">
              A warmer way to buy and sell. Browse thoughtful finds from verified
              people, pay with confidence, and keep the spirit of the market alive.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link className="btn-primary" href="/browse">
                Browse the market
                <svg
                  aria-hidden="true"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M5 12h14M13 6l6 6-6 6"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
              </Link>
              <Link className="btn-secondary" href="/sell">
                Open a stall
              </Link>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-3 border-t border-terracotta/20 pt-6">
              {[
                ["12k+", "curated finds"],
                ["4.8", "buyer rating"],
                ["24h", "seller replies"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="font-display text-3xl text-terracotta">{value}</dt>
                  <dd className="mt-1 text-xs font-medium uppercase tracking-[0.12em] text-ink-soft">
                    {label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:mx-0">
            <div className="absolute -inset-6 -z-10 rounded-full bg-gold/20 blur-3xl" />
            <div className="arch-card relative overflow-hidden border border-gold/45 bg-navy p-3 shadow-lantern">
              <div className="arch-card-sm relative overflow-hidden border border-gold/25 bg-night">
                <MashrabiyaOverlay
                  className="pointer-events-none absolute inset-0 text-gold opacity-[0.12]"
                  id="hero-scene-pattern"
                />
                <svg
                  aria-label="A lantern-lit market arch"
                  className="relative h-full w-full"
                  role="img"
                  viewBox="0 0 420 520"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="hero-sky" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#2E5F5A" />
                      <stop offset="55%" stopColor="#1B2A4A" />
                      <stop offset="100%" stopColor="#111B31" />
                    </linearGradient>
                    <linearGradient id="hero-glow" x1="0" x2="1" y1="0" y2="1">
                      <stop offset="0%" stopColor="#E0A94E" stopOpacity=".9" />
                      <stop offset="100%" stopColor="#C4703A" stopOpacity=".25" />
                    </linearGradient>
                    <radialGradient id="hero-lamp" cx="50%" cy="45%" r="55%">
                      <stop offset="0%" stopColor="#FBE8B8" />
                      <stop offset="55%" stopColor="#E0A94E" />
                      <stop offset="100%" stopColor="#C4703A" stopOpacity="0" />
                    </radialGradient>
                    <clipPath id="hero-arch">
                      <path d="M76 486V226c0-74 60-134 134-134s134 60 134 134v260H76Z" />
                    </clipPath>
                  </defs>
                  <rect fill="url(#hero-sky)" height="520" width="420" />
                  <g clipPath="url(#hero-arch)">
                    <rect fill="url(#hero-sky)" height="520" width="420" />
                    <circle cx="210" cy="180" fill="url(#hero-lamp)" r="150" />
                    <path
                      d="M0 438c70-40 128-40 198 0s138 40 222 0v82H0v-82Z"
                      fill="#C4703A"
                      opacity=".55"
                    />
                    <path
                      d="M0 470c80-30 138-18 210 8s132 20 210-10v52H0v-50Z"
                      fill="#9E2B25"
                      opacity=".55"
                    />
                    <g fill="none" stroke="#E0A94E" strokeWidth="1.4" opacity=".8">
                      <path d="M120 300v-64M300 310v-74M170 270v-48M250 285v-54" />
                      <path d="M120 300h-12M120 300h12M300 310h-12M300 310h12M170 270h-9M170 270h9M250 285h-10M250 285h10" />
                    </g>
                    <g fill="#E0A94E">
                      <path d="m120 300-16 22h32l-16-22Z" opacity=".95" />
                      <path d="m300 310-18 24h36l-18-24Z" opacity=".95" />
                      <path d="m170 270-12 17h24l-12-17Z" opacity=".85" />
                      <path d="m250 285-14 19h28l-14-19Z" opacity=".9" />
                    </g>
                    <g stroke="#FBE8B8" strokeWidth="2" opacity=".65">
                      <path d="M76 486V226c0-74 60-134 134-134s134 60 134 134v260" fill="none" />
                      <path d="M96 486V228c0-63 51-114 114-114s114 51 114 114v258" fill="none" opacity=".45" />
                    </g>
                  </g>
                  <path
                    d="M54 486V222c0-86 70-156 156-156s156 70 156 156v264"
                    fill="none"
                    stroke="url(#hero-glow)"
                    strokeWidth="3"
                  />
                  <g fill="#E0A94E">
                    <circle cx="64" cy="126" r="4" />
                    <circle cx="356" cy="156" r="3" />
                    <circle cx="342" cy="88" r="2.5" />
                    <path d="m310 76 4 8 9 1-6.5 6 1.5 9-8-4.2-8 4.2 1.5-9-6.5-6 9-1 4-8Z" opacity=".7" />
                  </g>
                </svg>
                <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-gold/25 bg-night/75 p-4 text-cream backdrop-blur-md sm:inset-x-6">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[0.66rem] font-bold uppercase tracking-[0.2em] text-gold">
                        Evening pick
                      </p>
                      <p className="mt-1 font-display text-2xl leading-tight">
                        Brass lantern, hand-cut
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-gold px-3 py-1 text-xs font-bold text-night">
                      AED 240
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
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-terracotta">
              Explore the market
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl leading-tight text-ink sm:text-5xl">
              Every corner has something worth finding.
            </h2>
          </div>
          <Link
            className="btn-ghost self-start border border-terracotta/25 sm:self-auto"
            href="/sell"
          >
            Open a stall
          </Link>
        </div>
        <OrnateDivider className="my-8" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {marketCategories.map((category) => (
            <Link
              className={`group relative overflow-hidden rounded-[2rem] border border-terracotta/20 bg-linear-to-br ${category.gradient} p-6 shadow-market transition duration-300 hover:-translate-y-1 hover:border-gold/70 hover:shadow-lantern`}
              href={`/browse?category=${category.slug}`}
              key={category.name}
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid h-14 w-12 place-items-center rounded-t-[3rem] border border-terracotta/25 bg-cream/70 text-terracotta shadow-sm transition group-hover:border-gold/70 group-hover:bg-gold/15">
                  <MarketGlyph className="h-7 w-7" name={category.glyph} />
                </span>
                <span className="rounded-full bg-cream/70 px-3 py-1 text-xs font-bold text-ink-soft">
                  {category.count} {category.count === 1 ? "find" : "finds"}
                </span>
              </div>
              <h3 className="mt-6 font-display text-2xl text-ink transition group-hover:text-terracotta">
                {category.name}
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-ink-soft">
                {category.blurb}
              </p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-terracotta">
                Wander in
                <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section
        className="relative overflow-hidden border-y border-terracotta/15 bg-sand/55 py-16 lg:py-24"
        id="featured"
      >
        <MashrabiyaOverlay
          className="pointer-events-none absolute inset-0 text-terracotta opacity-[0.045]"
          id="featured-mashrabiya"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-terracotta">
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
        className="relative overflow-hidden bg-navy py-16 text-parchment lg:py-24"
        id="trust"
      >
        <MashrabiyaOverlay
          className="pointer-events-none absolute inset-0 text-gold opacity-[0.07]"
          id="trust-mashrabiya"
        />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.92fr_1.08fr] lg:px-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
              Why Ittifaq
            </p>
            <h2 className="mt-3 max-w-xl font-display text-4xl leading-tight text-cream sm:text-5xl">
              A market built on trust.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-8 text-sandstone/80">
              The best markets run on reputation. We keep that warmth and add
              the clarity of a modern marketplace, so every deal feels personal
              and protected.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="btn-primary" href="/register">
                Join the market
              </Link>
              <Link
                className="btn-ghost border border-gold/30 text-sandstone hover:bg-white/5 hover:text-gold"
                href="/login"
              >
                Sign in
              </Link>
            </div>
          </div>
          <div className="space-y-3">
            {trustItems.map((item, index) => (
              <div
                className="stitched-frame relative overflow-hidden rounded-[1.5rem] border border-gold/20 bg-white/5 p-5 sm:p-6"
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
                    <p className="mt-2 text-sm leading-7 text-sandstone/70">
                      {item.body}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="arch-card relative overflow-hidden border border-gold/50 bg-lantern p-8 text-cream shadow-lantern sm:p-12 lg:p-16">
          <MashrabiyaOverlay
            className="pointer-events-none absolute inset-0 text-cream opacity-[0.12]"
            id="cta-mashrabiya"
          />
          <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-cream/75">
                Your stall is waiting
              </p>
              <h2 className="mt-3 max-w-2xl font-display text-4xl leading-tight sm:text-5xl">
                Bring your craft to the market.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-8 text-cream/80">
                Open a stall in minutes, verify your phone, and meet buyers who
                value the story behind what you make.
              </p>
            </div>
            <div className="flex flex-col gap-3 lg:items-end">
              <Link
                className="btn-secondary !border-cream/45 !bg-night/20 !text-cream hover:!bg-night/30"
                href="/register"
              >
                Create your account
              </Link>
              <Link
                className="btn-ghost text-cream/80 hover:bg-white/10 hover:text-cream"
                href="/login"
              >
                I already have an account
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

export const instant = false;
