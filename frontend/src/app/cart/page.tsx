import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, Medallion, PriceTag, TrustStrip } from "@/components/ui";
import { getListings, type Listing } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Cart",
  description: "Review the finds you are ready to bring home.",
};

type CartPageProps = {
  searchParams: Promise<{ add?: string }>;
};

export default async function CartPage({ searchParams }: CartPageProps) {
  const params = await searchParams;
  const allListings = await getListings();
  const added = params.add ? allListings.find((listing) => listing.id === params.add) : undefined;
  const baseItems = [allListings[0], allListings[3], allListings[6]].filter(
    (item): item is Listing => Boolean(item),
  );
  const items: Listing[] = added
    ? [added, ...baseItems.filter((item) => item.id !== added.id)]
    : baseItems;
  const subtotal = items.reduce((total, item) => total + item.priceValue, 0);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/browse">
            Keep browsing
          </Link>
        }
        description="A few things from the market, held here while you decide. Items are not reserved until checkout is complete."
        eyebrow="Almost yours"
        title="Your market basket."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Cart" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-3xl text-ink">
                {items.length} {items.length === 1 ? "find" : "finds"}
              </h2>
              <p className="text-sm text-ink-soft">From 3 verified stalls</p>
            </div>

            {items.map((item, index) => (
              <article
                className="grid gap-4 rounded-2xl border border-terracotta/20 bg-cream/80 p-4 shadow-market sm:grid-cols-[110px_1fr_auto] sm:items-center sm:p-5"
                key={`${item.id}-${index}`}
              >
                <Medallion
                  className="h-28 w-full sm:h-24 sm:w-24"
                  glyph={item.glyph}
                  patternId={`cart-${item.id}`}
                  tone={item.tone}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta">{item.category}</p>
                    {index === 0 && added ? <Badge tone="teal">Just added</Badge> : null}
                  </div>
                  <h3 className="mt-1 font-display text-2xl leading-tight text-ink">
                    <Link className="transition hover:text-terracotta" href={`/listing/${item.id}`}>
                      {item.title}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm text-ink-soft">{item.location} · {item.condition}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <label className="text-xs font-semibold text-ink-soft" htmlFor={`quantity-${item.id}`}>
                      Quantity
                    </label>
                    <select
                      className="input-market !min-h-9 w-20 !rounded-full !py-1 text-sm"
                      defaultValue="1"
                      id={`quantity-${item.id}`}
                    >
                      {[1, 2, 3].map((quantity) => (
                        <option key={quantity}>{quantity}</option>
                      ))}
                    </select>
                    <button className="text-xs font-semibold text-ruby underline decoration-ruby/30 underline-offset-4" type="button">
                      Remove
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                  <PriceTag>{item.price}</PriceTag>
                  <span className="text-xs text-ink-soft">+ delivery</span>
                </div>
              </article>
            ))}

            <div className="rounded-2xl border border-terracotta/15 bg-sand/35 p-5 text-sm leading-7 text-ink-soft">
              <p className="font-bold text-ink">Buying from more than one stall?</p>
              <p className="mt-1">
                Each seller packs and ships their own finds, so delivery notes and tracking are kept separate in Orders.
              </p>
            </div>
          </section>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-terracotta/20 bg-cream/85 p-6 shadow-market">
              <h2 className="font-display text-3xl text-ink">Order summary</h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">Subtotal</dt>
                  <dd className="font-semibold text-ink">AED {subtotal.toLocaleString()}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">Delivery estimate</dt>
                  <dd className="font-semibold text-ink">AED 35</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">Buyer protection</dt>
                  <dd className="font-semibold text-deep-teal">Included</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-terracotta/15 pt-3 text-base">
                  <dt className="font-bold text-ink">Total</dt>
                  <dd className="font-display text-2xl text-terracotta">AED {(subtotal + 35).toLocaleString()}</dd>
                </div>
              </dl>
              <Link className="btn-primary mt-5 w-full" href="/checkout">
                Continue to checkout
              </Link>
              <div className="mt-4">
                <TrustStrip items={["Secure payment", "Clear records"]} />
              </div>
              <p className="mt-4 text-xs leading-6 text-ink-soft">
                By continuing you agree to the marketplace terms and the seller&apos;s pickup or delivery notes.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
