"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Star } from "@/components/icons";
import { createReview, type ApiReview } from "@/lib/reviews";

const RATINGS = [1, 2, 3, 4, 5];

export function ReviewForm({
  orderId,
  orderLabel,
  onCreated,
}: {
  orderId: number;
  orderLabel: string;
  onCreated: (review: ApiReview) => void;
}) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = useTranslations("Ui.Reviews");
  const tUiCommon = useTranslations("Ui.Common");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const review = await createReview({ order: orderId, rating, body });
      onCreated(review);
      setBody("");
      setRating(5);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("saveError"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        className="btn-secondary min-h-0 px-4 py-2 text-sm"
        onClick={() => setOpen(true)}
        type="button"
      >
        {t("writeReview")}
      </button>
    );
  }

  return (
    <form
      className="mt-4 rounded-2xl border border-border bg-cream/70 p-4"
      onSubmit={handleSubmit}
    >
      <p className="text-sm font-semibold text-ink">{orderLabel}</p>
      <div className="mt-3 flex items-center gap-1.5">
        <span className="me-1 text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
          {t("rating")}
        </span>
        {RATINGS.map((value) => (
          <button
            aria-label={t("starAria", { count: value })}
            aria-pressed={value === rating}
            className={`rounded-xl p-1 transition ${
              value <= rating
                ? "fill-current text-gold"
                : "fill-none text-ink-soft/35 hover:text-gold/60"
            }`}
            key={value}
            onClick={() => setRating(value)}
            type="button"
          >
            <Star className="h-5 w-5" />
          </button>
        ))}
      </div>
      <label className="mt-3 block">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-ink-soft">
          {t("yourReview")}
        </span>
        <textarea
          className="mt-1.5 w-full rounded-xl border border-border bg-cream px-3 py-2 text-sm text-ink outline-none transition focus:border-gold/70"
          maxLength={2000}
          minLength={4}
          onChange={(event) => setBody(event.target.value)}
          placeholder={t("reviewPlaceholderDetailed")}
          required
          rows={3}
          value={body}
        />
      </label>
      {error ? <p className="mt-2 text-sm font-semibold text-ruby">{error}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          className="btn-primary min-h-0 px-4 py-2 text-sm"
          disabled={submitting}
          type="submit"
        >
          {submitting ? tUiCommon("saving") : t("postReview")}
        </button>
        <button
          className="btn-ghost min-h-0 px-4 py-2 text-sm"
          onClick={() => setOpen(false)}
          type="button"
        >
          {tUiCommon("cancel")}
        </button>
      </div>
    </form>
  );
}
