"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";

import { ChevronDown } from "@/components/icons";
import { Badge, EmptyState, Medallion, PriceTag, TrustStrip } from "@/components/ui";
import {
  addToCart,
  cartCount,
  getCartSnapshot,
  getEmptyCartSnapshot,
  MAX_CART_QUANTITY,
  readCart,
  removeFromCart,
  setCartQuantity,
  subscribeToCart,
  writeCart,
  type CartListing,
} from "@/lib/cart";

const DELIVERY_FEE = 35;

const emptySubscribe = () => () => {};
const getClient = () => true;
const getServer = () => false;

function formatEgp(value: number): string {
  return `EGP ${value.toLocaleString("en-US", {
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  })}`;
}

type CartContentProps = {
  listings: CartListing[];
  addId?: string;
};

export function CartContent({ listings, addId }: CartContentProps) {
  const router = useRouter();
  const entries = useSyncExternalStore(subscribeToCart, getCartSnapshot, getEmptyCartSnapshot);
  const isClient = useSyncExternalStore(emptySubscribe, getClient, getServer);
  const lastAddId = useRef<string | undefined>(undefined);

  useEffect(() => {
    const byId = new Map(listings.map((listing) => [listing.id, listing]));
    const stored = readCart();
    const pruned = stored.filter((entry) => byId.has(entry.id));
    if (pruned.length !== stored.length) writeCart(pruned);

    if (addId && lastAddId.current !== addId) {
      lastAddId.current = addId;
      if (byId.has(addId)) addToCart(addId);
      router.replace("/cart", { scroll: false });
    }
  }, [addId, listings, router]);

  const detailed = entries.flatMap((entry) => {
    const listing = listings.find((item) => item.id === entry.id);
    return listing ? [{ entry, listing }] : [];
  });

  const count = cartCount(entries);
  const subtotal = detailed.reduce(
    (total, { entry, listing }) => total + listing.priceValue * entry.quantity,
    0,
  );
  const sellerCount = new Set(detailed.map(({ listing }) => listing.sellerId)).size;
  const delivery = detailed.length > 0 ? DELIVERY_FEE : 0;
  const total = subtotal + delivery;

  const handleRemove = (id: string) => {
    removeFromCart(id);
  };

  const handleQuantity = (id: string, quantity: number) => {
    setCartQuantity(id, quantity);
  };

  if (!isClient) {
    return (
      <div aria-busy="true" className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="h-8 w-32 animate-pulse rounded-full bg-sand/60" />
            <div className="h-4 w-24 animate-pulse rounded-full bg-sand/50" />
          </div>
          {[0, 1].map((index) => (
            <div
              className="grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-4 rounded-2xl border border-border bg-cream/60 p-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:p-5"
              key={index}
            >
              <div className="h-20 w-20 animate-pulse rounded-2xl bg-sand/70 sm:h-24 sm:w-24" />
              <div className="space-y-3">
                <div className="h-3 w-20 animate-pulse rounded-full bg-sand/60" />
                <div className="h-5 w-3/4 animate-pulse rounded-full bg-sand/60" />
                <div className="h-4 w-1/2 animate-pulse rounded-full bg-sand/50" />
                <div className="h-9 w-32 animate-pulse rounded-full bg-sand/50" />
              </div>
            </div>
          ))}
        </div>
        <div className="arch-card-sm hidden border border-border bg-cream/60 p-6 lg:block">
          <div className="h-8 w-40 animate-pulse rounded-full bg-sand/60" />
          <div className="mt-6 space-y-4">
            {[0, 1, 2, 3].map((index) => (
              <div className="h-4 w-full animate-pulse rounded-full bg-sand/50" key={index} />
            ))}
          </div>
          <div className="mt-6 h-12 w-full animate-pulse rounded-xl bg-sand/60" />
        </div>
      </div>
    );
  }

  if (detailed.length === 0) {
    return (
      <EmptyState
        action={
          <Link className="btn-primary" href="/browse">
            Browse the market
          </Link>
        }
        body="Add a find from the market and it will wait for you here while you decide."
        title="Your basket is empty."
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-3xl text-ink">
            {detailed.length} {detailed.length === 1 ? "find" : "finds"}
          </h2>
          <p className="text-sm text-ink-soft">
            From {sellerCount} {sellerCount === 1 ? "stall" : "stalls"}
          </p>
        </div>

        {detailed.map(({ entry, listing }) => {
          const lineTotal = listing.priceValue * entry.quantity;
          const quantityId = `quantity-${listing.id}`;

          return (
            <article
              className="grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-4 rounded-2xl border border-border bg-cream/80 p-4 shadow-soft sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:p-5"
              key={listing.id}
            >
              <Medallion
                className="h-20 w-20 sm:h-24 sm:w-24"
                glyph={listing.glyph}
                patternId={`cart-${listing.id}`}
                tone={listing.tone}
              />

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-brand">
                    {listing.category}
                  </p>
                  {addId === listing.id ? <Badge tone="teal">Just added</Badge> : null}
                </div>
                <h3 className="mt-1 font-display text-xl leading-tight text-ink sm:text-2xl">
                  <Link className="transition hover:text-brand" href={`/listing/${listing.id}`}>
                    {listing.title}
                  </Link>
                </h3>
                <p className="mt-1 truncate text-sm text-ink-soft">
                  {listing.location} · {listing.condition}
                </p>

                <div className="mt-3 flex items-center gap-2 sm:hidden">
                  <PriceTag className="!px-2.5 !py-0.5 !text-xs">{formatEgp(lineTotal)}</PriceTag>
                  <span className="text-xs text-ink-soft">+ delivery</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-semibold text-ink-soft" htmlFor={quantityId}>
                      Qty
                    </label>
                    <div className="relative">
                      <select
                        className="h-9 appearance-none rounded-full border border-line bg-white pl-3 pr-8 text-sm font-semibold text-charcoal transition hover:border-charcoal/30 focus-visible:border-teal focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal/15"
                        id={quantityId}
                        onChange={(event) => handleQuantity(listing.id, Number(event.target.value))}
                        value={entry.quantity}
                      >
                        {Array.from({ length: MAX_CART_QUANTITY }, (_, index) => index + 1).map(
                          (quantity) => (
                            <option key={quantity} value={quantity}>
                              {quantity}
                            </option>
                          ),
                        )}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft" />
                    </div>
                  </div>

                  <button
                    aria-label={`Remove ${listing.title} from cart`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ruby transition hover:bg-error/10"
                    onClick={() => handleRemove(listing.id)}
                    type="button"
                  >
                    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                      <path
                        d="M6 6l12 12M18 6 6 18"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeWidth="1.8"
                      />
                    </svg>
                    Remove
                  </button>
                </div>
              </div>

              <div className="hidden flex-col items-end gap-1 text-right sm:flex">
                <PriceTag>{formatEgp(lineTotal)}</PriceTag>
                <span className="text-xs text-ink-soft">+ delivery</span>
              </div>
            </article>
          );
        })}

        {sellerCount > 1 ? (
          <div className="rounded-2xl border border-border bg-sand/35 p-5 text-sm leading-7 text-ink-soft">
            <p className="font-bold text-ink">Buying from more than one stall?</p>
            <p className="mt-1">
              Each seller packs and ships their own finds, so delivery notes and tracking are kept
              separate in Orders.
            </p>
          </div>
        ) : null}
      </section>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="arch-card-sm border border-border bg-cream/85 p-6 shadow-soft">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-3xl text-ink">Order summary</h2>
            <span className="text-xs font-semibold text-ink-soft">
              {count} {count === 1 ? "item" : "items"}
            </span>
          </div>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd className="font-semibold text-ink">{formatEgp(subtotal)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-ink-soft">Delivery estimate</dt>
              <dd className="font-semibold text-ink">{formatEgp(delivery)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-ink-soft">Buyer protection</dt>
              <dd className="font-semibold text-success">Included</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3 text-base">
              <dt className="font-bold text-ink">Total</dt>
              <dd className="font-display text-2xl text-brand">{formatEgp(total)}</dd>
            </div>
          </dl>
          <Link className="btn-primary mt-5 w-full" href="/checkout">
            Continue to checkout
          </Link>

          <p className="mt-4 text-xs leading-6 text-ink-soft">
            By continuing you agree to the marketplace terms and the seller&apos;s pickup or
            delivery notes.
          </p>
        </div>
      </aside>
    </div>
  );
}
