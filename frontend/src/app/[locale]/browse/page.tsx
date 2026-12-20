import type { Metadata } from "next";
import {getLocale, getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { BrowseSort } from "@/components/browse-sort";
import { FilterSidebar } from "@/components/filter-sidebar";
import { ListingCard } from "@/components/listing-card";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { PlatformTag } from "@/components/platform-tag";
import { Breadcrumbs, EmptyState, SectionHeading } from "@/components/ui";
import {
  categoryFilterDefinitions,
  categoryFilterName,
  matchesCategoryFilterOption,
  type CategoryFilterGroup,
} from "@/lib/category-filters";
import { formatPrice } from "@/lib/format";
import { getCategories, getListings } from "@/lib/marketplace";

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Browse.title"),
    description: t("Browse.description"),
  };
}

type BrowseParams = {
  q?: string | string[];
  category?: string | string[];
  sort?: string | string[];
  page?: string | string[];
  condition?: string | string[];
  min?: string | string[];
  max?: string | string[];
  verified?: string | string[];
  handmade?: string | string[];
  location?: string | string[];
  [key: string]: string | string[] | undefined;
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

type BrowseHrefState = {
  q?: string;
  category?: string;
  sort?: string;
  page?: number;
  conditions?: string[];
  filters?: Record<string, string[]>;
  min?: string;
  max?: string;
  verified?: boolean;
  handmade?: boolean;
  location?: string;
};

function browseHref(state: BrowseHrefState) {
  const search = new URLSearchParams();
  if (state.q) search.set("q", state.q);
  if (state.category) search.set("category", state.category);
  if (state.sort) search.set("sort", state.sort);
  if (state.page && state.page > 1) search.set("page", String(state.page));
  state.conditions?.forEach((condition) => search.append("condition", condition));
  Object.entries(state.filters ?? {}).forEach(([name, values]) => {
    values.forEach((value) => search.append(name, value));
  });
  if (state.min) search.set("min", state.min);
  if (state.max) search.set("max", state.max);
  if (state.verified) search.set("verified", "1");
  if (state.handmade) search.set("handmade", "1");
  if (state.location) search.set("location", state.location);
  const query = search.toString();
  return query ? `/browse?${query}` : "/browse";
}

export default async function BrowsePage({ searchParams }: BrowseProps) {
  const locale = await getLocale();
  const tBrowse = await getTranslations("Ui.Browse");
  const tCommon = await getTranslations("Common");
  const params = await searchParams;
  const q = first(params.q);
  const query = q.trim().toLowerCase();
  const categorySlug = first(params.category);
  const sortParam = first(params.sort);
  const sort = sortOptions.includes(sortParam) ? sortParam : undefined;
  const conditions = list(params.condition);
  const min = first(params.min);
  const max = first(params.max);
  const verified = first(params.verified) === "1";
  const handmade = first(params.handmade) === "1";
  const location = first(params.location);
  const requestedPage = Number.parseInt(first(params.page) || "1", 10);
  const [allListings, marketCategories] = await Promise.all([
    getListings(locale),
    getCategories(locale),
  ]);
  const activeCategory = marketCategories.find((category) => category.slug === categorySlug);
  const minValue = Number.parseInt(min, 10);
  const maxValue = Number.parseInt(max, 10);

  const scopedListings = allListings.filter((listing) => {
    const matchesCategory = categorySlug ? listing.categorySlug === categorySlug : true;
    const matchesQuery = query
      ? [listing.title, listing.category, listing.note, listing.location]
          .join(" ")
          .toLowerCase()
          .includes(query)
      : true;
    const matchesCondition =
      conditions.length === 0 ||
      conditions.some((condition) => listing.condition.toLowerCase().includes(condition.toLowerCase()));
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
      matchesHandmade &&
      matchesMin &&
      matchesMax &&
      matchesLocation
    );
  });

  const selectionDefinitions = categorySlug
    ? categoryFilterDefinitions.filter((definition) => definition.slug === categorySlug)
    : categoryFilterDefinitions;
  const selectedFilterSlugs = new Set<string>();
  const selectionsBySlug = new Map<
    string,
    { group: CategoryFilterGroup; selected: string[] }[]
  >();
  selectionDefinitions.forEach((definition) => {
    const selections = definition.groups
      .map((group) => ({
        group,
        selected: list(params[categoryFilterName(definition.slug, group.key)]),
      }))
      .filter((item) => item.selected.length > 0);
    if (selections.length > 0) {
      selectedFilterSlugs.add(definition.slug);
      selectionsBySlug.set(definition.slug, selections);
    }
  });

  const searchCategorySlugs = Array.from(
    new Set(scopedListings.map((listing) => listing.categorySlug)),
  );
  const filterScopeSlugs = categorySlug
    ? [categorySlug]
    : query
      ? Array.from(new Set([...searchCategorySlugs, ...selectedFilterSlugs]))
      : Array.from(selectedFilterSlugs);
  const scopedDefinitions = categoryFilterDefinitions.filter((definition) =>
    filterScopeSlugs.includes(definition.slug),
  );
  const showCategoryLabels = scopedDefinitions.length > 1;
  const activeCategoryFilters = scopedDefinitions.flatMap((definition) => {
    const categoryListings = scopedListings.filter(
      (listing) => listing.categorySlug === definition.slug,
    );
    return definition.groups
      .map((group) => {
        const name = categoryFilterName(definition.slug, group.key);
        const selected = list(params[name]);
        const options = group.options
          .filter(
            (option) =>
              selected.includes(option.value) ||
              categoryListings.some((listing) =>
                matchesCategoryFilterOption(listing, option),
              ),
          )
          .map((option) => ({
            value: option.value,
            checked: selected.includes(option.value),
          }));
        return {
          name,
          label: showCategoryLabels
            ? `${definition.label} · ${group.label}`
            : group.label,
          options,
        };
      })
      .filter((group) => group.options.length > 0);
  });

  const filtered = scopedListings.filter((listing) => {
    if (selectedFilterSlugs.size === 0) return true;
    if (!selectedFilterSlugs.has(listing.categorySlug)) return false;
    const selections = selectionsBySlug.get(listing.categorySlug) ?? [];
    return selections.every(({ group, selected }) =>
      group.options.some(
        (option) =>
          selected.includes(option.value) &&
          matchesCategoryFilterOption(listing, option),
      ),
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
  const categoryFilterValues = Object.fromEntries(
    activeCategoryFilters.map((group) => [group.name, list(params[group.name])]),
  );
  const state: BrowseHrefState = {
    q,
    category: categorySlug,
    sort,
    conditions,
    filters: categoryFilterValues,
    min,
    max,
    verified,
    handmade,
    location,
  };
  const baseFilters: BrowseHrefState = {
    q,
    sort,
    conditions,
    filters: categoryFilterValues,
    min,
    max,
    verified,
    handmade,
    location,
  };

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href="/sell">
              {tCommon("sellAnItem")}
            </Link>
            <Link className="btn-secondary" href="/favorites">
              {tCommon("savedFinds")}
            </Link>
          </>
        }
        description={tBrowse("introBody")}
        eyebrow={tBrowse("introEyebrow")}
        title={activeCategory ? activeCategory.name : tCommon("browseMarket")}
      />

      <div className="page-measure pb-16">
        <div className="scroll-mt-28" id="browse-top">
          <Breadcrumbs
            items={[
              { label: tCommon("home"), href: "/" },
              { label: tCommon("browse"), href: "/browse" },
              ...(activeCategory ? [{ label: activeCategory.name }] : []),
            ]}
          />
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-[280px_1fr]">
          <FilterSidebar
            categories={marketCategories}
            category={categorySlug}
            categoryFilters={activeCategoryFilters}
            categoryFilterValues={categoryFilterValues}
            conditions={conditions}
            handmade={handmade}
            location={location}
            max={max}
            min={min}
            q={q}
            showCategories
            showSearch
            sort={sort}
            verified={verified}
          />

          <section>
            <SectionHeading
              action={<BrowseSort defaultValue={sort ?? ""} options={sortOptions} />}
              description={
                query
                  ? tBrowse("showingResultsFor", { query: q })
                  : tBrowse("rotatingShelf")
              }
              eyebrow={tBrowse("showing", { count: sorted.length })}
              title={activeCategory ? tBrowse("inCategory", { category: activeCategory.name }) : tBrowse("handpickedForSeason")}
            />

            <div className="mt-3 flex items-center gap-2">
              <PlatformTag source="Vinted" />
              <span className="text-xs font-medium text-ink-soft">
                {tBrowse("filterChipsAndSort")}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-cream p-2.5 shadow-soft">
              <Link
                className="chip"
                data-active={!categorySlug && conditions.length === 0 && Object.values(categoryFilterValues).every((values) => values.length === 0) && !min && !max && !verified && !handmade && !location ? "true" : undefined}
                href={browseHref({ q, sort })}
              >
                {tBrowse("allFinds")}
              </Link>
              <Link
                className="chip"
                data-active={handmade ? "true" : undefined}
                href={browseHref({ ...baseFilters, category: undefined, handmade: handmade ? undefined : true })}
              >
                {tBrowse("handmade")}
              </Link>
              <Link
                className="chip"
                data-active={conditions.includes("Like new") ? "true" : undefined}
                href={browseHref({
                  ...baseFilters,
                  conditions: conditions.includes("Like new")
                    ? conditions.filter((condition) => condition !== "Like new")
                    : [...conditions, "Like new"],
                })}
              >
                {tBrowse("likeNew")}
              </Link>
              <Link
                className="chip"
                data-active={max === "1500" ? "true" : undefined}
                href={browseHref({ ...baseFilters, max: max === "1500" ? undefined : "1500" })}
              >
                {tBrowse("underPrice", { price: formatPrice(1500, locale) })}
              </Link>
              <Link
                className="chip"
                data-active={verified ? "true" : undefined}
                href={browseHref({ ...baseFilters, verified: verified ? undefined : true })}
              >
                {tBrowse("verifiedOnly")}
              </Link>
              <Link
                className="chip"
                data-active={location ? "true" : undefined}
                href={browseHref({ ...baseFilters, location: location ? undefined : "Cairo" })}
              >
                {tBrowse("nearCairo")}
              </Link>

            </div>

            {visibleListings.length > 0 ? (
              <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {visibleListings.map((listing) => (
                  <ListingCard
                    badge={listing.badge}
                    category={listing.category}
                    glyph={listing.glyph}
                    href={`/listing/${listing.id}`}
                    image={listing.images?.[0]}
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
                      {tBrowse("clearFilters")}
                    </Link>
                  }
                  body={tBrowse("emptyBrowseBody")}
                  title={tBrowse("noFindsHere")}
                />
              </div>
            )}

            {totalPages > 1 ? (
              <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
                <p className="text-sm text-ink-soft">
                  {tBrowse("pageOf", { page, total: totalPages })}
                </p>
                <div className="flex gap-2">
                  {page > 1 ? (
                    <Link
                      className="btn-secondary !px-4 !py-2 text-sm"
                      href={`${browseHref({ ...state, page: page - 1 })}#browse-top`}
                    >
                      {tBrowse("previous")}
                    </Link>
                  ) : null}
                  {page < totalPages ? (
                    <Link
                      className="btn-secondary !px-4 !py-2 text-sm"
                      href={`${browseHref({ ...state, page: page + 1 })}#browse-top`}
                    >
                      {tBrowse("next")}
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
