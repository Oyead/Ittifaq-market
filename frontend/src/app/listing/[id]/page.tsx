import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ListingCard } from "@/components/listing-card";
import { ListingGallery } from "@/components/listing-gallery";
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
import { getAllListings, getListing, getSeller } from "@/lib/marketplace";
import { formatReviewDate, getSellerReviews } from "@/lib/reviews";

type ListingPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: ListingPageProps): Promise<Metadata> {
  const { id } = await params;
  const listing = await getListing(id);

  if (!listing) return { title: "Listing not found" };
  return {
    title: listing.title,
    description: listing.note,
  };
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
  const allListings = await getAllListings();
  const listing = allListings.find((item) => item.id === id);

  if (!listing) notFound();

  const seller = getSeller(listing.sellerId);
  const sellerListings = allListings.filter(
    (item) => item.sellerId === listing.sellerId && item.id !== listing.id,
  );
  const listingReviews = listing.sellerUserId
    ? (await getSellerReviews(listing.sellerUserId, 2)).slice(0, 2)
    : [];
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
            { label: "Home", href: "/" },
            { label: "Browse", href: "/browse" },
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
              listingId={listing.id}
              title={listing.title}
              tone={listing.tone}
            />

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-terracotta/15 bg-cream/75 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">The details</p>
                <dl className="mt-4 space-y-3">
                  {listing.specs.map((spec) => (
                    <div className="flex items-baseline justify-between gap-4 text-sm" key={spec.label}>
                      <dt className="min-w-0 text-ink-soft">{spec.label}</dt>
                      <dd className="text-right font-semibold text-ink">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="rounded-2xl border border-terracotta/15 bg-cream/75 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">What is included</p>
                <ul className="mt-4 space-y-3 text-sm text-ink-soft">
                  {listing.includes.map((item) => (
                    <li className="flex items-start gap-2" key={item}>
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-8">
              <h2 className="font-display text-3xl text-ink">The story behind it</h2>
              <p className="mt-3 max-w-prose text-base leading-8 text-ink-soft">{listing.description}</p>
              <dl className="mt-5 grid gap-3 sm:grid-cols-3">
                {[
                  ["Posted", listing.posted],
                  ["Delivery", listing.delivery],
                  ["Negotiable", listing.negotiable ? "Open to offers" : "Fixed price"],
                ].map(([label, value]) => (
                  <div className="rounded-2xl border border-terracotta/15 bg-sand/35 p-5" key={label}>
                    <dt className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-soft">{label}</dt>
                    <dd className="mt-1 text-sm font-semibold leading-6 text-ink">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {listingReviews.length > 0 ? (
              <div className="mt-8">
                <h2 className="font-display text-3xl text-ink">From recent buyers</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {listingReviews.map((review) => (
                    <blockquote
                      className="rounded-2xl border border-terracotta/15 bg-cream/75 p-5"
                      key={review.review_id}
                    >
                      <StarRating rating={`${review.rating}.0`} />
                      <p className="mt-3 text-sm leading-7 text-ink-soft">“{review.body}”</p>
                      <footer className="mt-4 text-xs font-semibold text-ink">
                        {review.buyer_name} · {formatReviewDate(review.created_at)}
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          <aside className="min-w-0 space-y-4">
            <div className="rounded-2xl border border-terracotta/20 bg-cream/85 p-6 shadow-market backdrop-blur-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-terracotta">{listing.condition}</p>
              <div className="mt-2 flex items-baseline justify-between gap-3">
                <h2 className="min-w-0 break-words font-display text-3xl leading-tight text-ink">{listing.title}</h2>
                <PriceTag className="shrink-0 !text-base">{listing.price}</PriceTag>
              </div>
              <p className="mt-3 text-sm leading-6 text-ink-soft">{listing.note}</p>
              <div className="mt-5 space-y-3">
                <Link className="btn-primary w-full" href={`/checkout?listing=${listing.id}`}>
                  Buy now
                </Link>
                <Link className="btn-secondary w-full" href={`/cart?add=${listing.id}`}>
                  Add to cart
                </Link>
                <Link className="btn-ghost w-full border border-terracotta/20" href={`/messages?listing=${listing.id}`}>
                  Message seller
                </Link>
              </div>
              <div className="mt-5 border-t border-terracotta/15 pt-4">
                <TrustStrip items={["Secure payment", "Buyer protection", "Pickup available"]} />
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs leading-tight text-ink-soft">
                <span className="tabular-nums">{listing.views} views</span>
                <span className="tabular-nums">{listing.saved} people saved this</span>
                <span>{listing.posted}</span>
              </div>
            </div>

            {seller ? (
              <div className="rounded-2xl border border-terracotta/20 bg-navy p-6 text-parchment shadow-market">
                <div className="flex items-center gap-4">
                  <Medallion className="h-16 w-14" glyph={seller.glyph} tone={seller.tone} />
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold">Sold by</p>
                    <h3 className="truncate font-display text-2xl text-cream">{seller.shop}</h3>
                    <StarRating count={seller.reviewCount} rating={seller.rating} tone="light" />
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-sandstone/75">{seller.bio}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {seller.badges.slice(0, 3).map((badge) => (
                    <span className="whitespace-nowrap rounded-full border border-gold/25 bg-white/5 px-3 py-1 text-xs font-semibold text-sandstone/80" key={badge}>
                      {badge}
                    </span>
                  ))}
                </div>
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
                  <div>
                    <p className="font-display text-xl text-gold">{seller.sales}</p>
                    <p className="text-[0.68rem] uppercase tracking-[0.1em] text-sandstone/60">sales</p>
                  </div>
                  <div>
                    <p className="font-display text-xl text-gold">{seller.rating}</p>
                    <p className="text-[0.68rem] uppercase tracking-[0.1em] text-sandstone/60">rating</p>
                  </div>
                  <div>
                    <p className="font-display text-xl text-gold">{seller.responseTime.includes("hour") ? "1h" : "1d"}</p>
                    <p className="text-[0.68rem] uppercase tracking-[0.1em] text-sandstone/60">reply</p>
                  </div>
                </div>
                <Link className="btn-secondary mt-5 w-full !border-gold/40 !bg-white/5 !text-cream hover:!bg-white/10" href={`/seller/${seller.id}`}>
                  Visit the stall
                </Link>
              </div>
            ) : null}

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-6 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">Keep the deal in the market.</p>
              <p className="mt-1">
                Pay and chat inside Ittifaq so both sides have a clear record. Never send card details in a message.
              </p>
              <Link className="mt-3 inline-flex items-center gap-1.5 font-bold text-terracotta" href="/trust-safety">
                How protection works <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>

        {related.length > 0 ? (
          <section className="mt-16">
            <SectionHeading
              action={<Link className="btn-secondary" href={seller ? `/seller/${seller.id}` : "/browse"}>See all finds</Link>}
              eyebrow="More from this corner"
              title={seller ? `From ${seller.shop}` : "You may also like"}
            />
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.slice(0, 3).map((item) => (
                <ListingCard
                  badge={item.badge}
                  category={item.category}
                  glyph={item.glyph}
                  href={`/listing/${item.id}`}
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
      <div className="h-4 w-32 animate-pulse rounded-full bg-terracotta/15" />
      <div className="mt-4 h-12 w-3/4 animate-pulse rounded-2xl bg-terracotta/10" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="arch-card aspect-[4/3] animate-pulse bg-terracotta/10" />
        <div className="space-y-4">
          <div className="h-40 animate-pulse rounded-2xl bg-terracotta/10" />
          <div className="h-28 animate-pulse rounded-2xl bg-terracotta/10" />
        </div>
      </div>
    </div>
  );
}

export const unstable_dynamicStaleTime = 30;
