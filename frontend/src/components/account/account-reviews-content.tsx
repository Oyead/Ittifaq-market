"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ReviewForm } from "@/components/account/review-form";
import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import {
  EmptyState,
  PriceTag,
  StarRating,
  Stat,
  TrustStrip,
} from "@/components/ui";
import { getMyOrders, type ApiOrder } from "@/lib/orders";
import {
  formatReviewDate,
  getLeftReviews,
  getReceivedReviews,
  getReviewSummary,
  replyToReview,
  type ApiReview,
  type ReviewSummary,
} from "@/lib/reviews";

type Tab = "received" | "left";

function formatOrderDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en-AE", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatOrderPrice(value: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "AED —";
  return `AED ${amount.toLocaleString("en-US", {
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  })}`;
}

export function AccountReviewsContent() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [tab, setTab] = useState<Tab>("received");
  const [received, setReceived] = useState<ApiReview[]>([]);
  const [left, setLeft] = useState<ApiReview[]>([]);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  useEffect(() => {
    if (!ready || !user) return;

    let active = true;

    Promise.all([
      getReceivedReviews(),
      getLeftReviews(),
      getMyOrders(100),
      getReviewSummary(),
    ])
      .then(([nextReceived, nextLeft, nextOrders, nextSummary]) => {
        if (!active) return;
        setReceived(nextReceived);
        setLeft(nextLeft);
        setOrders(nextOrders);
        setSummary(nextSummary);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load your reviews.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user]);

  if (!ready || !user) return <ReviewsSkeleton />;

  const ratingCount = summary?.count ?? user.rating_count ?? 0;
  const ratingValue =
    ratingCount > 0 ? (summary?.average ?? Number(user.rating_avg ?? 0).toFixed(2)) : "—";
  const positiveRatio = summary?.positive_ratio ?? 0;
  const reviewedOrderIds = new Set(left.map((review) => review.order_id));
  const pendingOrders = orders.filter(
    (order) => order.status === "completed" && !reviewedOrderIds.has(order.order_id),
  );

  function handleReviewCreated(review: ApiReview) {
    setLeft((current) => [review, ...current]);
  }

  function handleReplyUpdated(review: ApiReview) {
    setReceived((current) =>
      current.map((item) => (item.review_id === review.review_id ? review : item)),
    );
  }

  return (
    <div className="page-measure pb-16">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="average rating" value={ratingCount > 0 ? ratingValue : "—"} />
        <Stat label="reviews received" value={String(ratingCount)} />
        <Stat
          label="would buy again"
          value={ratingCount > 0 ? `${positiveRatio}%` : "—"}
        />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist">
          {(
            [
              ["received", "Received"],
              ["left", "Left by you"],
            ] as const
          ).map(([value, label]) => (
            <button
              aria-selected={tab === value}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                tab === value
                  ? "border-gold/70 bg-gold/20 text-ink"
                  : "border-terracotta/20 bg-cream/60 text-ink-soft hover:border-gold/50"
              }`}
              key={value}
              onClick={() => setTab(value)}
              role="tab"
              type="button"
            >
              {label}
              {value === "received" && ratingCount > 0 ? ` (${ratingCount})` : ""}
            </button>
          ))}
        </div>
        <TrustStrip items={["Verified purchases", "Seller replies", "No anonymous reviews"]} />
      </div>

      {error ? (
        <p className="mt-6 rounded-2xl border border-ruby/30 bg-ruby/5 p-4 text-sm font-semibold text-ruby">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="mt-6 space-y-4">
          <div className="h-32 animate-pulse rounded-2xl bg-terracotta/10" />
          <div className="h-32 animate-pulse rounded-2xl bg-terracotta/10" />
        </div>
      ) : tab === "received" ? (
        <section className="mt-6 grid gap-5 lg:grid-cols-2" role="tabpanel">
          {received.length > 0 ? (
            received.map((review) => (
              <ReviewCard
                key={review.review_id}
                review={review}
                role="seller"
                onReplyUpdated={handleReplyUpdated}
              />
            ))
          ) : (
            <EmptyState
              body="When buyers complete an order and review their purchase, their words will appear here."
              className="lg:col-span-2"
              title="No reviews yet."
            />
          )}
        </section>
      ) : (
        <section className="mt-6 space-y-6" role="tabpanel">
          {pendingOrders.length > 0 ? (
            <div>
              <h2 className="font-display text-2xl text-ink">Orders awaiting your review</h2>
              <div className="mt-3 space-y-3">
                {pendingOrders.map((order) => (
                  <div
                    className="rounded-2xl border border-terracotta/15 bg-cream/70 p-4"
                    key={order.order_id}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          Order #{order.order_id}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-soft">
                          {formatOrderDate(order.created_at)}
                        </p>
                      </div>
                      <PriceTag>{formatOrderPrice(order.price)}</PriceTag>
                    </div>
                    <ReviewForm
                      onCreated={handleReviewCreated}
                      orderId={order.order_id}
                      orderLabel={`Review order #${order.order_id}`}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <h2 className="font-display text-2xl text-ink">Reviews you left</h2>
            <div className="mt-3 grid gap-5 lg:grid-cols-2">
              {left.length > 0 ? (
                left.map((review) => (
                  <ReviewCard key={review.review_id} review={review} role="buyer" />
                ))
              ) : (
                <EmptyState
                  body="Reviews can only be left after a completed order. Once you review a purchase, it will appear here."
                  className="lg:col-span-2"
                  title="You have not reviewed anything yet."
                />
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function ReviewCard({
  review,
  role,
  onReplyUpdated,
}: {
  review: ApiReview;
  role: "seller" | "buyer";
  onReplyUpdated?: (review: ApiReview) => void;
}) {
  return (
    <article className="rounded-2xl border border-terracotta/20 bg-cream/85 p-6 shadow-market">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <StarRating rating={`${review.rating}.0`} />
          <h3 className="mt-2 min-w-0 break-words font-display text-2xl leading-tight text-ink">
            {review.listing_title}
          </h3>
          <p className="mt-1 text-xs text-ink-soft">
            {role === "seller" ? `From ${review.buyer_name}` : `To ${review.seller_name}`}
            {" · "}
            {formatReviewDate(review.created_at)}
          </p>
        </div>
        <Link
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-terracotta"
          href={`/listing/${review.listing_slug ?? review.listing_id}`}
        >
          View find <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <p className="mt-4 text-sm leading-7 text-ink-soft">“{review.body}”</p>
      {review.reply ? (
        <div className="mt-4 rounded-2xl border border-gold/20 bg-gold/10 p-4 text-sm leading-6 text-ink-soft">
          <p className="font-bold text-ink">Your reply</p>
          <p className="mt-1">{review.reply}</p>
        </div>
      ) : role === "seller" && onReplyUpdated ? (
        <ReplyForm review={review} onUpdated={onReplyUpdated} />
      ) : null}
    </article>
  );
}

function ReplyForm({
  review,
  onUpdated,
}: {
  review: ApiReview;
  onUpdated: (review: ApiReview) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const updated = await replyToReview(review.review_id, reply);
      onUpdated(updated);
      setReply("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not post your reply.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        className="mt-4 text-sm font-bold text-terracotta"
        onClick={() => setOpen(true)}
        type="button"
      >
        Reply to this review
      </button>
    );
  }

  return (
    <form className="mt-4" onSubmit={handleSubmit}>
      <textarea
        className="w-full rounded-xl border border-terracotta/20 bg-cream px-3 py-2 text-sm text-ink outline-none transition focus:border-gold/70"
        maxLength={2000}
        minLength={1}
        onChange={(event) => setReply(event.target.value)}
        placeholder="Thank the buyer or add a little context."
        required
        rows={2}
        value={reply}
      />
      {error ? <p className="mt-2 text-sm font-semibold text-ruby">{error}</p> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          className="btn-primary min-h-0 px-4 py-2 text-sm"
          disabled={submitting}
          type="submit"
        >
          {submitting ? "Saving..." : "Post reply"}
        </button>
        <button
          className="btn-ghost min-h-0 px-4 py-2 text-sm"
          onClick={() => setOpen(false)}
          type="button"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function ReviewsSkeleton() {
  return (
    <div className="page-measure py-16">
      <div className="h-4 w-32 animate-pulse rounded-full bg-terracotta/15" />
      <div className="mt-4 h-12 w-3/4 animate-pulse rounded-2xl bg-terracotta/10" />
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-2xl bg-terracotta/10" />
        <div className="h-24 animate-pulse rounded-2xl bg-terracotta/10" />
        <div className="h-24 animate-pulse rounded-2xl bg-terracotta/10" />
      </div>
    </div>
  );
}
