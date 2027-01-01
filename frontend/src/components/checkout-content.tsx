"use client";

import {Link} from "@/i18n/navigation";
import {useLocale, useTranslations} from "next-intl";
import {useSyncExternalStore} from "react";

import {CheckoutForm} from "@/components/checkout-form";
import {EmptyState, Medallion, PriceTag} from "@/components/ui";
import {
  cartCount,
  DELIVERY_FEE,
  getCartSnapshot,
  getEmptyCartSnapshot,
  subscribeToCart,
  type CartEntry,
  type CheckoutListing,
} from "@/lib/cart";
import {formatPrice} from "@/lib/format";

const emptySubscribe = () => () => {};
const getClient = () => true;
const getServer = () => false;

type CheckoutContentProps = {
  listings: CheckoutListing[];
  directListing?: string;
};

export function CheckoutContent({ listings, directListing }: CheckoutContentProps) {
  const locale = useLocale();
  const t = useTranslations("Ui.Checkout");
  const formatEgp = (value: number) => formatPrice(value, locale);
  const entries = useSyncExternalStore(subscribeToCart, getCartSnapshot, getEmptyCartSnapshot);
  const isClient = useSyncExternalStore(emptySubscribe, getClient, getServer);

  const detailed = (() => {
    if (directListing) {
      const listing = listings.find((item) => item.id === directListing);
      return listing ? [{ entry: { id: listing.id, quantity: 1 } as CartEntry, listing }] : [];
    }
    return entries.flatMap((entry) => {
      const listing = listings.find((item) => item.id === entry.id);
      return listing ? [{ entry, listing }] : [];
    });
  })();

  const count = cartCount(detailed.map(({ entry }) => entry));
  const subtotal = detailed.reduce(
    (total, { entry, listing }) => total + listing.priceValue * entry.quantity,
    0,
  );
  const delivery = detailed.length > 0 ? DELIVERY_FEE : 0;
  const total = subtotal + delivery;
  const orderItems = detailed.flatMap(({ entry, listing }) =>
    Array.from({ length: entry.quantity }, () => listing.listingId),
  );

  if (!isClient) {
    return (
      <div aria-busy="true" className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-5">
          <div className="h-64 animate-pulse rounded-2xl bg-sand/50" />
          <div className="h-64 animate-pulse rounded-2xl bg-sand/50" />
        </div>
        <div className="arch-card-sm hidden border border-border bg-cream/60 p-6 lg:block">
          <div className="h-8 w-40 animate-pulse rounded-xl bg-sand/60" />
          <div className="mt-6 space-y-4">
            {[0, 1, 2, 3].map((index) => (
              <div className="h-4 w-full animate-pulse rounded-xl bg-sand/50" key={index} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (detailed.length === 0) {
    return (
      <EmptyState
        action={
          <Link className="btn-primary" href="/browse">
            {t("browseMarket")}
          </Link>
        }
        body={t("emptyBody")}
        title={t("emptyTitle")}
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
      <CheckoutForm directListing={directListing} items={orderItems} total={total} />

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="arch-card-sm border border-border bg-cream/85 p-6 shadow-soft">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-3xl text-ink">{t("inThisOrder")}</h2>
            <span className="text-xs font-semibold text-ink-soft">
              {t("itemsCount", { count })}
            </span>
          </div>

          <div className="mt-5 divide-y divide-border">
            {detailed.map(({ entry, listing }) => (
              <div className="flex gap-4 py-4 first:pt-0 last:pb-0" key={listing.id}>
                <Medallion
                  className="h-20 w-16 shrink-0"
                  glyph={listing.glyph}
                  patternId={`checkout-${listing.id}`}
                  tone={listing.tone}
                />
                <div className="min-w-0 flex-1">
                  <Link
                    className="font-display text-xl leading-tight text-ink transition hover:text-brand"
                    href={`/listing/${listing.id}`}
                  >
                    {listing.title}
                  </Link>
                  <p className="mt-1 text-xs text-ink-soft">
                    {listing.category} · {listing.condition}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <PriceTag>{formatEgp(listing.priceValue * entry.quantity)}</PriceTag>
                    {entry.quantity > 1 ? (
                      <span className="text-xs font-semibold text-ink-soft">
                        {t("qty")}: {entry.quantity}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <dl className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">{t("subtotal")}</dt>
              <dd className="font-semibold text-ink">{formatEgp(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">{t("delivery")}</dt>
              <dd className="font-semibold text-ink">{formatEgp(delivery)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">{t("buyerProtection")}</dt>
              <dd className="font-semibold text-success">{t("included")}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-border pt-3 text-base">
              <dt className="font-bold text-ink">{t("total")}</dt>
              <dd className="font-display text-2xl text-brand">{formatEgp(total)}</dd>
            </div>
          </dl>
        </div>
        <p className="mt-4 px-2 text-xs leading-6 text-ink-soft">
          {t("needHelpBefore")} <Link className="font-bold text-brand" href="/messages">{t("messageSeller")}</Link> {t("orVisit")}
          <Link className="font-bold text-brand" href="/help">{t("help")}</Link>.
        </p>
      </aside>
    </div>
  );
}
