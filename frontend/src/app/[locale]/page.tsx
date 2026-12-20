import {Link} from "@/i18n/navigation";
import { Suspense } from "react";
import {getTranslations, setRequestLocale} from "next-intl/server";

import { BottomTabBar } from "@/components/bottom-tab-bar";
import { FilterSidebar } from "@/components/filter-sidebar";
import { HomeCta } from "@/components/home-cta";
import {
  ArrowRight,
  BadgeCheck,
  MessageCircle,
  ShieldCheck,
} from "@/components/icons";
import { ListingCard } from "@/components/listing-card";
import { MarketSelect } from "@/components/market-select";
import { MarketGlyph } from "@/components/ornaments";
import { PlatformTag } from "@/components/platform-tag";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SectionHeading } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import {
  getCategories,
  getListings,
  type Listing,
} from "@/lib/marketplace";
import { resolveImageUrl } from "@/lib/images";

const heroTones = {
  clay: "from-brand via-[#3a4048] to-brand-deep",
  teal: "from-teal via-[#3b8499] to-teal-deep",
  gold: "from-copper via-gold to-copper-deep",
  ruby: "from-[#c1544a] via-ruby to-[#7d1a12]",
};

const placeholderColors = {
  clay: "3a4048",
  teal: "2f6f82",
  gold: "a4581f",
  ruby: "7d1a12",
} as const;

function collectionImage(listing: Listing) {
  const src = listing.images?.[0];
  if (src) return resolveImageUrl(src);
  return `https://placehold.co/800x600/${placeholderColors[listing.tone]}/f4f7fa.png`;
}

const trustItems = [
  { icon: ShieldCheck, titleKey: "trustBuyerTitle", bodyKey: "trustBuyerBody" },
  { icon: BadgeCheck, titleKey: "trustVerifiedTitle", bodyKey: "trustVerifiedBody" },
  { icon: MessageCircle, titleKey: "trustChatTitle", bodyKey: "trustChatBody" },
] as const;

function CollectionCard({
  title,
  eyebrow,
  description,
  href,
  listings,
  exploreLabel,
}: {
  title: string;
  eyebrow: string;
  description: string;
  href: string;
  listings: Listing[];
  exploreLabel: string;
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
                className={`relative aspect-square overflow-hidden rounded-xl bg-linear-to-br rtl:bg-linear-to-bl ${heroTones[listing.tone]}`}
                key={listing.id}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt={listing.title}
                  className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                  loading="lazy"
                  src={collectionImage(listing)}
                />
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/55 to-transparent px-2 pb-2 pt-8">
                  <p className="line-clamp-2 text-[0.62rem] font-semibold leading-4 text-white">
                    {listing.title}
                  </p>
                </div>
              </div>
            ))
          : Array.from({ length: 3 }).map((_, index) => (
              <div
                className={`relative aspect-square overflow-hidden rounded-xl bg-linear-to-br rtl:bg-linear-to-bl ${
                  index === 0
                    ? "from-copper to-copper-deep"
                    : index === 1
                      ? "from-teal to-teal-deep"
                      : "from-brand to-brand-deep"
                }`}
                key={index}
              >
                <span className="absolute inset-0 grid place-items-center text-white/85">
                  <MarketGlyph className="h-8 w-8" name={index === 1 ? "fashion" : "home"} />
                </span>
              </div>
            ))}
      </div>
      <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-teal-deep">
        {exploreLabel}
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
      </span>
    </Link>
  );
}

export default async function Home({params}: {params: Promise<{locale: string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Home");
  const tUi = await getTranslations("Ui.Home");
  const [allListings, marketCategories] = await Promise.all([
    getListings(locale).catch(() => []),
    getCategories(locale).catch(() => []),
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
              {t("heroTitle")}
              <span className="block text-teal-deep">{t("heroTitleAccent")}</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-ink-soft sm:text-lg">
              {t("heroBody")}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link className="btn-primary" href="/browse">
                {t("browseItems")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link className="btn-secondary" href="/trust-safety">
                {t("howProtectionWorks")}
              </Link>
            </div>
            <dl className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t border-line pt-5">
              {[
                [roundedListings, t("curatedFinds")],
                ["24/7", t("support")],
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
              <PlatformTag className="absolute -top-3 start-5" source="Mercari" />
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-copper-deep">
                    {t("quickSell")}
                  </p>
                  <h2 className="mt-1 font-display text-3xl font-semibold leading-tight text-charcoal">
                    {t("sellIn60")}
                  </h2>
                </div>

              </div>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                {t("sellBody")}
              </p>
              <form action="/sell" className="mt-5 space-y-3" method="get">
                <label className="block">
                  <span className="field-label">{t("whatSelling")}</span>
                  <input
                    className="input-market"
                    name="title"
                    placeholder={t("whatSellingPlaceholder")}
                    type="text"
                  />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="block">
                    <span className="field-label">{t("category")}</span>
                    <MarketSelect
                      defaultValue=""
                      name="category"
                      options={[
                        { label: tUi("chooseOne"), value: "" },
                        ...marketCategories.map((category) => ({
                          label: category.name,
                          value: category.slug,
                        })),
                      ]}
                      placeholder={tUi("chooseOne")}
                    />
                  </div>
                  <label className="block">
                    <span className="field-label">{tUi("priceEgp")}</span>
                    <input
                      className="input-market"
                      inputMode="numeric"
                      name="price"
                      placeholder={tUi("pricePlaceholder")}
                      type="text"
                    />
                  </label>
                </div>
                <button className="btn-primary w-full" type="submit">
                  {t("quickSell")}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <section className="page-measure py-14 lg:py-20" id="featured">
        <SectionHeading
          action={<BrowseButton label={tUi("seeAllFinds")} />}
          description={tUi("freshFindsBody")}
          eyebrow={tUi("freshFindsEyebrow")}
          title={tUi("freshFindsTitle")}
        />
        <div className="mt-3">
          <PlatformTag source="Vinted" />
        </div>

        <div className="mt-7 grid gap-8 lg:grid-cols-[280px_1fr]">
          <FilterSidebar
            className="hidden lg:block"
            showCategories={false}
            showSearch={false}
          />

          <div>
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-cream p-2.5 shadow-soft">
              <span className="hidden ps-2 pe-1 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-ink-soft sm:inline">
                {tUi("filterLabel")}
              </span>
              <Link className="chip" data-active="true" href="/browse">
                {tUi("allFinds")}
              </Link>
              <Link className="chip" href="/browse?condition=Like+new">
                {tUi("likeNew")}
              </Link>
              <Link className="chip" href="/browse?handmade=1">
                {tUi("handmade")}
              </Link>
              <Link className="chip" href="/browse?max=1500">
                {t("underPrice", { price: formatPrice(1500, locale) })}
              </Link>
              <Link className="chip" href="/browse?verified=1">
                {tUi("verifiedOnly")}
              </Link>
              <Link className="chip ms-auto lg:hidden" href="/browse">
                {tUi("allFilters")}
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
                    image={listing.images?.[0]}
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
                <p className="font-display text-2xl text-charcoal">{tUi("shelvesRestocked")}</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-soft">
                  {tUi("shelvesRestockedBody")}
                </p>
                <Link className="btn-primary mt-5" href="/browse">
                  {t("browseItems")}
                </Link>
              </div>
            )}

            <div className="mt-6 flex justify-center">
              <Link className="btn-secondary" href="/browse">
                {tUi("seeAllFinds")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="page-measure py-12 lg:py-16" id="categories">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-copper-deep">
                {tUi("shopByCategoryEyebrow")}
              </p>
              <PlatformTag source="Mercari" />
            </div>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-charcoal sm:text-4xl">
              {tUi("differentCategoriesTitle")}
            </h2>
          </div>
          <Link className="btn-ghost self-start !px-0 text-sm sm:self-auto" href="/browse">
            {tUi("seeAllCategories")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {marketCategories.map((category) => (
            <Link
              className="group flex flex-col items-center gap-2 rounded-2xl px-2 py-4 text-center transition hover:bg-cream"
              href={`/browse?category=${category.slug}`}
              key={category.slug}
            >
              <span className="grid h-16 w-16 place-items-center rounded-xl border border-line bg-cream text-teal-deep shadow-soft transition group-hover:-translate-y-0.5 group-hover:border-teal/40 group-hover:bg-teal-soft sm:h-20 sm:w-20">
                <MarketGlyph className="h-7 w-7 sm:h-8 sm:w-8" name={category.glyph} />
              </span>
              <span className="text-[0.78rem] font-semibold leading-tight text-charcoal">
                {category.name}
              </span>
              <span className="text-[0.66rem] font-medium uppercase tracking-[0.08em] text-ink-soft">
                {tUi("findsCount", { count: category.count })}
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
                {tUi("browseAllCollections")}
              </Link>
            }
            eyebrow={tUi("specialItemsEyebrow")}
            title={tUi("specialItemsTitle")}
          />
          <div className="mt-3">
            <PlatformTag source="Etsy" />
          </div>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <CollectionCard
              description={tUi("homeEditDesc")}
              eyebrow={tUi("homeEditEyebrow")}
              href="/browse?category=home-living"
              listings={homeEdit}
              title={tUi("homeEditTitle")}
              exploreLabel={t("exploreCollection")}
            />
            <CollectionCard
              description={tUi("budgetDesc", { price: formatPrice(1500, locale) })}
              eyebrow={tUi("budgetEyebrow", { price: formatPrice(1500, locale) })}
              href="/browse?max=1500"
              listings={budgetEdit}
              title={tUi("budgetTitle")}
              exploreLabel={t("exploreCollection")}
            />
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white py-14 lg:py-16" id="trust">
        <div className="page-measure">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-copper-deep">
                  {tUi("whyIttifaq")}
                </p>
                <PlatformTag source="Vinted" />
              </div>
              <h2 className="mt-2 max-w-xl font-display text-4xl font-semibold leading-tight text-charcoal">
                {tUi("marketBuiltOnTrust")}
              </h2>
            </div>
            <Link className="btn-secondary self-start sm:self-auto" href="/trust-safety">
              {tUi("readTrustGuide")}
            </Link>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {trustItems.map(({ icon: Icon, titleKey, bodyKey }) => (
              <div className="rounded-2xl border border-line bg-cream p-6 shadow-soft" key={titleKey}>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-teal-soft text-teal-deep">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-charcoal">{tUi(titleKey)}</h3>
                <p className="mt-2 text-sm leading-7 text-ink-soft">{tUi(bodyKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <HomeCta />

      <SiteFooter />
      <Suspense fallback={null}>
        <BottomTabBar />
      </Suspense>
    </main>
  );
}

function BrowseButton({ label }: { label: string }) {
  return (
    <Link className="btn-secondary" href="/browse">
      {label}
    </Link>
  );
}

export const instant = false;
