import type { Metadata } from "next";
import Link from "next/link";

import { ListingCard } from "@/components/listing-card";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, SectionHeading } from "@/components/ui";
import { getListings } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Saved finds",
  description: "The pieces you have tucked away for another look.",
};

export default async function FavoritesPage() {
  const savedListings = (await getListings()).slice(0, 6);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-primary" href="/browse">
            Find more
          </Link>
        }
        description="A quiet shelf for the things you want to think about. Saved finds stay here until you remove them or they find another home."
        eyebrow="Your shelf"
        title="Saved finds."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Saved finds" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone="gold">6 saved</Badge>
            <Badge tone="teal">3 price drops</Badge>
            <Badge tone="clay">2 near you</Badge>
          </div>
          <button className="btn-ghost border border-terracotta/20 !px-4 !py-2 text-sm" type="button">
            Manage saved finds
          </button>
        </div>

        <SectionHeading
          className="mt-10"
          description="Prices and availability can change. We will let you know when something on this shelf moves."
          eyebrow="Tucked away"
          title="Things worth another look"
        />

        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {savedListings.map((listing) => (
            <ListingCard
              badge={listing.badge}
              category={listing.category}
              glyph={listing.glyph}
              href={`/listing/${listing.id}`}
              key={listing.id}
              location={listing.location}
              note={listing.note}
              patternId={`saved-${listing.id}`}
              price={listing.price}
              title={listing.title}
              tone={listing.tone}
            />
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-gold/25 bg-gold/10 p-6 text-sm leading-7 text-ink-soft">
          <p className="font-bold text-ink">A note on saved finds</p>
          <p className="mt-1">
            Saving an item does not reserve it. If you are ready, message the seller or check out before someone else takes it home.
          </p>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
