import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import {Link} from "@/i18n/navigation";
import {notFound} from "next/navigation";

import { ListingCard } from "@/components/listing-card";
import { PageIntro, MarketShell } from "@/components/market-shell";
import {
  Badge,
  Breadcrumbs,
  EmptyState,
  Medallion,
  SectionHeading,
  StarRating,
  Stat,
  TrustStrip,
} from "@/components/ui";
import { getSellerListings, getSellerProfile } from "@/lib/marketplace";
import { formatReviewDate } from "@/lib/reviews";
import { getReviewSummary, getSellerReviews } from "@/lib/reviews-server";

type SellerPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: SellerPageProps): Promise<Metadata> {
  const { id } = await params;
  const name = id
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return { title: `${name} — Ittifaq` };
}

function formatStallAge(joinedAt: string | undefined, t: Awaited<ReturnType<typeof getTranslations>>): string {
  if (!joinedAt) return t("new");
  const joined = new Date(joinedAt);
  if (Number.isNaN(joined.getTime())) return t("new");
  const now = new Date();
  const months =
    (now.getFullYear() - joined.getFullYear()) * 12 +
    (now.getMonth() - joined.getMonth());
  if (months < 1) return t("new");
  if (months < 12) return t("ageMonths", { count: months });
  return t("ageYears", { count: Math.floor(months / 12) });
}

export default function SellerPage({ params }: SellerPageProps) {
  return (
    <Suspense fallback={<SellerFallback />}>
      <SellerContent params={params} />
    </Suspense>
  );
}

function SellerFallback() {
  return (
    <div className="page-measure py-16">
      <div className="h-4 w-32 animate-pulse rounded-xl bg-brand/15" />
      <div className="mt-4 h-12 w-2/3 animate-pulse rounded-2xl bg-brand/10" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="h-56 animate-pulse rounded-2xl bg-brand/10" />
        <div className="h-56 animate-pulse rounded-2xl bg-brand/10" />
      </div>
    </div>
  );
}

async function SellerContent({ params }: SellerPageProps) {
  const { id } = await params;
  const locale = await getLocale();
  const t = await getTranslations("Ui.Seller");
  const tCommon = await getTranslations("Common");
  const seller = await getSellerProfile(id);

  if (!seller) notFound();

  const sellerListings = await getSellerListings(seller.id, locale);
  const sellerUserId = seller.userId ?? sellerListings[0]?.sellerUserId ?? null;
  const [sellerReviews, sellerSummary] = await Promise.all([
    sellerUserId ? getSellerReviews(sellerUserId) : Promise.resolve([]),
    sellerUserId ? getReviewSummary(sellerUserId) : Promise.resolve(null),
  ]);
  const ratingCount = sellerSummary?.count ?? seller.reviewCount;
  const ratingValue =
    sellerSummary && sellerSummary.count > 0 ? sellerSummary.average : seller.rating;
  const stallAge = formatStallAge(seller.joinedAt, t);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href={`/messages?seller=${seller.id}`}>
              {t("messageSeller")}
            </Link>
            <Link className="btn-secondary" href="/browse">
              {t("keepBrowsing")}
            </Link>
          </>
        }
        description={seller.bio}
        eyebrow={t("verifiedStall")}
        title={seller.shop}
      >
        <Breadcrumbs
          items={[
            { label: tCommon("home"), href: "/" },
            { label: tCommon("browse"), href: "/browse" },
            { label: seller.shop },
          ]}
        />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="arch-card-sm border border-border bg-cream/85 p-6 shadow-soft sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Medallion
                className="h-24 w-20 sm:h-28 sm:w-24"
                glyph={seller.glyph}
                patternId={`seller-${seller.id}-medallion`}
                tone={seller.tone}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-3xl text-ink">{seller.name}</h2>
                  {seller.verified ? <Badge tone="teal">{t("phoneVerified")}</Badge> : null}
                </div>
                <p className="mt-1 text-sm text-ink-soft">{seller.location} · {t("joined", { date: seller.joined })}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {ratingCount > 0 ? (
                    <StarRating count={ratingCount} rating={ratingValue} />
                  ) : (
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                      {t("newSeller")}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <Stat label={t("findsSold")} value={`${seller.sales}`} />
              <Stat label={t("reviewScore")} value={ratingCount > 0 ? ratingValue : "—"} />
              <Stat label={t("stallAge")} value={stallAge} />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {seller.badges.map((badge) => (
                <Badge key={badge} tone={seller.tone}>
                  {badge}
                </Badge>
              ))}
            </div>
          </div>

          <div className="arch-card-sm relative overflow-hidden border border-gold/35 bg-brand p-6 text-parchment shadow-card sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">{t("stallPromise")}</p>
            <h2 className="mt-2 font-display text-3xl leading-tight text-cream">
              {t("honestFinds")}
            </h2>
            <p className="mt-3 text-sm leading-7 text-cream/75">
              {t("promiseBody", { name: seller.name.split(" ")[0] })}
            </p>
            <div className="mt-5">
              <TrustStrip items={[t("phoneVerifiedTrust"), t("securePayments"), t("buyerProtection")]} tone="dark" />
            </div>
          </div>
        </div>

        <section className="mt-14">
          <SectionHeading
            action={<Link className="btn-secondary" href="/browse">{t("browseMoreStalls")}</Link>}
            description={t("currentlyOnShelf", { count: sellerListings.length })}
            eyebrow={t("onTheShelf")}
            title={t("fromThisStall")}
          />
          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {sellerListings.map((listing) => (
              <ListingCard
                badge={listing.badge}
                category={listing.category}
                glyph={listing.glyph}
                href={`/listing/${listing.id}`}
                image={listing.images?.[0]}
                key={listing.id}
                location={listing.location}
                note={listing.note}
                patternId={`seller-card-${listing.id}`}
                price={listing.price}
                title={listing.title}
                tone={listing.tone}
              />
            ))}
          </div>
        </section>

        <section className="mt-14">
          <SectionHeading
            description={t("reviewsBody")}
            eyebrow={t("reputation")}
            title={t("wordsFromMarket")}
          />
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {sellerReviews.length > 0 ? (
              sellerReviews.map((review) => (
                <blockquote
                  className="rounded-2xl border border-border bg-cream/80 p-6"
                  key={review.review_id}
                >
                  <div className="flex items-center justify-between gap-3">
                    <StarRating rating={`${review.rating}.0`} />
                    <span className="text-xs text-ink-soft">
                      {formatReviewDate(review.created_at, locale)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-ink-soft">“{review.body}”</p>
                  <footer className="mt-4 border-t border-border pt-3 text-xs font-semibold text-ink">
                    {review.buyer_name} · {review.listing_title}
                  </footer>
                </blockquote>
              ))
            ) : (
              <EmptyState
                body={t("noReviewsBody")}
                className="md:col-span-2"
                title={t("noReviewsYet")}
              />
            )}
          </div>
        </section>
      </div>
    </MarketShell>
  );
}

export const instant = false;
