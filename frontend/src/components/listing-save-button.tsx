"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { Heart } from "@/components/icons";
import { apiFetch } from "@/lib/api";
import { LISTING_SAVED_EVENT, type ListingSavedDetail } from "@/lib/listing-events";

type ListingSaveButtonProps = {
  listingId: number;
  className?: string;
};

type SavedState = {
  saved: number;
  is_saved: boolean;
};

export function ListingSaveButton({ listingId, className = "" }: ListingSaveButtonProps) {
  const t = useTranslations("Ui.ListingSave");
  const router = useRouter();
  const { user, ready } = useAuth();
  const [isSaved, setIsSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;

    let active = true;
    apiFetch<SavedState>(`/listings/${listingId}/`)
      .then((result) => {
        if (active) setIsSaved(Boolean(result.is_saved));
      })
      .catch(() => {
        if (active) setIsSaved(false);
      });

    return () => {
      active = false;
    };
  }, [listingId, ready, user?.user_id]);

  const toggle = async () => {
    if (!ready) return;

    if (!user) {
      router.push("/login");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const result = await apiFetch<SavedState>(
        `/listings/${listingId}/${isSaved ? "unsave" : "save"}/`,
        { method: "POST" },
      );
      setIsSaved(result.is_saved);
      window.dispatchEvent(
        new CustomEvent<ListingSavedDetail>(LISTING_SAVED_EVENT, {
          detail: {
            listingId,
            saved: result.saved,
            isSaved: result.is_saved,
          },
        }),
      );
    } catch {
      setError(t("couldNotSave"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      <button
        aria-pressed={isSaved}
        className={`btn-ghost inline-flex w-full items-center justify-center gap-2 whitespace-nowrap border ${
          isSaved
            ? "!border-gold/70 !bg-gold/15 !text-brand"
            : "border-border"
        } disabled:opacity-60`}
        disabled={busy || !ready}
        onClick={toggle}
        type="button"
      >
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <Heart className={isSaved ? "fill-current" : ""} />
          {isSaved ? t("savedToYourFinds") : t("saveThisFind")}
        </span>
      </button>
      {error ? <p className="mt-2 text-xs font-semibold text-error">{error}</p> : null}
    </div>
  );
}
