"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { apiFetch } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import {
  LISTING_SAVED_EVENT,
  type ListingSavedDetail,
} from "@/lib/listing-events";

type ListingStatsProps = {
  listingId: number;
  initialViews: number;
  initialSaved: number;
  posted: string;
};

type ViewResult = {
  views: number;
};

export function ListingStats({
  listingId,
  initialViews,
  initialSaved,
  posted,
}: ListingStatsProps) {
  const locale = useLocale();
  const t = useTranslations("Ui.ListingStats");
  const [views, setViews] = useState(initialViews);
  const [saved, setSaved] = useState(initialSaved);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const key = `ittifaq:viewed:${listingId}`;
    if (window.sessionStorage.getItem(key)) return;

    window.sessionStorage.setItem(key, "1");

    apiFetch<ViewResult>(`/listings/${listingId}/view/`, { method: "POST" })
      .then((result) => {
        if (mountedRef.current) setViews(result.views);
      })
      .catch(() => {
        // A failed view ping should never interrupt the page.
      });
  }, [listingId]);

  useEffect(() => {
    const onSaved = (event: Event) => {
      const detail = (event as CustomEvent<ListingSavedDetail>).detail;
      if (detail?.listingId === listingId) {
        setSaved(detail.saved);
      }
    };

    window.addEventListener(LISTING_SAVED_EVENT, onSaved);
    return () => window.removeEventListener(LISTING_SAVED_EVENT, onSaved);
  }, [listingId]);

  return (
    <dl className="mt-5 grid grid-cols-3 divide-x divide-border overflow-hidden rounded-xl border border-border bg-sand/35">
      <StatCell label={t("views")} value={formatNumber(views, locale)} />
      <StatCell label={t("saved")} value={formatNumber(saved, locale)} />
      <StatCell label={t("posted")} value={posted} />
    </dl>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-2 py-3 text-center">
      <dd className="font-display text-lg leading-tight tabular-nums text-ink sm:text-xl">{value}</dd>
      <dt className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ink-soft">
        {label}
      </dt>
    </div>
  );
}
