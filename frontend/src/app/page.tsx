import Link from "next/link";

import { BottomTabBar } from "@/components/bottom-tab-bar";
import { FilterSidebar } from "@/components/filter-sidebar";
import { HomeCta } from "@/components/home-cta";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
} from "@/components/icons";
import { ListingCard } from "@/components/listing-card";
import { MarketGlyph } from "@/components/ornaments";
import { PlatformTag } from "@/components/platform-tag";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SectionHeading } from "@/components/ui";
import {
  getCategories,
  getListings,
  type Listing,
} from "@/lib/marketplace";

const heroTones = {
  clay: "from-brand via-[#3a4048] to-brand-deep",
  teal: "from-teal via-[#3b8499] to-teal-deep",
  gold: "from-copper via-gold to-copper-deep",
  ruby: "from-[#c1544a] via-ruby to-[#7d1a12]",
};

const trustItems = [
  {
    icon: ShieldCheck,
    title: "Buyer protection",
    body: "Every order is covered from payment to pickup, with a clear record for both sides.",
  },
  {
    icon: BadgeCheck,
    title: "Verified sellers",
    body: "Phone-verified people with real reviews, so you know who is behind the stall.",
  },
  {
    icon: MessageCircle,
    title: "Safe chat",
    body: "Keep questions, offers, and order details in one saved, private thread.",
  },
];

function CollectionCard({
  title,
  eyebrow,
  description,
  href,
  listings,
}: {
  title: string;
  eyebrow: string;
  description: string;
  href: string;
  listings: Listing[];
}) {
  return (
    <Link
      className="group flex flex-col overflow-hidden rounded-[1.5rem] border border-line bg-cream p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-charcoal/25 hover:shadow-card sm:p-7"
      href={href}
    >
      <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-copper-deep">
        {eyebrow}
      </p>
      <h3 className="mt-2 font-display text-3xl font-semibold leading-tight text-charcoal">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-ink-soft">{description}</p>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {listings.length > 0
          ? listings.slice(0, 3).map((listing) => (
              <div
                className={`relative aspect-square overflow-hidden rounded-xl bg-linear-to-br ${heroTones[listing.tone]}`}
                key={listing.id}
              >
                {listing.images?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    alt={listing.title}
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    src={listing.images[0]}
                  />
                ) : (
                  <span className="absolute inset-0 grid place-items-center text-white/85">
                    <MarketGlyph className="h-8 w-8" name={listing.glyph} />
                  </span>
                )}
              </div>
            ))
          : Array.from({ length: 3 }).map((_, index) => (
              <div
                className={`grid aspect-square place-items-center rounded-xl bg-linear-to-br ${
                  index === 0
                    ? "from-copper to-copper-deep"
                    : index === 1
                      ? "from-teal to-teal-deep"
                      : "from-brand to-brand-deep"
                } text-white/85`}
                key={index}
              >
                <MarketGlyph className="h-8 w-8" name={index === 1 ? "fashion" : "home"} />
              </div>
            ))}
      </div>
      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-teal-deep">
        Explore the edit
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

export default async function Home() {
  const [allListings, marketCategories] = await Promise.all([
    getListings().catch(() => []),
    getCategories().catch(() => []),
  ]);
  const featured = allListings.slice(0, 6);
  const homeEdit = allListings
    .filter((listing) => listing.categorySlug === "home-living")
    .slice(0, 3);
  const budgetEdit = allListings
    .filter((listing) => listing.priceValue <= 1500)
    .slice(0, 3);
  const totalListings =
    allListings.length ||
    marketCategories.reduce((sum, category) => sum + category.count, 0);
  const roundedListings =
    totalListings >= 1000
      ? `${Math.floor(totalListings / 1000)}k+`
      : totalListings >= 10
        ? `${Math.floor(totalListings / 10) * 10}+`
        : `${totalListings}`;

  return (
    <main className="overflow-x-clip">
      <SiteHeader />

      <section className="relative border-b border-line bg-mist">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--color-teal-soft),transparent_55%)]"
        />
        <div className="page-measure relative grid items-center gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:py-20">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <PlatformTag source="Vinted" />
            </div>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[0.98] tracking-[-0.02em] text-charcoal sm:text-6xl lg:text-7xl">
              Good finds, from
              <span className="block text-teal-deep">people you can trust.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-ink-soft sm:text-lg">
              A calmer way to buy and sell in Egypt. Browse honest listings from
              verified people, pay with confidence, and keep every conversation
              in one place.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link className="btn-primary" href="/browse">
                Browse finds
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link className="btn-secondary" href="/trust-safety">
                How buyer protection works
              </Link>
            </div>
            <dl className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t border-line pt-5">
              {[
                [roundedListings, "curated finds"],
                ["4.8", "buyer rating"],
                ["48h", "support window"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="font-display text-3xl font-semibold text-charcoal">{value}</dt>
                  <dd className="mt-1 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-ink-soft">
                    {label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative">
            <div className="rounded-[1.6rem] border border-line bg-cream p-5 shadow-card sm:p-6">
              <PlatformTag className="absolute -top-3 left-5" source="Mercari" />
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-copper-deep">
                    Quick sell
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-semibold leading-tight text-charcoal">
                    Sell in 60 seconds.
                  </h2>
                </div>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-copper-soft text-copper-deep">
                  <Camera className="h-5 w-5" />
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Add a photo, a price, and a short note. We handle the rest.
              </p>
              <form action="/sell" className="mt-5 space-y-3" method="get">
                <label className="block">
                  <span className="field-label">What are you selling?</span>
                  <input
                    className="input-market"
                    name="title"
                    placeholder="Brass lantern, linen shirt..."
                    type="text"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="field-label">Category</span>
                    <select className="input-market appearance-none" defaultValue="" name="category">
                      <option value="">Choose one</option>
                      {marketCategories.map((category) => (
                        <option key={category.slug} value={category.slug}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="field-label">Price (EGP)</span>
                    <input
                      className="input-market"
                      inputMode="numeric"
                      name="price"
                      placeholder="350"
                      type="text"
                    />
                  </label>
                </div>
                <button className="btn-primary w-full" type="submit">
                  Start your listing
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-ink-soft">
                <span className="inline-flex items-center gap-1.5"><Camera className="h-3.5 w-3.5" /> Snap</span>
                <span className="inline-flex items-center gap-1.5"><Tag className="h-3.5 w-3.5" /> Price</span>
                <span className="inline-flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5" /> Publish</span>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-2 z-10 hidden items-center gap-3 rounded-2xl border border-line bg-cream p-3 pr-5 shadow-card sm:flex">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal-soft text-teal-deep">
                <Star className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-ink-soft">
                  Buyer protection
                </p>
                <p className="text-sm font-semibold text-charcoal">Included on every order</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="page-measure py-12 lg:py-16" id="categories">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-copper-deep">
                Shop by category
              </p>
              <PlatformTag source="Mercari" />
            </div>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-charcoal sm:text-4xl">
              Round up your next find.
            </h2>
          </div>
          <Link className="btn-ghost self-start !px-0 text-sm sm:self-auto" href="/browse">
            See all categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {marketCategories.map((category) => (
            <Link
              className="group flex flex-col items-center gap-2 rounded-2xl px-2 py-4 text-center transition hover:bg-cream"
              href={`/browse?category=${category.slug}`}
              key={category.slug}
            >
              <span className="grid h-16 w-16 place-items-center rounded-full border border-line bg-cream text-teal-deep shadow-soft transition group-hover:-translate-y-0.5 group-hover:border-teal/40 group-hover:bg-teal-soft sm:h-20 sm:w-20">
                <MarketGlyph className="h-7 w-7 sm:h-8 sm:w-8" name={category.glyph} />
              </span>
              <span className="text-[0.78rem] font-semibold leading-tight text-charcoal">
                {category.name}
              </span>
              <span className="text-[0.66rem] font-medium uppercase tracking-[0.08em] text-ink-soft">
                {category.count} {category.count === 1 ? "find" : "finds"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-cream py-14 lg:py-20" id="collections">
        <div className="page-measure">
          <SectionHeading
            action={
              <Link className="btn-secondary" href="/browse">
                Browse all collections
              </Link>
            }
            description="Small, seasonal edits picked by people who spend too long looking at the good stuff."
            eyebrow="Curated collections"
            title="Edits worth settling into."
          />
          <div className="mt-3">
            <PlatformTag source="Etsy" />
          </div>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <CollectionCard
              description="Warm ceramics, woven textiles, and low lamps for slower evenings at home."
              eyebrow="Cosy home edit"
              href="/browse?category=home-living"
              listings={homeEdit}
              title="A softer corner of the market."
            />
            <CollectionCard
              description="Small treasures and everyday keepers, all under EGP 1,500."
              eyebrow="Under EGP 1,500 gems"
              href="/browse?max=1500"
              listings={budgetEdit}
              title="Good things, gentle prices."
            />
          </div>
        </div>
      </section>

      <section className="page-measure py-14 lg:py-20" id="featured">
        <SectionHeading
          action={<BrowseButton />}
          description="Filter by condition, size, price, and verified sellers. Every card includes buyer protection."
          eyebrow="Fresh finds"
          title="The market, filtered your way."
        />
        <div className="mt-3">
          <PlatformTag source="Vinted" />
        </div>

        <div className="mt-7 grid gap-8 lg:grid-cols-[280px_1fr]">
          <FilterSidebar
            className="hidden lg:sticky lg:top-32 lg:block lg:self-start"
            showCategories={false}
            showSearch={false}
          />

          <div>
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-cream p-2.5 shadow-soft">
              <span className="hidden pl-2 pr-1 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-ink-soft sm:inline">
                Filter
              </span>
              <Link className="chip" data-active="true" href="/browse">
                All finds
              </Link>
              <Link className="chip" href="/browse?condition=Like+new">
                Like new
              </Link>
              <Link className="chip" href="/browse?handmade=1">
                Handmade
              </Link>
              <Link className="chip" href="/browse?max=1500">
                Under EGP 1,500
              </Link>
              <Link className="chip" href="/browse?verified=1">
                Verified only
              </Link>
              <Link className="chip ml-auto lg:hidden" href="/browse">
                All filters
              </Link>
            </div>

            {featured.length > 0 ? (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {featured.map((listing) => (
                  <ListingCard
                    badge={listing.badge}
                    category={listing.category}
                    glyph={listing.glyph}
                    href={`/listing/${listing.id}`}
                    key={listing.id}
                    location={listing.location}
                    note={listing.note}
                    patternId={`home-${listing.id}`}
                    price={listing.price}
                    title={listing.title}
                    tone={listing.tone}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-line bg-cream px-6 py-16 text-center">
                <p className="font-display text-2xl text-charcoal">The shelves are being restocked.</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-soft">
                  Browse the full market while the next set of finds is checked and photographed.
                </p>
                <Link className="btn-primary mt-5" href="/browse">
                  Browse the market
                </Link>
              </div>
            )}

            <div className="mt-6 flex justify-center">
              <Link className="btn-secondary" href="/browse">
                See all finds
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white py-14 lg:py-16" id="trust">
        <div className="page-measure">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-copper-deep">
                  Why Ittifaq
                </p>
                <PlatformTag source="Vinted" />
              </div>
              <h2 className="mt-2 max-w-xl font-display text-4xl font-semibold leading-tight text-charcoal">
                A market built on trust.
              </h2>
            </div>
            <Link className="btn-secondary self-start sm:self-auto" href="/trust-safety">
              Read the trust guide
            </Link>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {trustItems.map(({ icon: Icon, title, body }) => (
              <div className="rounded-2xl border border-line bg-cream p-6 shadow-soft" key={title}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-teal-soft text-teal-deep">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-charcoal">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-ink-soft">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <HomeCta />

      <SiteFooter />
      <BottomTabBar />
    </main>
  );
}

function BrowseButton() {
  return (
    <Link className="btn-secondary" href="/browse">
      Browse all finds
    </Link>
  );
}

export const instant = false;
