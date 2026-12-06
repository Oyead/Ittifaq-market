import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { Breadcrumbs, Medallion, PriceTag, TrustStrip } from "@/components/ui";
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
        description="One last look before the lanterns change hands. Your payment is recorded, and the seller sees the same order details."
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
          <form className="space-y-5">
            <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
              <h2 className="font-display text-3xl text-ink">Delivery details</h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">Full name</span>
                  <input className="input-market" defaultValue="Noor Al Mansoori" name="name" />
                </label>
                <label className="block">
                  <span className="field-label">Phone</span>
                  <input className="input-market" defaultValue="+971 50 000 0000" name="phone" type="tel" />
                </label>
                <label className="block sm:col-span-2">
                  <span className="field-label">Address</span>
                  <input className="input-market" defaultValue="Villa 12, Street 8, Al Barsha 2" name="address" />
                </label>
                <label className="block">
                  <span className="field-label">City</span>
                  <select className="input-market" defaultValue="Cairo" name="city">
                    {["Cairo", "Alexandria", "Giza", "Mansoura", "Aswan"].map((city) => (
                      <option key={city}>{city}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="field-label">Delivery note</span>
                  <input className="input-market" placeholder="Landmark, preferred time..." name="note" />
                </label>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <label className="flex items-center gap-2 rounded-xl border border-border bg-sand/35 px-4 py-3 text-sm font-semibold text-ink">
                  <input className="accent-brand" defaultChecked name="method" type="radio" />
                  Courier to my door
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-border bg-cream/60 px-4 py-3 text-sm font-semibold text-ink">
                  <input className="accent-brand" name="method" type="radio" />
                  Meet the seller
                </label>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
              <h2 className="font-display text-3xl text-ink">Payment</h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Choose a regional provider. Card details are handled by the provider, never shared with the seller.
              </p>
              <div className="mt-5 space-y-3">
                {[
                  ["Mada", "Debit cards from Saudi banks", true],
                  ["PayTabs", "Visa, Mastercard, and Apple Pay", false],
                  ["Telr", "Egyptian cards and local wallets", false],
                ].map(([name, description, checked]) => (
                  <label
                    className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 transition ${
                      checked ? "border-gold/70 bg-gold/10" : "border-border bg-cream/60 hover:border-gold/50"
                    }`}
                    key={String(name)}
                  >
                    <span className="flex items-center gap-3">
                      <input className="accent-brand" defaultChecked={Boolean(checked)} name="payment" type="radio" />
                      <span>
                        <span className="block text-sm font-bold text-ink">{name}</span>
                        <span className="block text-xs text-ink-soft">{description}</span>
                      </span>
                    </span>
                    <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-bold text-ink-soft">{String(name).slice(0, 2)}</span>
                  </label>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
              <h2 className="font-display text-3xl text-ink">Review</h2>
              <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-ink-soft">
                <input className="mt-1 accent-brand" type="checkbox" />
                <span>
                  I have read the listing, understand the condition notes, and agree to the marketplace terms. I know to keep
                  payment and conversation inside Ittifaq.
                </span>
              </label>
              <Link className="btn-primary mt-5 w-full sm:w-auto" href="/checkout/confirmation">
                Pay EGP {total.toLocaleString()}
              </Link>
            </section>
          </form>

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
              <div className="mt-4">
                <TrustStrip items={["Encrypted payment", "Order record", "48h support"]} />
              </div>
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
