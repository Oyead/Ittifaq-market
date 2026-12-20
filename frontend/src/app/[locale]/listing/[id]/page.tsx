import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import {Link} from "@/i18n/navigation";
import {notFound} from "next/navigation";

import { ListingCard } from "@/components/listing-card";
import { ListingGallery } from "@/components/listing-gallery";
import { ListingSaveButton } from "@/components/listing-save-button";
import { ListingStats } from "@/components/listing-stats";
import { MessageSellerButton } from "@/components/message-seller-button";
import { ArrowRight } from "@/components/icons";
import { PageIntro, MarketShell } from "@/components/market-shell";
import {
  Breadcrumbs,
  Medallion,
  PriceTag,
  SectionHeading,
  StarRating,
  TrustStrip,
} from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getAllListings, getListing, getSellerProfile } from "@/lib/marketplace";
import { formatReviewDate } from "@/lib/reviews";
import { getListingReviews } from "@/lib/reviews-server";

type ListingPageProps = {
  params: Promise<{ id: string }>;
};

export const instant = false;

export async function generateMetadata({ params }: ListingPageProps): Promise<Metadata> {
  const { id } = await params;
  const title = id
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return { title: `${title} — Ittifaq` };
}

export default function ListingPage({ params }: ListingPageProps) {
  return (
    <Suspense fallback={<ListingFallback />}>
      <MarketShell>
        <ListingContent params={params} />
      </MarketShell>
    </Suspense>
  );
}

async function ListingContent({ params }: ListingPageProps) {
  const { id } = await params;
  const locale = await getLocale();
  const t = await getTranslations("Common");
  const tListing = await getTranslations("Ui.Listing");
  const [allListings, listing] = await Promise.all([
    getAllListings(locale),
    getListing(id, locale),
  ]);

  if (!listing) notFound();

  const seller = await getSellerProfile(listing.sellerId);
  const sellerListings = allListings.filter(
    (item) => item.sellerId === listing.sellerId && item.id !== listing.id,
  );
  const listingReviews = (await getListingReviews(listing.listingId, 2)).slice(0, 2);
  const postedDate = formatDate(listing.createdAt, locale) || t("recently");
  const related =
    sellerListings.length > 0
      ? sellerListings
      : allListings.filter(
          (item) => item.categorySlug === listing.categorySlug && item.id !== listing.id,
        );

  return (
    <>
      <PageIntro compact description={listing.note} eyebrow={listing.category} title={listing.title}>
        <Breadcrumbs
          items={[
            { label: t("home"), href: "/" },
            { label: t("browse"), href: "/browse" },
            { label: listing.category, href: `/browse?category=${listing.categorySlug}` },
            { label: listing.title },
          ]}
        />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <section className="min-w-0">
            <ListingGallery
              category={listing.category}
              glyph={listing.glyph}
              images={listing.images}
              listingId={listing.id}
              title={listing.title}
              tone={listing.tone}
            />

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-cream/75 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{tListing("theDetails")}</p>
                <dl className="mt-4 space-y-3">
                  {listing.specs.map((spec) => (
                    <div className="flex items-baseline justify-between gap-4 text-sm" key={spec.label}>
                      <dt className="min-w-0 text-ink-soft">{spec.label}</dt>
                      <dd className="text-end font-semibold text-ink">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="rounded-2xl border border-border bg-cream/75 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{tListing("whatIsIncluded")}</p>
                <ul className="mt-4 space-y-3 text-sm text-ink-soft">
                  {listing.includes.map((item) => (
                    <li className="flex items-start gap-2" key={item}>
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-xl bg-gold" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-8">
              <h2 className="font-display text-3xl text-ink">{tListing("storyBehindIt")}</h2>
              <p className="mt-3 max-w-prose text-base leading-8 text-ink-soft">{listing.description}</p>
              <dl className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  [tListing("posted"), listing.posted],
                  [tListing("delivery"), listing.delivery],
                  [tListing("negotiable"), listing.negotiable ? tListing("openToOffers") : tListing("fixedPrice")],
                ].map(([label, value]) => (
                  <div className="rounded-2xl border border-border bg-sand/35 p-5" key={label}>
                    <dt className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-soft">{label}</dt>
                    <dd className="mt-1 text-sm font-semibold leading-6 text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-8">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="font-display text-3xl text-ink">{tListing("fromRecentBuyers")}</h2>
                {listingReviews.length > 0 ? (
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">
                    {tListing("reviewsForThisFind")}
                  </p>
                ) : null}
              </div>
              {listingReviews.length > 0 ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {listingReviews.map((review) => (
                    <blockquote
                      className="rounded-2xl border border-border bg-cream/75 p-5"
                      key={review.review_id}
                    >
                      <StarRating rating={`${review.rating}.0`} />
                      <p className="mt-3 text-sm leading-7 text-ink-soft">“{review.body}”</p>
                      <footer className="mt-4 text-xs font-semibold text-ink">
                        {review.buyer_name} · {formatReviewDate(review.created_at, locale)}
                      </footer>
                    </blockquote>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-border bg-cream/65 p-5 text-sm leading-7 text-ink-soft">
                  {tListing("noReviewsYet")}
                </div>
              )}
            </div>
          </section>

          <aside className="min-w-0 space-y-4">
            <div className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft backdrop-blur-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{listing.condition}</p>
              <div className="mt-2 flex items-start justify-between gap-3">
                <h2 className="min-w-0 break-words font-display text-3xl leading-tight text-ink">{listing.title}</h2>
                <PriceTag className="shrink-0 !text-base">{listing.price}</PriceTag>
              </div>
              <p className="mt-3 text-sm leading-6 text-ink-soft">{listing.note}</p>
              <div className="mt-5 space-y-3">
                <ListingSaveButton listingId={listing.listingId} />
                <Link className="btn-primary w-full" href={`/checkout?listing=${listing.id}`}>
                  {tListing("buyNow")}
                </Link>
                <Link className="btn-secondary w-full" href={`/cart?add=${listing.id}`}>
                  {tListing("addToCart")}
                </Link>
                <MessageSellerButton listingId={listing.listingId} />
              </div>
              <div className="mt-5 border-t border-border pt-4">
                <TrustStrip items={[tListing("securePayment"), tListing("buyerProtection"), tListing("pickupAvailable")]} />
              </div>
              <ListingStats
                initialSaved={listing.saved}
                initialViews={listing.views}
                listingId={listing.listingId}
                posted={postedDate}
              />
            </div>

            {seller ? (
              <div className="rounded-2xl border border-border bg-brand p-6 text-parchment shadow-soft">
                <div className="flex items-center gap-4">
                  <Medallion className="h-16 w-14" glyph={seller.glyph} tone={seller.tone} />
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">{tListing("soldBy")}</p>
                    <h3 className="truncate font-display text-2xl text-cream">{seller.shop}</h3>
                    {seller.reviewCount > 0 ? (
                      <StarRating count={seller.reviewCount} rating={seller.rating} tone="light" />
                    ) : (
                      <span className="text-xs font-semibold uppercase tracking-[0.12em] text-cream/70">
                        {tListing("newSeller")}
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-cream/75">{seller.bio}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {seller.badges.slice(0, 3).map((badge) => (
                    <span className="whitespace-nowrap rounded-xl border border-gold/25 bg-white/5 px-3 py-1 text-xs font-semibold text-cream/80" key={badge}>
                      {badge}
                    </span>
                  ))}
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
                  <div>
                    <p className="font-display text-xl text-gold">{seller.sales}</p>
                    <p className="text-[0.68rem] uppercase tracking-[0.1em] text-cream/60">{tListing("sales")}</p>
                  </div>
                  <div>
                    <p className="font-display text-xl text-gold">
                      {seller.reviewCount > 0 ? seller.rating : "—"}
                    </p>
                    <p className="text-[0.68rem] uppercase tracking-[0.1em] text-cream/60">{tListing("rating")}</p>
                  </div>
                  <div>
                    <p className="font-display text-xl text-gold">{seller.activeListings ?? 0}</p>
                    <p className="text-[0.68rem] uppercase tracking-[0.1em] text-cream/60">{tListing("listings")}</p>
                  </div>
                </div>
                <Link className="btn-secondary mt-5 w-full !border-gold/40 !bg-white/5 !text-cream hover:!bg-white/10" href={`/seller/${seller.id}`}>
                  {tListing("visitTheStall")}
                </Link>
              </div>
            ) : null}

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-6 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">{tListing("keepDeal")}</p>
              <p className="mt-1">
                {tListing("keepDealBody")}
              </p>
              <Link className="mt-3 inline-flex items-center gap-1.5 font-bold text-brand" href="/trust-safety">
                {tListing("howProtectionWorks")} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>

        {related.length > 0 ? (
          <section className="mt-16">
            <SectionHeading
              action={<Link className="btn-secondary" href={seller ? `/seller/${seller.id}` : "/browse"}>{tListing("seeAllFinds")}</Link>}
              eyebrow={tListing("moreFromCorner")}
              title={seller ? tListing("fromShop", { shop: seller.shop }) : tListing("youMayAlsoLike")}
            />
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.slice(0, 3).map((item) => (
                <ListingCard
                  badge={item.badge}
                  category={item.category}
                  glyph={item.glyph}
                  href={`/listing/${item.id}`}
                  image={item.images?.[0]}
                  key={item.id}
                  location={item.location}
                  note={item.note}
                  patternId={`related-${item.id}`}
                  price={item.price}
                  title={item.title}
                  tone={item.tone}
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}

function ListingFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10">
      <div className="h-4 w-32 animate-pulse rounded-xl bg-brand/15" />
      <div className="mt-4 h-12 w-3/4 animate-pulse rounded-2xl bg-brand/10" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="arch-card aspect-[4/3] animate-pulse bg-brand/10" />
        <div className="space-y-4">
          <div className="h-40 animate-pulse rounded-2xl bg-brand/10" />
          <div className="h-28 animate-pulse rounded-2xl bg-brand/10" />
        </div>
      </div>
    </div>
  );
}
