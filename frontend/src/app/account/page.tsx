import type { Metadata } from "next";
import Link from "next/link";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, Medallion, PriceTag, StarRating, Stat, TrustStrip } from "@/components/ui";
import { getListings, getSeller, orders, sellers } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Your account",
  description: "Your stall, orders, saved finds, and reputation in one place.",
};

const accountLinks = [
  { title: "Orders & pickups", body: "Track deliveries and completed deals.", href: "/orders" },
  { title: "Saved finds", body: "The pieces you are still thinking about.", href: "/favorites" },
  { title: "Messages", body: "Every seller conversation, saved.", href: "/messages" },
  { title: "Reviews", body: "Words you have left and received.", href: "/reviews" },
  { title: "Notifications", body: "Price drops, replies, and order updates.", href: "/notifications" },
  { title: "Help & safety", body: "Answers and the trust guide.", href: "/help" },
];

export default async function AccountPage() {
  const allListings = await getListings();
  const listingById = new Map(allListings.map((listing) => [listing.id, listing]));
  const user = getSeller("layla-al-nuaimi") ?? sellers[0];
  const activeOrders = orders.slice(0, 2);
  const myListings = allListings.filter((listing) => listing.sellerId === user.id).slice(0, 3);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href="/sell">
              List a new find
            </Link>
            <SignOutButton className="btn-secondary" />
          </>
        }
        description="Your stall, your deals, and the quiet details that keep them moving."
        eyebrow="Good evening"
        title={`Welcome back, ${user.name.split(" ")[0]}.`}
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Account" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="arch-card-sm border border-terracotta/20 bg-cream/85 p-6 shadow-market sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Medallion className="h-24 w-20" glyph={user.glyph} patternId="account-medallion" tone={user.tone} />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-3xl text-ink">{user.shop}</h2>
                  <Badge tone="teal">Phone verified</Badge>
                </div>
                <p className="mt-1 text-sm text-ink-soft">{user.name} · {user.location}</p>
                <StarRating className="mt-2" count={user.reviewCount} rating={user.rating} />
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="active finds" value="3" />
              <Stat label="orders" value="4" />
              <Stat label="saved" value="6" />
              <Stat label="unread" value="3" />
            </div>
            <div className="mt-5">
              <TrustStrip items={["Phone verified", "Good standing", "Fast replies"]} />
            </div>
          </div>

          <div className="arch-card-sm relative overflow-hidden border border-gold/35 bg-navy p-6 text-parchment shadow-lantern sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Next on your shelf</p>
            <h2 className="mt-2 font-display text-3xl leading-tight text-cream">A quiet nudge to finish the deal.</h2>
            <p className="mt-3 text-sm leading-7 text-sandstone/75">
              You have one order in transit and a saved find with a recent price drop. The market is still warm.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link className="btn-primary !px-4 !py-2.5 text-sm" href="/orders">
                Track orders
              </Link>
              <Link className="btn-ghost border border-gold/30 !px-4 !py-2.5 text-sm text-sandstone hover:bg-white/5 hover:text-gold" href="/favorites">
                See saved finds
              </Link>
            </div>
          </div>
        </div>

        <section className="mt-12">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">Your stall</p>
              <h2 className="mt-1 font-display text-4xl text-ink">A short walk around your account.</h2>
            </div>
            <Link className="hidden text-sm font-bold text-terracotta sm:inline-flex" href="/sell">
              Manage listings →
            </Link>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accountLinks.map((link) => (
              <Link
                className="group rounded-2xl border border-terracotta/20 bg-cream/80 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-market"
                href={link.href}
                key={link.href}
              >
                <h3 className="font-display text-2xl text-ink transition group-hover:text-terracotta">{link.title}</h3>
                <p className="mt-1 text-sm leading-6 text-ink-soft">{link.body}</p>
                <span className="mt-3 inline-flex text-sm font-bold text-terracotta">Open →</span>
              </Link>
            ))}
          </div>
        </section>

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <section>
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-3xl text-ink">Recent orders</h2>
              <Link className="text-sm font-bold text-terracotta" href="/orders">
                All orders →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {activeOrders.map((order) => {
                const listing = listingById.get(order.listingId);
                if (!listing) return null;
                return (
                  <Link
                    className="flex items-center gap-4 rounded-2xl border border-terracotta/15 bg-cream/80 p-4 transition hover:border-gold/60"
                    href="/orders"
                    key={order.id}
                  >
                    <Medallion className="h-16 w-14" glyph={listing.glyph} patternId={`account-order-${order.id}`} tone={listing.tone} />
                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 font-display text-lg leading-tight text-ink sm:text-xl">{listing.title}</h3>
                      <p className="mt-0.5 text-xs text-ink-soft">{order.id} · {order.status}</p>
                    </div>
                    <PriceTag>{order.total}</PriceTag>
                  </Link>
                );
              })}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-3xl text-ink">Your listings</h2>
              <Link className="text-sm font-bold text-terracotta" href="/sell">
                New listing →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {myListings.map((listing) => (
                <Link
                  className="flex items-center gap-4 rounded-2xl border border-terracotta/15 bg-cream/80 p-4 transition hover:border-gold/60"
                  href={`/listing/${listing.id}`}
                  key={listing.id}
                >
                  <Medallion className="h-16 w-14" glyph={listing.glyph} patternId={`account-listing-${listing.id}`} tone={listing.tone} />
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 font-display text-lg leading-tight text-ink sm:text-xl">{listing.title}</h3>
                    <p className="mt-0.5 text-xs text-ink-soft">{listing.views} views · {listing.saved} saves</p>
                  </div>
                  <PriceTag>{listing.price}</PriceTag>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
