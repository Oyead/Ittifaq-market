"use client";

import {Link, useRouter} from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ListingCard } from "@/components/listing-card";
import { LoadingScreen } from "@/components/loading-screen";
import { MarketShell, PageIntro } from "@/components/market-shell";
import { Breadcrumbs, EmptyState } from "@/components/ui";
import { getFavoriteListings, type FavoriteListing } from "@/lib/favorites";
import {
  LISTING_SAVED_EVENT,
  type ListingSavedDetail,
} from "@/lib/listing-events";

export function FavoritesContent() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Ui.Favorites");
  const tCommon = useTranslations("Common");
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

    getFavoriteListings(locale)
      .then((items) => {
        if (!active) return;
        setSavedListings(items);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : t("loadError"),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user, locale]);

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

      getFavoriteListings(locale)
        .then(setSavedListings)
        .catch(() => {
          // The next visit will reconcile the saved list.
        });
    };

    window.addEventListener(LISTING_SAVED_EVENT, onSaved);
    return () => window.removeEventListener(LISTING_SAVED_EVENT, onSaved);
  }, [locale]);

  if (!ready || !user) {
    return (
      <MarketShell>
        <LoadingScreen message={t("opening")} />
      </MarketShell>
    );
  }

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-primary" href="/browse">
            {t("findMore")}
          </Link>
        }
        description={t("pageDescription")}
        eyebrow={t("pageEyebrow")}
        title={t("pageTitle")}
      >
        <Breadcrumbs items={[{ label: tCommon("home"), href: "/" }, { label: tCommon("savedFinds") }]} />
      </PageIntro>

      <div className="page-measure pb-16">

        {error ? (
          <p className="mt-6 rounded-2xl border border-ruby/30 bg-error/5 p-4 text-sm font-semibold text-ruby">
            {error}
          </p>
        ) : loading ? (
          <LoadingScreen compact message={t("gather")} />
        ) : savedListings.length > 0 ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {savedListings.map((listing) => (
              <ListingCard
                badge={listing.badge}
                category={listing.category}
                glyph={listing.glyph}
                href={`/listing/${listing.id}`}
                image={listing.images?.[0]}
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
                  {t("emptyActionFind")}
                </Link>
              }
              body={t("emptyBodyTap")}
              title={t("emptyTitleSaved")}
            />
          </div>
        )}

        {savedListings.length > 0 ? (
          <div className="mt-12 rounded-2xl border border-gold/25 bg-gold/10 p-6 text-sm leading-7 text-ink-soft">
            <p className="font-bold text-ink">{t("noteTitleDetailed")}</p>
            <p className="mt-1">
              {t("noteBodyDetailed")}
            </p>
          </div>
        ) : null}
      </div>
    </MarketShell>
  );
}
