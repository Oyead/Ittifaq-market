"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { PageIntro } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import {
  Badge,
  Breadcrumbs,
  EmptyState,
  Medallion,
  PriceTag,
  StarRating,
  Stat,
  TrustStrip,
} from "@/components/ui";
import type { Listing, MarketTone } from "@/lib/marketplace";
import { getMyListings, type MyListing } from "@/lib/my-listings";
import { getMyOrders, type ApiOrder } from "@/lib/orders";

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatOrderPrice(value: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "AED —";
  return `AED ${amount.toLocaleString("en-US", {
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  })}`;
}

function formatOrderDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en-AE", {
    day: "numeric",
    month: "short",
  }).format(date);
}

export function AccountContent({ listings }: { listings: Listing[] }) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [recentOrders, setRecentOrders] = useState<ApiOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [myListings, setMyListings] = useState<MyListing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  useEffect(() => {
    if (!ready || !user) return;

    let active = true;
    getMyOrders(4)
      .then((nextOrders) => {
        if (active) setRecentOrders(nextOrders);
      })
      .catch(() => {
        if (active) setRecentOrders([]);
      })
      .finally(() => {
        if (active) setOrdersLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user]);

  useEffect(() => {
    if (!ready || !user) return;
    let active = true;
    getMyListings()
      .then((items) => {
        if (active) setMyListings(items.filter((l) => l.status !== "removed").slice(0, 6));
      })
      .catch(() => {
        if (active) setMyListings([]);
      })
      .finally(() => {
        if (active) setListingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [ready, user]);

  if (!ready || !user) return <AccountSkeleton />;

  const userListings = listings.filter(
    (listing) => listing.sellerUserId === user.user_id,
  );
  const listingByRecordId = new Map(
    listings.map((listing) => [listing.listingId, listing]),
  );
  const phoneVerified = Boolean(user.phone_verified_at);
  const ratingCount = user.rating_count ?? 0;
  const ratingValue = Number(user.rating_avg ?? 0);
  const memberYear = user.created_at
    ? new Date(user.created_at).getFullYear().toString()
    : "—";
  const firstName = user.user_name.split(/\s+/).filter(Boolean)[0] ?? user.user_name;
  const primaryListing = userListings[0] ?? myListings[0];
  const tierTones: Record<string, MarketTone> = {
    new: "clay",
    verified: "teal",
    established: "gold",
    trusted: "gold",
  };
  const accountLabel = user.seller_tier
    ? `${titleCase(user.seller_tier)} seller`
    : user.roles.length > 0
      ? `${titleCase(user.roles[0])} account`
      : "Marketplace member";
  const accountTone: MarketTone = user.seller_tier
    ? (tierTones[user.seller_tier] ?? "gold")
    : "teal";
  const trustItems = [
    phoneVerified ? "Phone verified" : "Phone pending",
    user.user_email
      ? user.email_verified_at
        ? "Email verified"
        : "Email on file"
      : "Email missing",
  ];

  return (
    <>
      <PageIntro
        description="Your stall, your deals, and the quiet details that keep them moving."
        eyebrow="Your account"
        title={`Welcome back, ${firstName}.`}
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Account" }]} />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="overflow-hidden rounded-2xl border border-terracotta/20 bg-cream/85 shadow-market">
            <div className="flex flex-col gap-5 p-6 sm:p-8 lg:flex-row lg:items-start lg:justify-between">
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
                <Medallion
                  className="h-20 w-16"
                  glyph={primaryListing?.glyph ?? "collectible"}
                  patternId={`account-medallion-${user.user_id}`}
                  tone={primaryListing?.tone ?? "clay"}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="min-w-0 break-words font-display text-3xl leading-tight text-ink">
                      {user.user_name}
                    </h2>
                    <Badge tone={accountTone}>{accountLabel}</Badge>
                  </div>
                  <p className="mt-1.5 break-words text-sm text-ink-soft">
                    {[user.user_email, user.phone, user.location]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-3">
                    {ratingCount > 0 ? (
                      <StarRating
                        count={ratingCount}
                        rating={ratingValue.toFixed(1)}
                      />
                    ) : (
                      <p className="text-sm text-ink-soft">
                        New account · no reviews yet
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <Link
                className="btn-ghost shrink-0 self-start border border-terracotta/20 !px-4 !py-2 text-sm"
                href="/account/reviews"
              >
                View reviews <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="border-t border-terracotta/15 px-6 pb-6 pt-5 sm:px-8">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
                At a glance
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="listings" value={String(myListings.length || userListings.length)} />
                <Stat
                  label="rating"
                  value={ratingCount > 0 ? ratingValue.toFixed(1) : "—"}
                />
                <Stat label="reviews" value={String(ratingCount)} />
                <Stat label="member since" value={memberYear} />
              </div>
            </div>

            <div className="flex flex-col gap-2 border-t border-terracotta/15 bg-sand/30 px-6 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-8">
              <TrustStrip items={trustItems} />
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-gold/35 bg-navy p-6 text-parchment shadow-lantern sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">
              Next on your shelf
            </p>
            <h2 className="mt-2 font-display text-3xl leading-tight text-cream">
              {(myListings.length || userListings.length) > 0
                ? "Your stall is open."
                : "Your shelf is waiting."}
            </h2>
            <p className="mt-3 text-sm leading-7 text-sandstone/75">
              {(myListings.length || userListings.length) > 0
                ? `You have ${myListings.length || userListings.length} find${
                    (myListings.length || userListings.length) === 1 ? "" : "s"
                  } on the market. Keep an eye on messages and saved prices.`
                : "List your first find and give it a story. Buyers can browse before they verify, so your stall can go live today."}
            </p>
          </div>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <section className="flex flex-col">
            <h2 className="font-display text-3xl text-ink">Recent orders</h2>
            <div className="mt-4 flex flex-1 flex-col gap-3">
              {ordersLoading ? (
                <div className="h-24 animate-pulse rounded-2xl bg-terracotta/10" />
              ) : recentOrders.length > 0 ? (
                recentOrders.map((order) => {
                  const listing = listingByRecordId.get(order.listing);
                  return (
                    <Link
                      className="flex items-center gap-4 rounded-2xl border border-terracotta/15 bg-cream/80 p-4 transition hover:border-gold/60"
                      href="/orders"
                      key={order.order_id}
                    >
                      <Medallion
                        className="h-16 w-14"
                        glyph={listing?.glyph ?? "collectible"}
                        patternId={`account-order-${order.order_id}`}
                        tone={listing?.tone ?? "clay"}
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 font-display text-lg leading-tight text-ink sm:text-xl">
                          {listing?.title ?? `Order ${order.order_id}`}
                        </h3>
                        <p className="mt-0.5 text-xs text-ink-soft">
                          #{order.order_id} · {titleCase(order.status)} ·{" "}
                          {formatOrderDate(order.created_at)}
                        </p>
                      </div>
                      <PriceTag>{formatOrderPrice(order.price)}</PriceTag>
                    </Link>
                  );
                })
              ) : (
                <EmptyState
                  body="When you buy or sell something, the order and its progress will appear here."
                  className="flex flex-1 flex-col justify-center rounded-2xl"
                  title="No orders yet."
                />
              )}
            </div>
          </section>

          <section className="flex flex-col">
            <h2 className="font-display text-3xl text-ink">Your listings</h2>
            {listingsLoading ? (
              <div className="mt-4 h-24 animate-pulse rounded-2xl bg-terracotta/10" />
            ) : myListings.length > 0 ? (
              <div className="mt-4 flex flex-1 flex-col gap-3">
                {myListings.map((listing) => (
                  <Link
                    className="flex items-center gap-4 rounded-2xl border border-terracotta/15 bg-cream/80 p-4 transition hover:border-gold/60"
                    href={listing.slug ? `/listing/${listing.slug}` : "/account"}
                    key={listing.listing_id}
                  >
                    <Medallion
                      className="h-16 w-14"
                      glyph={(listing.glyph as Listing["glyph"]) || "collectible"}
                      patternId={`account-listing-${listing.listing_id}`}
                      tone={(listing.tone as MarketTone) || "clay"}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="line-clamp-2 font-display text-lg leading-tight text-ink sm:text-xl">
                          {listing.title}
                        </h3>
                        {listing.status !== "active" ? (
                          <Badge tone="clay">{titleCase(listing.status)}</Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-ink-soft">
                        {listing.views} views · {listing.saved} saves
                      </p>
                    </div>
                    <PriceTag>{formatOrderPrice(listing.price)}</PriceTag>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-4 flex flex-1 flex-col">
                <EmptyState
                  body="Your stall is ready when you are. Add a photo, tell the story, and set your price."
                  className="flex flex-1 flex-col justify-center rounded-2xl"
                  title="No listings yet."
                />
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

function AccountSkeleton() {
  return (
    <div className="page-measure py-16">
      <div className="h-4 w-32 animate-pulse rounded-full bg-terracotta/15" />
      <div className="mt-4 h-12 w-3/4 animate-pulse rounded-2xl bg-terracotta/10" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="h-64 animate-pulse rounded-2xl bg-terracotta/10" />
        <div className="h-64 animate-pulse rounded-2xl bg-terracotta/10" />
      </div>
    </div>
  );
}
