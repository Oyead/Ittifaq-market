import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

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

function formatStallAge(joinedAt?: string): string {
  if (!joinedAt) return "New";
  const joined = new Date(joinedAt);
  if (Number.isNaN(joined.getTime())) return "New";
  const now = new Date();
  const months =
    (now.getFullYear() - joined.getFullYear()) * 12 +
    (now.getMonth() - joined.getMonth());
  if (months < 1) return "New";
  if (months < 12) return `${months} mo`;
  return `${Math.floor(months / 12)} yr`;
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
  const seller = await getSellerProfile(id);

  if (!seller) notFound();

  const sellerListings = await getSellerListings(seller.id);
  const sellerUserId = seller.userId ?? sellerListings[0]?.sellerUserId ?? null;
  const [sellerReviews, sellerSummary] = await Promise.all([
    sellerUserId ? getSellerReviews(sellerUserId) : Promise.resolve([]),
    sellerUserId ? getReviewSummary(sellerUserId) : Promise.resolve(null),
  ]);
  const ratingCount = sellerSummary?.count ?? seller.reviewCount;
  const ratingValue =
    sellerSummary && sellerSummary.count > 0 ? sellerSummary.average : seller.rating;
  const stallAge = formatStallAge(seller.joinedAt);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href={`/messages?seller=${seller.id}`}>
              Message seller
            </Link>
            <Link className="btn-secondary" href="/browse">
              Keep browsing
            </Link>
          </>
        }
        description={seller.bio}
        eyebrow="Verified stall"
        title={seller.shop}
      >
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Browse", href: "/browse" },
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
                  {seller.verified ? <Badge tone="teal">Phone verified</Badge> : null}
                </div>
                <p className="mt-1 text-sm text-ink-soft">{seller.location} · Joined {seller.joined}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {ratingCount > 0 ? (
                    <StarRating count={ratingCount} rating={ratingValue} />
                  ) : (
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft">
                      New seller
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <Stat label="finds sold" value={`${seller.sales}`} />
              <Stat label="review score" value={ratingCount > 0 ? ratingValue : "—"} />
              <Stat label="stall age" value={stallAge} />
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
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">The stall promise</p>
            <h2 className="mt-2 font-display text-3xl leading-tight text-cream">
              Honest finds, packed with care.
            </h2>
            <p className="mt-3 text-sm leading-7 text-cream/75">
              Every listing from {seller.name.split(" ")[0]} is checked before it goes live. If something arrives unlike the
              description, open the order within 48 hours and we will help.
            </p>
            <div className="mt-5">
              <TrustStrip items={["Phone verified", "Secure payments", "Buyer protection"]} tone="dark" />
            </div>
          </div>
        </div>

        <section className="mt-14">
          <SectionHeading
            action={<Link className="btn-secondary" href="/browse">Browse more stalls</Link>}
            description={`${sellerListings.length} finds currently on the shelf.`}
            eyebrow="On the shelf"
            title="From this stall"
          />
          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {sellerListings.map((listing) => (
              <ListingCard
                badge={listing.badge}
                category={listing.category}
                glyph={listing.glyph}
                href={`/listing/${listing.id}`}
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
            description="Buyers can only review a seller after a completed order."
            eyebrow="Reputation"
            title="Words from the market"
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
                      {formatReviewDate(review.created_at)}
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
                body="This stall has not received any reviews yet. Buyers can review a seller after a completed order."
                className="md:col-span-2"
                title="No reviews yet."
              />
            )}
          </div>
        </section>
      </div>
    </MarketShell>
  );
}

export const instant = false;
