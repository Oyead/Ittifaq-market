import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, EmptyState, Medallion, PriceTag, ProgressSteps, TrustStrip } from "@/components/ui";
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

type OrdersPageProps = {
  searchParams: Promise<{ status?: string }>;
};

const tabs = [
  { label: "All orders", value: "all" },
  { label: "Active", value: "active" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
] as const;

function matchesStatus(status: string, filter: string) {
  if (filter === "active") return status !== "Delivered" && status !== "Cancelled";
  if (filter === "completed") return status === "Delivered";
  if (filter === "cancelled") return status === "Cancelled";
  return true;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const params = await searchParams;
  const activeFilter = tabs.some((tab) => tab.value === params.status) ? (params.status as string) : "all";
  const allListings = await getListings();
  const listingById = new Map(allListings.map((listing) => [listing.id, listing]));
  const visibleOrders = orders
    .filter((order) => matchesStatus(order.status, activeFilter))
    .map((order) => {
      const listing = listingById.get(order.listingId);
      return listing ? { order, listing, seller: getSeller(order.sellerId) } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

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

      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-10">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = activeFilter === tab.value;
            return (
              <Link
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "border-gold/70 bg-gold/20 text-ink"
                    : "border-border bg-cream/60 text-ink-soft hover:border-gold/50 hover:text-ink"
                }`}
                href={tab.value === "all" ? "/orders" : `/orders?status=${tab.value}`}
                key={tab.value}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <div className="mt-8 space-y-5">
          {visibleOrders.length === 0 ? (
            <EmptyState
              action={
                <Link className="btn-primary" href="/browse">
                  Browse the market
                </Link>
              }
              body="When you make a purchase, it will show up here with tracking and seller details."
              title={activeFilter === "all" ? "No orders yet." : `No ${activeFilter} orders.`}
            />
          ) : null}
          {visibleOrders.map(({ order, listing, seller }) => {

            return (
              <article className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-6" key={order.id}>
                <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-ink-soft">Order {order.id}</p>
                    <span className="text-xs text-ink-soft/50">·</span>
                    <p className="text-xs text-ink-soft">{order.date}</p>
                    <Badge tone={statusTone[order.statusTone as keyof typeof statusTone]}>{order.status}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-ghost border border-border !px-4 !py-2 text-sm" type="button">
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
                      <Link className="font-display text-2xl leading-tight text-ink transition hover:text-brand" href={`/listing/${listing.id}`}>
                        {listing.title}
                      </Link>
                      <p className="mt-1 text-sm text-ink-soft">
                        {seller?.shop ?? "Verified seller"} · {listing.condition}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-success">{order.tracking}</p>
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

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <TrustStrip items={["Buyer protection", "Receipt saved"]} />
                  <div className="flex gap-2">
                    <Link className="text-sm font-bold text-brand" href={`/listing/${listing.id}`}>
                      Buy again
                    </Link>
                    <Link className="text-sm font-bold text-brand" href="/account/reviews">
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
