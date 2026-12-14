import Link from "next/link";

import type { Category } from "@/lib/marketplace";
import { FilterCheckbox } from "./filter-checkbox";
import { IntegerInput } from "./integer-input";
import { SlidersHorizontal } from "./icons";
import { MarketGlyph } from "./ornaments";
import { PlatformTag } from "./platform-tag";

type FilterSidebarProps = {
  categories?: Category[];
  title?: string;
  showSearch?: boolean;
  showCategories?: boolean;
  category?: string;
  q?: string;
  sort?: string;
  conditions?: string[];
  categoryFilters?: {
    name: string;
    label: string;
    options: { value: string; checked: boolean }[];
  }[];
  categoryFilterValues?: Record<string, string[]>;
  min?: string;
  max?: string;
  verified?: boolean;
  handmade?: boolean;
  location?: string;
  className?: string;
};

const conditionOptions = ["Like new", "Excellent", "Good", "For parts"];

function categoryHref({
  category,
  q,
  sort,
  conditions = [],
  categoryFilterValues = {},
  min,
  max,
  verified,
  handmade,
  location,
}: FilterSidebarProps & { category?: string }) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  if (sort) params.set("sort", sort);
  conditions.forEach((condition) => params.append("condition", condition));
  Object.entries(categoryFilterValues).forEach(([name, values]) => {
    if (!category || !name.startsWith(`${category}.`)) return;
    values.forEach((value) => params.append(name, value));
  });
  if (min) params.set("min", min);
  if (max) params.set("max", max);
  if (verified) params.set("verified", "1");
  if (handmade) params.set("handmade", "1");
  if (location) params.set("location", location);
  const query = params.toString();
  return query ? `/browse?${query}` : "/browse";
}

export function FilterSidebar({
  categories = [],
  title = "Filters",
  showSearch = false,
  showCategories = true,
  category,
  q,
  sort,
  conditions = [],
  categoryFilters = [],
  categoryFilterValues = {},
  min,
  max,
  verified = false,
  handmade = false,
  location,
  className = "",
}: FilterSidebarProps) {
  return (
    <aside className={`space-y-4 ${className}`}>
      <div className="rounded-2xl border border-line bg-cream p-5 shadow-soft">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-charcoal">
            <SlidersHorizontal className="h-4 w-4 text-ink-soft" />
            {title}
          </h2>
          <PlatformTag source="Vinted" />
        </div>

        <form action="/browse" className="mt-4 space-y-6" method="get">
          {category ? <input name="category" type="hidden" value={category} /> : null}
          {sort ? <input name="sort" type="hidden" value={sort} /> : null}
          {handmade ? <input name="handmade" type="hidden" value="1" /> : null}
          {location ? <input name="location" type="hidden" value={location} /> : null}

          {showSearch ? (
            <div>
              <label className="field-label" htmlFor="filter-search">
                Search
              </label>
              <input
                className="input-market"
                defaultValue={q ?? ""}
                id="filter-search"
                name="q"
                placeholder="Ceramic bowl, linen shirt..."
                type="search"
              />
            </div>
          ) : null}

          <div>
            <p className="field-label">Condition</p>
            <div className="mt-1">
              {conditionOptions.map((condition) => (
                <FilterCheckbox
                  defaultChecked={conditions.includes(condition)}
                  key={condition}
                  name="condition"
                  value={condition}
                >
                  {condition}
                </FilterCheckbox>
              ))}
            </div>
          </div>

          {categoryFilters.length > 0 ? (
            <div className="space-y-4 rounded-xl border border-line/70 bg-white/60 p-3">
              {categoryFilters.map((group) => (
                <div key={group.name}>
                  <p className="field-label">{group.label}</p>
                  <div className="mt-1">
                    {group.options.map((option) => (
                      <FilterCheckbox
                        defaultChecked={option.checked}
                        key={option.value}
                        name={group.name}
                        value={option.value}
                      >
                        {option.value}
                      </FilterCheckbox>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          <div>
            <p className="field-label">Price (EGP)</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mb-1 block text-[0.66rem] font-bold uppercase tracking-[0.14em] text-ink-soft">
                  Min
                </span>
                <IntegerInput
                  aria-label="Minimum price"
                  className="input-market !h-11 !min-h-11 !px-3 !py-0 text-left text-sm"
                  defaultValue={min ?? ""}
                  name="min"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[0.66rem] font-bold uppercase tracking-[0.14em] text-ink-soft">
                  Max
                </span>
                <IntegerInput
                  aria-label="Maximum price"
                  className="input-market !h-11 !min-h-11 !px-3 !py-0 text-left text-sm"
                  defaultValue={max ?? ""}
                  name="max"
                />
              </label>
            </div>
          </div>

          <div>
            <p className="field-label">Seller</p>
            <FilterCheckbox
              defaultChecked={verified}
              name="verified"
              value="1"
            >
              Verified only
            </FilterCheckbox>
          </div>

          <button className="btn-primary w-full !rounded-xl !py-3 text-sm" type="submit">
            Apply filters
          </button>
        </form>

        {showCategories ? (
          <div className="mt-6 border-t border-line pt-5">
            <p className="field-label">Categories</p>
            <div className="mt-1 space-y-0.5">
              <Link
                className={`block rounded-lg px-3 py-2 text-sm transition hover:bg-mist hover:text-charcoal ${
                  !category ? "bg-mist font-bold text-charcoal" : "font-medium text-ink-soft"
                }`}
                href={categoryHref({
                  q,
                  sort,
                  conditions,
                  categoryFilterValues,
                  min,
                  max,
                  verified,
                  handmade,
                  location,
                })}
              >
                All categories
              </Link>
              {categories.map((item) => (
                <Link
                  className={`grid grid-cols-[1fr_auto] items-center gap-2 rounded-lg px-3 py-2 text-sm transition hover:bg-mist hover:text-charcoal ${
                    item.slug === category
                      ? "bg-mist font-bold text-charcoal"
                      : "font-medium text-ink-soft"
                  }`}
                  href={categoryHref({
                    category: item.slug,
                    q,
                    sort,
                    conditions,
                    categoryFilterValues,
                    min,
                    max,
                    verified,
                    handmade,
                    location,
                  })}
                  key={item.slug}
                >
                  <span className="inline-flex min-w-0 items-center gap-2">
                    <MarketGlyph className="h-4 w-4 shrink-0" name={item.glyph} />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="text-xs tabular-nums text-ink-soft/70">{item.count}</span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="rounded-2xl border border-line bg-white p-5 shadow-soft">
        <p className="text-[0.66rem] font-bold uppercase tracking-[0.2em] text-copper-deep">
          Buyer protection
        </p>
        <p className="mt-2 font-display text-xl leading-tight text-charcoal">
          Every order is covered, from payment to pickup.
        </p>
        <Link className="mt-3 inline-flex text-sm font-bold text-teal-deep" href="/trust-safety">
          Read the trust guide →
        </Link>
      </div>
    </aside>
  );
}
