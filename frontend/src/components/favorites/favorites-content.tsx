"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ListingCard } from "@/components/listing-card";
import { MarketShell, PageIntro } from "@/components/market-shell";
import { Breadcrumbs, EmptyState, SectionHeading } from "@/components/ui";
import { getFavoriteListings, type FavoriteListing } from "@/lib/favorites";
import {
  LISTING_SAVED_EVENT,
  type ListingSavedDetail,
} from "@/lib/listing-events";

export function FavoritesContent() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [savedListings, setSavedListings] = useState<FavoriteListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  useEffect(() => {
    if (!ready || !user) return;

    let active = true;

    getFavoriteListings()
      .then((items) => {
        if (!active) return;
        setSavedListings(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load your saved finds.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user]);

  useEffect(() => {
    const onSaved = (event: Event) => {
      const detail = (event as CustomEvent<ListingSavedDetail>).detail;
      if (!detail) return;

      if (!detail.isSaved) {
        setSavedListings((current) =>
          current.filter((listing) => listing.listingId !== detail.listingId),
        );
        return;
      }

      getFavoriteListings()
        .then(setSavedListings)
        .catch(() => {
          // The next visit will reconcile the saved list.
        });
    };

    window.addEventListener(LISTING_SAVED_EVENT, onSaved);
    return () => window.removeEventListener(LISTING_SAVED_EVENT, onSaved);
  }, []);

  if (!ready || !user) {
    return (
      <MarketShell>
        <div className="page-measure py-16">
          <div className="h-40 animate-pulse rounded-2xl bg-brand/10" />
        </div>
      </MarketShell>
    );
  }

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


        {error ? (
          <p className="mt-6 rounded-2xl border border-ruby/30 bg-error/5 p-4 text-sm font-semibold text-ruby">
            {error}
          </p>
        ) : loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            <div className="h-72 animate-pulse rounded-2xl bg-brand/10" />
            <div className="h-72 animate-pulse rounded-2xl bg-brand/10" />
            <div className="h-72 animate-pulse rounded-2xl bg-brand/10" />
          </div>
        ) : savedListings.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {savedListings.map((listing) => (
              <ListingCard
                badge={listing.badge}
                category={listing.category}
                glyph={listing.glyph}
                href={`/listing/${listing.id}`}
                key={listing.listingId}
                location={listing.location}
                note={listing.note}
                patternId={`saved-${listing.listingId}`}
                price={listing.price}
                title={listing.title}
                tone={listing.tone}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <EmptyState
              action={
                <Link className="btn-primary" href="/browse">
                  Find something to save
                </Link>
              }
              body="Tap the heart on any listing and it will wait for you here."
              title="Nothing saved yet."
            />
          </div>
        )}

        {savedListings.length > 0 ? (
          <div className="mt-12 rounded-2xl border border-gold/25 bg-gold/10 p-6 text-sm leading-7 text-ink-soft">
            <p className="font-bold text-ink">A note on saved finds</p>
            <p className="mt-1">
              Saving an item does not reserve it. If you are ready, message the seller or check out before someone else takes it home.
            </p>
          </div>
        ) : null}
      </div>
    </MarketShell>
  );
}
