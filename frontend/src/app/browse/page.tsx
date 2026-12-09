import type { Metadata } from "next";
import Link from "next/link";

import { BrowseSort } from "@/components/browse-sort";
import { FilterSidebar } from "@/components/filter-sidebar";
import { ListingCard } from "@/components/listing-card";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { PlatformTag } from "@/components/platform-tag";
import { Breadcrumbs, EmptyState, SectionHeading } from "@/components/ui";
import { getCategories, getListings } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Browse",
  description: "Wander the stalls and find something with a story.",
};

type BrowseParams = {
  q?: string | string[];
  category?: string | string[];
  sort?: string | string[];
  page?: string | string[];
  condition?: string | string[];
  size?: string | string[];
  min?: string | string[];
  max?: string | string[];
  verified?: string | string[];
  handmade?: string | string[];
  location?: string | string[];
};

type BrowseProps = {
  searchParams: Promise<BrowseParams>;
};

const PAGE_SIZE = 9;
const sortOptions = ["Curated picks", "Newest first", "Price: low to high", "Price: high to low", "Nearest to me"];
const handmadeCategories = ["home-living", "fashion", "collectibles"];

function first(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function list(value?: string | string[]) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function browseHref(state: {
  q?: string;
  category?: string;
  sort?: string;
  page?: number;
  conditions?: string[];
  sizes?: string[];
  min?: string;
  max?: string;
  verified?: boolean;
  handmade?: boolean;
  location?: string;
}) {
  const search = new URLSearchParams();
  if (state.q) search.set("q", state.q);
  if (state.category) search.set("category", state.category);
  if (state.sort) search.set("sort", state.sort);
  if (state.page && state.page > 1) search.set("page", String(state.page));
  state.conditions?.forEach((condition) => search.append("condition", condition));
  state.sizes?.forEach((size) => search.append("size", size));
  if (state.min) search.set("min", state.min);
  if (state.max) search.set("max", state.max);
  if (state.verified) search.set("verified", "1");
  if (state.handmade) search.set("handmade", "1");
  if (state.location) search.set("location", state.location);
  const query = search.toString();
  return query ? `/browse?${query}` : "/browse";
}

export default async function BrowsePage({ searchParams }: BrowseProps) {
  const params = await searchParams;
  const q = first(params.q);
  const query = q.trim().toLowerCase();
  const categorySlug = first(params.category);
  const sortParam = first(params.sort);
  const sort = sortOptions.includes(sortParam) ? sortParam : undefined;
  const conditions = list(params.condition);
  const sizes = list(params.size);
  const min = first(params.min);
  const max = first(params.max);
  const verified = first(params.verified) === "1";
  const handmade = first(params.handmade) === "1";
  const location = first(params.location);
  const requestedPage = Number.parseInt(first(params.page) || "1", 10);
  const [allListings, marketCategories] = await Promise.all([
    getListings(),
    getCategories(),
  ]);
  const activeCategory = marketCategories.find((category) => category.slug === categorySlug);
  const minValue = Number.parseInt(min, 10);
  const maxValue = Number.parseInt(max, 10);

  const filtered = allListings.filter((listing) => {
    const matchesCategory = categorySlug ? listing.categorySlug === categorySlug : true;
    const matchesQuery = query
      ? [listing.title, listing.category, listing.note, listing.location]
          .join(" ")
          .toLowerCase()
          .includes(query)
      : true;
    const haystack = [
      listing.title,
      listing.category,
      listing.note,
      listing.description,
      ...listing.specs.map((spec) => `${spec.label} ${spec.value}`),
    ]
      .join(" ")
      .toLowerCase();
    const matchesCondition =
      conditions.length === 0 ||
      conditions.some((condition) => listing.condition.toLowerCase().includes(condition.toLowerCase()));
    const matchesSize =
      sizes.length === 0 || sizes.some((size) => haystack.includes(size.toLowerCase()));
    const matchesHandmade = !handmade || handmadeCategories.includes(listing.categorySlug);
    const matchesMin = Number.isFinite(minValue) ? listing.priceValue >= minValue : true;
    const matchesMax = Number.isFinite(maxValue) ? listing.priceValue <= maxValue : true;
    const matchesLocation = location
      ? listing.location.toLowerCase().includes(location.toLowerCase())
      : true;

    return (
      matchesCategory &&
      matchesQuery &&
      matchesCondition &&
      matchesSize &&
      matchesHandmade &&
      matchesMin &&
      matchesMax &&
      matchesLocation
    );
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
  const state = { q, category: categorySlug, sort, conditions, sizes, min, max, verified, handmade, location };
  const baseFilters = { q, sort, conditions, sizes, min, max, verified, handmade, location };

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href="/sell">
              Sell an item
            </Link>
            <Link className="btn-secondary" href="/favorites">
              Saved finds
            </Link>
          </>
        }
        description="Wander the stalls, follow a category, or search for something specific. Every find below comes from a phone-verified seller."
        eyebrow="The market"
        title={activeCategory ? activeCategory.name : "Browse the market."}
      />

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
          <FilterSidebar
            categories={marketCategories}
            className="lg:sticky lg:top-32 lg:self-start"
            category={categorySlug}
            conditions={conditions}
            handmade={handmade}
            location={location}
            max={max}
            min={min}
            q={q}
            showCategories
            showSearch
            sizes={sizes}
            sort={sort}
            verified={verified}
          />

          <section>
            <SectionHeading
              action={<BrowseSort defaultValue={sort ?? ""} options={sortOptions} />}
              description={
                query
                  ? `Showing results for “${q}” from phone-verified sellers.`
                  : "A rotating shelf of handmade, pre-loved, and hard-to-find things."
              }
              eyebrow={`${sorted.length} finds`}
              title={activeCategory ? `In ${activeCategory.name}` : "Handpicked for the season"}
            />

            <div className="mt-3 flex items-center gap-2">
              <PlatformTag source="Vinted" />
              <span className="text-xs font-medium text-ink-soft">
                Filter chips and sort
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-cream p-2.5 shadow-soft">
              <Link
                className="chip"
                data-active={!categorySlug && conditions.length === 0 && sizes.length === 0 && !min && !max && !verified && !handmade && !location ? "true" : undefined}
                href={browseHref({ q, sort })}
              >
                All finds
              </Link>
              <Link
                className="chip"
                data-active={handmade ? "true" : undefined}
                href={browseHref({ ...baseFilters, category: undefined, handmade: true })}
              >
                Handmade
              </Link>
              <Link
                className="chip"
                data-active={conditions.includes("Like new") ? "true" : undefined}
                href={browseHref({ ...baseFilters, conditions: ["Like new"] })}
              >
                Like new
              </Link>
              <Link
                className="chip"
                data-active={max === "1500" ? "true" : undefined}
                href={browseHref({ ...baseFilters, max: "1500" })}
              >
                Under EGP 1,500
              </Link>
              <Link
                className="chip"
                data-active={verified ? "true" : undefined}
                href={browseHref({ ...baseFilters, verified: true })}
              >
                Verified only
              </Link>
              <Link
                className="chip"
                data-active={location ? "true" : undefined}
                href={browseHref({ ...baseFilters, location: location ? undefined : "Cairo" })}
              >
                Near Cairo
              </Link>
              <span className="ml-auto hidden items-center gap-1.5 pr-1 text-[0.66rem] font-semibold uppercase tracking-[0.12em] text-ink-soft lg:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-green" />
                Buyer protection on every card
              </span>
            </div>

            {visibleListings.length > 0 ? (
              <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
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
              <div className="mt-5">
                <EmptyState
                  action={
                    <Link className="btn-secondary" href="/browse">
                      Clear filters
                    </Link>
                  }
                  body="Try a different word, or loosen a filter and wander one of the categories."
                  title="No finds in this corner yet."
                />
              </div>
            )}

            {totalPages > 1 ? (
              <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
                <p className="text-sm text-ink-soft">
                  Page {page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  {page > 1 ? (
                    <Link
                      className="btn-secondary !px-4 !py-2 text-sm"
                      href={`${browseHref({ ...state, page: page - 1 })}#browse-top`}
                    >
                      Previous
                    </Link>
                  ) : null}
                  {page < totalPages ? (
                    <Link
                      className="btn-secondary !px-4 !py-2 text-sm"
                      href={`${browseHref({ ...state, page: page + 1 })}#browse-top`}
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
