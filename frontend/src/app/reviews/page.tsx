import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, StarRating, TrustStrip } from "@/components/ui";
import { getListings, getSeller, reviews } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Reviews",
  description: "The reputation of your stall, written by real buyers.",
};

export default async function ReviewsPage() {
  const allListings = await getListings();
  const listingById = new Map(allListings.map((listing) => [listing.id, listing]));
  const received = reviews.slice(0, 4);
  const left = reviews.slice(4);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/orders">
            Review an order
          </Link>
        }
        description="Reviews can only be left after a completed order. They are the quiet reputation that makes the market feel human."
        eyebrow="Reputation"
        title="Reviews."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Reviews" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["4.9", "average rating"],
            ["184", "buyer reviews"],
            ["98%", "would buy again"],
          ].map(([value, label]) => (
            <div className="rounded-2xl border border-terracotta/20 bg-cream/80 p-5 text-center" key={label}>
              <p className="font-display text-4xl text-terracotta">{value}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-ink-soft">{label}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-gold/70 bg-gold/20 px-4 py-2 text-sm font-semibold text-ink">
              Received
            </span>
            <span className="rounded-full border border-terracotta/20 bg-cream/60 px-4 py-2 text-sm font-semibold text-ink-soft">
              Left by you
            </span>
          </div>
          <Badge tone="gold">All verified purchases</Badge>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {received.map((review) => {
            const seller = getSeller(review.sellerId);
            const listing = listingById.get(review.listingId);
            return (
              <article className="rounded-2xl border border-terracotta/20 bg-cream/85 p-6 shadow-market" key={review.id}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <StarRating rating={`${review.rating}.0`} />
                    <h2 className="mt-2 font-display text-2xl leading-tight text-ink">{review.listingTitle}</h2>
                    <p className="mt-1 text-xs text-ink-soft">
                      From {review.from} · {review.date} · {seller?.shop}
                    </p>
                  </div>
                  <Link className="text-xs font-bold text-terracotta" href={listing ? `/listing/${listing.id}` : "/browse"}>
                    View find →
                  </Link>
                </div>
                <p className="mt-4 text-sm leading-7 text-ink-soft">“{review.body}”</p>
                {review.reply ? (
                  <div className="mt-4 rounded-2xl border border-gold/20 bg-gold/10 p-4 text-sm leading-6 text-ink-soft">
                    <p className="font-bold text-ink">Your reply</p>
                    <p className="mt-1">{review.reply}</p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>

        <section className="mt-12">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-4xl text-ink">Reviews you left</h2>
            <Link className="text-sm font-bold text-terracotta" href="/orders">
              Review another order →
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {left.map((review) => (
              <article
                className="flex flex-col justify-between gap-4 rounded-2xl border border-terracotta/15 bg-cream/70 p-5 sm:flex-row sm:items-center"
                key={review.id}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-display text-2xl text-ink">{review.listingTitle}</h3>
                    <StarRating rating={`${review.rating}.0`} />
                  </div>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">{review.body}</p>
                </div>
                <span className="shrink-0 text-xs text-ink-soft">{review.date}</span>
              </article>
            ))}
          </div>
        </section>

        <div className="mt-8">
          <TrustStrip items={["Verified purchases", "Seller replies", "No anonymous reviews"]} />
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
