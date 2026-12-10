import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CheckoutForm } from "@/components/checkout-form";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Breadcrumbs, Medallion, PriceTag } from "@/components/ui";
import { getListings } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your purchase with a clear record for both sides.",
};

type CheckoutPageProps = {
  searchParams: Promise<{ listing?: string }>;
};

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const params = await searchParams;
  const allListings = await getListings();
  const item =
    (params.listing ? allListings.find((listing) => listing.id === params.listing) : undefined) ??
    allListings[0];
  if (!item) notFound();
  const delivery = 35;
  const total = item.priceValue + delivery;

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/cart">
            Back to cart
          </Link>
        }
        compact
        description="One last look before money changes hands. Your payment is recorded, and the seller sees the same order details."
        eyebrow="Secure checkout"
        title="Bring it home."
      >
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Cart", href: "/cart" },
            { label: "Checkout" },
          ]}
        />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <CheckoutForm listingId={item.listingId} total={total} />

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-border bg-cream/85 p-6 shadow-soft">
              <h2 className="font-display text-3xl text-ink">In this order</h2>
              <div className="mt-5 flex gap-4">
                <Medallion className="h-24 w-20" glyph={item.glyph} patternId="checkout-item" tone={item.tone} />
                <div className="min-w-0">
                  <Link className="font-display text-2xl leading-tight text-ink transition hover:text-brand" href={`/listing/${item.id}`}>
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-ink-soft">{item.category} · {item.condition}</p>
                  <PriceTag className="mt-2">{item.price}</PriceTag>
                </div>
              </div>
              <dl className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">Item</dt>
                  <dd className="font-semibold text-ink">{item.price}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">Delivery</dt>
                  <dd className="font-semibold text-ink">EGP {delivery}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">Buyer protection</dt>
                  <dd className="font-semibold text-success">Included</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-border pt-3 text-base">
                  <dt className="font-bold text-ink">Total</dt>
                  <dd className="font-display text-2xl text-brand">EGP {total.toLocaleString()}</dd>
                </div>
              </dl>
            </div>
            <p className="mt-4 px-2 text-xs leading-6 text-ink-soft">
              Need help before paying? <Link className="font-bold text-brand" href="/messages">Message the seller</Link> or
              visit <Link className="font-bold text-brand" href="/help">Help</Link>.
            </p>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
