import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import {
  Badge,
  Breadcrumbs,
  Medallion,
  PriceTag,
  ProgressSteps,
  StarRating,
  TrustStrip,
} from "@/components/ui";
import { getListings, getSeller, orders } from "@/lib/marketplace";

type OrderDetailProps = {
  params: Promise<{ id: string }>;
};

const toneMap = {
  teal: "teal",
  gold: "gold",
  clay: "clay",
} as const;

export async function generateMetadata({ params }: OrderDetailProps): Promise<Metadata> {
  const { id } = await params;
  return { title: `Order ${id}` };
}

export default async function OrderDetailPage({ params }: OrderDetailProps) {
  const { id } = await params;
  const order = orders.find((item) => item.id === id);

  if (!order) notFound();

  const allListings = await getListings();
  const listing = allListings.find((item) => item.id === order.listingId);
  const seller = getSeller(order.sellerId);
  if (!listing || !seller) notFound();

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-secondary" href="/orders">
              All orders
            </Link>
            <Link className="btn-primary" href={`/messages?order=${order.id}`}>
              Message seller
            </Link>
          </>
        }
        compact
        description={`${order.tracking} · ${order.date}`}
        eyebrow={`Order ${order.id}`}
        title={order.status}
      >
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Orders", href: "/orders" },
            { label: order.id },
          ]}
        />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="space-y-5">
            <div className="rounded-2xl border border-terracotta/20 bg-cream/85 p-5 shadow-market sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge tone={toneMap[order.statusTone as keyof typeof toneMap]}>{order.status}</Badge>
                <span className="text-xs text-ink-soft">Paid with Mada</span>
              </div>
              <div className="mt-5">
                <ProgressSteps active={order.activeStep} steps={order.steps} />
              </div>
              <p className="mt-5 rounded-2xl border border-gold/20 bg-gold/10 p-4 text-sm leading-6 text-ink-soft">
                {order.tracking}. You will receive a notification when the status changes.
              </p>
            </div>

            <div className="rounded-2xl border border-terracotta/20 bg-cream/85 p-5 shadow-market sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">The find</p>
              <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
                <Medallion className="h-28 w-24" glyph={listing.glyph} patternId={`order-detail-${order.id}`} tone={listing.tone} />
                <div className="min-w-0 flex-1">
                  <Link className="font-display text-3xl leading-tight text-ink transition hover:text-terracotta" href={`/listing/${listing.id}`}>
                    {listing.title}
                  </Link>
                  <p className="mt-1 text-sm text-ink-soft">{listing.category} · {listing.condition}</p>
                  <p className="mt-2 text-xs text-ink-soft">{listing.location}</p>
                </div>
                <PriceTag>{order.total}</PriceTag>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-terracotta/15 bg-cream/75 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">Delivery</p>
                <p className="mt-3 text-sm leading-7 text-ink-soft">
                  Villa 12, Street 8<br />
                  Al Barsha 2<br />
                  Dubai, UAE
                </p>
                <p className="mt-3 text-xs text-ink-soft">Courier to your door</p>
              </div>
              <div className="rounded-2xl border border-terracotta/15 bg-cream/75 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">Payment</p>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">Item</dt>
                    <dd className="font-semibold text-ink">{listing.price}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">Delivery</dt>
                    <dd className="font-semibold text-ink">AED 35</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-terracotta/15 pt-2">
                    <dt className="font-bold text-ink">Total</dt>
                    <dd className="font-bold text-terracotta">{order.total}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-terracotta/20 bg-cream/85 p-6 shadow-market">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">Sold by</p>
              <div className="mt-3 flex items-center gap-3">
                <Medallion className="h-14 w-12" glyph={seller.glyph} patternId={`order-seller-${order.id}`} tone={seller.tone} />
                <div>
                  <h2 className="font-display text-2xl leading-tight text-ink">{seller.shop}</h2>
                  <StarRating rating={seller.rating} />
                </div>
              </div>
              <Link className="btn-secondary mt-4 w-full" href={`/seller/${seller.id}`}>
                Visit the stall
              </Link>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">Need to report an issue?</p>
              <p className="mt-1">Open a report within 48 hours of delivery. Keep the packaging and add a few photos.</p>
              <Link className="mt-3 inline-flex items-center gap-1.5 font-bold text-terracotta" href="/help">
                Get help <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-terracotta/15 bg-cream/70 p-5">
              <TrustStrip items={["Buyer protection", "Saved receipt", "48h support"]} />
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
