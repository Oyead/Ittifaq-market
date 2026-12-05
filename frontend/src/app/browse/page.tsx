import type { Metadata } from "next";
import Link from "next/link";

import { BrowseSort } from "@/components/browse-sort";
import { FilterCheckbox } from "@/components/filter-checkbox";
import { IntegerInput } from "@/components/integer-input";
import { ListingCard } from "@/components/listing-card";
import { MarketGlyph } from "@/components/ornaments";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import { Breadcrumbs, EmptyState, SectionHeading } from "@/components/ui";
import { getCategories, getListings } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Browse",
  description: "Wander the stalls and find something with a story.",
};

type BrowseProps = {
  searchParams: Promise<{ q?: string; category?: string; sort?: string; page?: string }>;
};

const PAGE_SIZE = 9;
const sortOptions = ["Curated picks", "Newest first", "Price: low to high", "Price: high to low", "Nearest to me"];

function browseHref({
  q,
  category,
  sort,
  page,
}: {
  q?: string;
  category?: string;
  sort?: string;
  page?: number;
}) {
  const search = new URLSearchParams();
  if (q) search.set("q", q);
  if (category) search.set("category", category);
  if (sort) search.set("sort", sort);
  if (page && page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `/browse?${query}` : "/browse";
}

export default async function BrowsePage({ searchParams }: BrowseProps) {
  const params = await searchParams;
  const query = params.q?.trim().toLowerCase() ?? "";
  const categorySlug = params.category ?? "";
  const sort = sortOptions.includes(params.sort ?? "")
    ? (params.sort as string)
    : undefined;
  const requestedPage = Number.parseInt(params.page ?? "1", 10);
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

  const sorted = [...filtered];
  if (sort === "Newest first") {
    sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } else if (sort === "Price: low to high") {
    sorted.sort((a, b) => a.priceValue - b.priceValue);
  } else if (sort === "Price: high to low") {
    sorted.sort((a, b) => b.priceValue - a.priceValue);
  }

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Number.isFinite(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, totalPages)
    : 1;
  const visibleListings = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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

      <div className="page-measure pb-16">
        <div className="scroll-mt-28" id="browse-top">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Browse", href: "/browse" },
              ...(activeCategory ? [{ label: activeCategory.name }] : []),
            ]}
          />
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="space-y-4">
            <details className="border border-terracotta/20 bg-cream/80 p-5 shadow-market lg:open" open>
              <summary className="cursor-pointer list-none font-display text-2xl text-ink lg:pointer-events-none">
                Filters
              </summary>
              <div className="mt-5 space-y-6">
                <form action="/browse" className="space-y-2" method="get">
                  <label className="field-label" htmlFor="browse-search">
                    Search
                  </label>
                  <input
                    className="input-market !rounded-none"
                    defaultValue={params.q ?? ""}
                    id="browse-search"
                    name="q"
                    placeholder="Brass lantern, linen..."
                    type="search"
                  />
                  {categorySlug ? <input name="category" type="hidden" value={categorySlug} /> : null}
                  {sort ? <input name="sort" type="hidden" value={sort} /> : null}
                  <button className="btn-secondary w-full !rounded-none !py-2.5 text-sm" type="submit">
                    Search the market
                  </button>
                </form>

                <div>
                  <p className="field-label">Categories</p>
                  <div className="space-y-1">
                    <Link
                      className="block rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-sand/70 hover:text-terracotta"
                      href={browseHref({ q: params.q, sort })}
                    >
                      All categories
                    </Link>
                    {marketCategories.map((category) => (
                      <Link
                        className={`grid grid-cols-[1fr_auto] items-center gap-3 rounded-xl px-3 py-2 text-sm transition hover:bg-sand/70 ${
                          category.slug === categorySlug
                            ? "bg-gold/15 font-bold text-terracotta"
                            : "font-medium text-ink-soft hover:text-terracotta"
                        }`}
                        href={browseHref({ q: params.q, category: category.slug, sort })}
                        key={category.slug}
                      >
                        <span className="inline-flex min-w-0 items-center gap-2">
                          <MarketGlyph className="h-4 w-4 shrink-0" name={category.glyph} />
                          <span className="truncate">{category.name}</span>
                        </span>
                        <span className="text-right text-sm leading-5 tabular-nums text-ink-soft/70">
                          {category.count}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="field-label">Condition</p>
                  {["Like new", "Excellent", "Good", "For parts"].map((condition) => (
                    <FilterCheckbox key={condition}>{condition}</FilterCheckbox>
                  ))}
                </div>

                <div>
                  <p className="field-label">Price (AED)</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="mb-1 block text-[0.66rem] font-bold uppercase tracking-[0.14em] text-ink-soft">
                        Min
                      </span>
                      <IntegerInput
                        aria-label="Minimum price"
                        className="input-market !h-11 !min-h-11 !px-3 !py-0 text-left text-sm"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[0.66rem] font-bold uppercase tracking-[0.14em] text-ink-soft">
                        Max
                      </span>
                      <IntegerInput
                        aria-label="Maximum price"
                        className="input-market !h-11 !min-h-11 !px-3 !py-0 text-left text-sm"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <p className="field-label">Seller</p>
                  <FilterCheckbox defaultChecked interactive={false}>
                    Phone verified only
                  </FilterCheckbox>
                </div>
              </div>
            </details>

            <div className="border border-gold/30 bg-navy p-5 text-parchment shadow-market">
              <p className="text-[0.66rem] font-bold uppercase tracking-[0.2em] text-gold">Seller note</p>
              <p className="mt-2 font-display text-2xl leading-tight text-cream">
                A good listing tells the truth about the little marks.
              </p>
              <Link className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-gold" href="/trust-safety">
                Read the trust guide <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>

          <section>
            <SectionHeading
              action={<BrowseSort defaultValue={sort ?? ""} options={sortOptions} />}
              description={
                query
                  ? `Showing results for “${params.q}” from phone-verified sellers.`
                  : "A rotating shelf of handmade, pre-loved, and hard-to-find things."
              }
              eyebrow={`${sorted.length} finds`}
              title={activeCategory ? `In ${activeCategory.name}` : "Handpicked for the season"}
            />

            {visibleListings.length > 0 ? (
              <div className="mt-7 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {visibleListings.map((listing) => (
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

            {totalPages > 1 ? (
              <div className="mt-10 flex items-center justify-between border-t border-terracotta/15 pt-6">
                <p className="text-sm text-ink-soft">
                  Page {page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  {page > 1 ? (
                    <Link
                      className="btn-secondary !px-4 !py-2 text-sm"
                      href={`${browseHref({ q: params.q, category: categorySlug, sort, page: page - 1 })}#browse-top`}
                    >
                      Previous
                    </Link>
                  ) : null}
                  {page < totalPages ? (
                    <Link
                      className="btn-secondary !px-4 !py-2 text-sm"
                      href={`${browseHref({ q: params.q, category: categorySlug, sort, page: page + 1 })}#browse-top`}
                    >
                      Next
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
