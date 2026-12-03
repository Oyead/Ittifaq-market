import type { Metadata } from "next";
import Link from "next/link";

import { ListingCard } from "@/components/listing-card";
import { MarketGlyph } from "@/components/ornaments";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, EmptyState, SectionHeading } from "@/components/ui";
import { getCategories, getListings } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Browse",
  description: "Wander the stalls and find something with a story.",
};

type BrowseProps = {
  searchParams: Promise<{ q?: string; category?: string; sort?: string }>;
};

const sortOptions = ["Curated picks", "Newest first", "Price: low to high", "Price: high to low", "Nearest to me"];

export default async function BrowsePage({ searchParams }: BrowseProps) {
  const params = await searchParams;
  const query = params.q?.trim().toLowerCase() ?? "";
  const categorySlug = params.category ?? "";
  const [allListings, marketCategories] = await Promise.all([
    getListings(),
    getCategories(),
  ]);
  const activeCategory = marketCategories.find((category) => category.slug === categorySlug);

  const filtered = allListings.filter((listing) => {
    const matchesCategory = categorySlug ? listing.categorySlug === categorySlug : true;
    const matchesQuery = query
      ? [listing.title, listing.category, listing.note, listing.location]
          .join(" ")
          .toLowerCase()
          .includes(query)
      : true;
    return matchesCategory && matchesQuery;
  });

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href="/sell">
              Open a stall
            </Link>
            <Link className="btn-secondary" href="/favorites">
              Saved finds
            </Link>
          </>
        }
        description="Wander the stalls, follow a category, or search for something specific. Every find below comes from a phone-verified seller."
        eyebrow="The market"
        title={activeCategory ? activeCategory.name : "Browse the market."}
      >

      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Browse", href: "/browse" },
            ...(activeCategory ? [{ label: activeCategory.name }] : []),
          ]}
        />

        <div className="mt-6 grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="space-y-4">
            <details className="arch-card-sm border border-terracotta/20 bg-cream/80 p-5 shadow-market lg:open" open>
              <summary className="cursor-pointer list-none font-display text-2xl text-ink lg:pointer-events-none">
                Filters
              </summary>
              <div className="mt-5 space-y-6">
                <form action="/browse" className="space-y-2" method="get">
                  <label className="field-label" htmlFor="browse-search">
                    Search
                  </label>
                  <input
                    className="input-market"
                    defaultValue={params.q ?? ""}
                    id="browse-search"
                    name="q"
                    placeholder="Brass lantern, linen..."
                    type="search"
                  />
                  {categorySlug ? <input name="category" type="hidden" value={categorySlug} /> : null}
                  <button className="btn-secondary w-full !py-2.5 text-sm" type="submit">
                    Search the market
                  </button>
                </form>

                <div>
                  <p className="field-label">Categories</p>
                  <div className="space-y-1">
                    <Link
                      className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-sand/70 hover:text-terracotta"
                      href="/browse"
                    >
                      All categories
                    </Link>
                    {marketCategories.map((category) => (
                      <Link
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm transition hover:bg-sand/70 ${
                          category.slug === categorySlug
                            ? "bg-gold/15 font-bold text-terracotta"
                            : "font-medium text-ink-soft hover:text-terracotta"
                        }`}
                        href={`/browse?category=${category.slug}`}
                        key={category.slug}
                      >
                        <span className="inline-flex items-center gap-2">
                          <MarketGlyph className="h-4 w-4" name={category.glyph} />
                          {category.name}
                        </span>
                        <span className="text-xs text-ink-soft/70">{category.count}</span>
                      </Link>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="field-label">Condition</p>
                  {["Like new", "Excellent", "Good", "For parts"].map((condition) => (
                    <label className="mt-2 flex items-center gap-2 text-sm text-ink-soft" key={condition}>
                      <input className="h-4 w-4 accent-terracotta" type="checkbox" />
                      {condition}
                    </label>
                  ))}
                </div>

                <div>
                  <p className="field-label">Price (AED)</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input aria-label="Minimum price" className="input-market !min-h-10 !py-2" placeholder="Min" type="number" />
                    <input aria-label="Maximum price" className="input-market !min-h-10 !py-2" placeholder="Max" type="number" />
                  </div>
                </div>

                <div>
                  <p className="field-label">Seller</p>
                  <label className="flex items-center gap-2 text-sm text-ink-soft">
                    <input className="h-4 w-4 accent-terracotta" defaultChecked type="checkbox" />
                    Phone verified only
                  </label>
                </div>
              </div>
            </details>

            <div className="arch-card-sm relative overflow-hidden border border-gold/30 bg-navy p-5 text-parchment">
              <p className="text-[0.66rem] font-bold uppercase tracking-[0.2em] text-gold">Seller note</p>
              <p className="mt-2 font-display text-2xl leading-tight text-cream">
                A good listing tells the truth about the little marks.
              </p>
              <Link className="mt-4 inline-flex text-sm font-bold text-gold" href="/trust-safety">
                Read the trust guide →
              </Link>
            </div>
          </aside>

          <section>
            <SectionHeading
              action={
                <label className="flex items-center gap-2 text-sm text-ink-soft">
                  <span className="shrink-0">Sort</span>
                  <select className="input-market !min-h-10 max-w-52 !py-2 text-sm" defaultValue={sortOptions[0]}>
                    {sortOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
              }
              description={
                query
                  ? `Showing results for “${params.q}” from phone-verified sellers.`
                  : "A rotating shelf of handmade, pre-loved, and hard-to-find things."
              }
              eyebrow={`${filtered.length} finds`}
              title={activeCategory ? `In ${activeCategory.name}` : "Handpicked for the season"}
            />

            <div className="mt-6 flex flex-wrap gap-2">
              <Badge tone="teal">Phone verified</Badge>
              <Badge tone="gold">Local pickup</Badge>
              <Badge tone="clay">Buyer protection</Badge>
              <Badge tone="ruby">Price negotiable</Badge>
            </div>

            {filtered.length > 0 ? (
              <div className="mt-7 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map((listing) => (
                  <ListingCard
                    badge={listing.badge}
                    category={listing.category}
                    glyph={listing.glyph}
                    href={`/listing/${listing.id}`}
                    key={listing.id}
                    location={listing.location}
                    note={listing.note}
                    patternId={`browse-${listing.id}`}
                    price={listing.price}
                    title={listing.title}
                    tone={listing.tone}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-7">
                <EmptyState
                  action={
                    <Link className="btn-secondary" href="/browse">
                      Clear filters
                    </Link>
                  }
                  body="Try a different word, or wander one of the categories above."
                  title="No finds in this corner yet."
                />
              </div>
            )}

            <div className="mt-10 flex items-center justify-between border-t border-terracotta/15 pt-6">
              <p className="text-sm text-ink-soft">Page 1 of 4</p>
              <div className="flex gap-2">
                <span className="btn-ghost border border-terracotta/15 !px-4 !py-2 text-sm opacity-50">Previous</span>
                <Link className="btn-secondary !px-4 !py-2 text-sm" href="/browse?page=2">
                  Next
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
