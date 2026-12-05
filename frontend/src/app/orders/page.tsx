import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, Medallion, PriceTag, ProgressSteps, TrustStrip } from "@/components/ui";
import { getListings, getSeller, orders } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Orders",
  description: "Track purchases, pickups, and completed deals.",
};

const statusTone = {
  teal: "teal",
  gold: "gold",
  clay: "clay",
} as const;

export default async function OrdersPage() {
  const allListings = await getListings();
  const listingById = new Map(allListings.map((listing) => [listing.id, listing]));

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/help">
            Need help with an order?
          </Link>
        }
        description="Every purchase and pickup in one place. Tracking, receipts, and seller notes stay attached to the order."
        eyebrow="Your deals"
        title="Orders & pickups."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Orders" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {["All orders", "Active", "Completed", "Cancelled"].map((tab, index) => (
              <span
                className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                  index === 0
                    ? "border-gold/70 bg-gold/20 text-ink"
                    : "border-terracotta/20 bg-cream/60 text-ink-soft"
                }`}
                key={tab}
              >
                {tab}
              </span>
            ))}
          </div>
          <Badge tone="teal">2 active · 2 completed</Badge>
        </div>

        <div className="mt-8 space-y-5">
          {orders.map((order) => {
            const listing = listingById.get(order.listingId);
            const seller = getSeller(order.sellerId);
            if (!listing) return null;

            return (
              <article className="rounded-2xl border border-terracotta/20 bg-cream/85 p-5 shadow-market sm:p-6" key={order.id}>
                <div className="flex flex-col gap-4 border-b border-terracotta/15 pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-ink-soft">Order {order.id}</p>
                    <span className="text-xs text-ink-soft/50">·</span>
                    <p className="text-xs text-ink-soft">{order.date}</p>
                    <Badge tone={statusTone[order.statusTone as keyof typeof statusTone]}>{order.status}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-ghost border border-terracotta/20 !px-4 !py-2 text-sm" type="button">
                      View receipt
                    </button>
                    <Link className="btn-secondary !px-4 !py-2 text-sm" href={`/messages?order=${order.id}`}>
                      Message seller
                    </Link>
                  </div>
                </div>

                <div className="mt-5 grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
                  <div className="flex gap-4">
                    <Medallion className="h-24 w-20" glyph={listing.glyph} patternId={`order-${order.id}`} tone={listing.tone} />
                    <div className="min-w-0">
                      <Link className="font-display text-2xl leading-tight text-ink transition hover:text-terracotta" href={`/listing/${listing.id}`}>
                        {listing.title}
                      </Link>
                      <p className="mt-1 text-sm text-ink-soft">
                        {seller?.shop ?? "Verified seller"} · {listing.condition}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-deep-teal">{order.tracking}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
                    <PriceTag>{order.total}</PriceTag>
                    <span className="text-xs text-ink-soft">Paid with Mada</span>
                  </div>
                </div>

                <div className="mt-6">
                  <ProgressSteps active={order.activeStep} steps={order.steps} />
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-terracotta/15 pt-4">
                  <TrustStrip items={["Buyer protection", "Receipt saved"]} />
                  <div className="flex gap-2">
                    <Link className="text-sm font-bold text-terracotta" href={`/listing/${listing.id}`}>
                      Buy again
                    </Link>
                    <Link className="text-sm font-bold text-terracotta" href="/account/reviews">
                      Leave a review
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
