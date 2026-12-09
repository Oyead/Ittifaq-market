import type { Metadata } from "next";
import Link from "next/link";

import { CartContent } from "@/components/cart-content";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Breadcrumbs } from "@/components/ui";
import { getListings } from "@/lib/marketplace";
import type { CartListing } from "@/lib/cart";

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
  const listings: CartListing[] = allListings.map((listing) => ({
    id: listing.id,
    title: listing.title,
    category: listing.category,
    priceValue: listing.priceValue,
    location: listing.location,
    condition: listing.condition,
    glyph: listing.glyph,
    tone: listing.tone,
    sellerId: listing.sellerId,
  }));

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
        <CartContent addId={params.add} listings={listings} />
      </div>
    </MarketShell>
  );
}

export const instant = false;
