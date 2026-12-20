"use client";

import {Link, useRouter} from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { ReviewForm } from "@/components/account/review-form";
import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import { LoadingScreen } from "@/components/loading-screen";
import {
  EmptyState,
  PriceTag,
  StarRating,
  Stat,
} from "@/components/ui";
import { formatDate, formatPrice } from "@/lib/format";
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

export function AccountReviewsContent() {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Common");
  const tReviews = useTranslations("Ui.Reviews");
  const tUiCommon = useTranslations("Ui.Common");
  const formatOrderDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return t("recently");
    return formatDate(date, locale, { day: "numeric", month: "short" });
  };
  const formatOrderPrice = (value: string) => formatPrice(value, locale);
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
        setError(err instanceof Error ? err.message : tReviews("loadError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user]);

  if (!ready || !user) return <LoadingScreen message={tReviews("opening")} />;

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
        <Stat label={tReviews("statAverageRating")} value={ratingCount > 0 ? ratingValue : "—"} />
        <Stat label={tReviews("statReviewsReceived")} value={String(ratingCount)} />
        <Stat
          label={tReviews("statWouldBuyAgain")}
          value={ratingCount > 0 ? `${positiveRatio}%` : "—"}
        />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist">
          {(
            [
              ["received", tReviews("received")],
              ["left", tReviews("leftByYou")],
            ] as const
          ).map(([value, label]) => (
            <button
              aria-selected={tab === value}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                tab === value
                  ? "border-gold/70 bg-gold/20 text-ink"
                  : "border-border bg-cream/60 text-ink-soft hover:border-gold/50"
              }`}
              key={value}
              onClick={() => setTab(value)}
              role="tab"
              type="button"
            >
              {label}
              {value === "received" && ratingCount > 0 ? ` ${tReviews("reviewCount", { count: ratingCount })}` : ""}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="mt-6 rounded-2xl border border-ruby/30 bg-error/5 p-4 text-sm font-semibold text-ruby">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="mt-6 space-y-4">
          <div className="h-32 animate-pulse rounded-2xl bg-brand/10" />
          <div className="h-32 animate-pulse rounded-2xl bg-brand/10" />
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
              body={tReviews("emptyReceivedBodyDetailed")}
              className="lg:col-span-2"
              title={tReviews("emptyReceivedTitle")}
            />
          )}
        </section>
      ) : (
        <section className="mt-6 space-y-6" role="tabpanel">
          {pendingOrders.length > 0 ? (
            <div>
              <h2 className="font-display text-2xl text-ink">{tReviews("ordersAwaiting")}</h2>
              <div className="mt-3 space-y-3">
                {pendingOrders.map((order) => (
                  <div
                    className="rounded-2xl border border-border bg-cream/70 p-4"
                    key={order.order_id}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {tReviews("orderNumber", { id: order.order_id })}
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
                      orderLabel={tReviews("reviewOrder", { id: order.order_id })}
                    />
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <div className="mt-3 grid gap-5 lg:grid-cols-2">
              {left.length > 0 ? (
                left.map((review) => (
                  <ReviewCard key={review.review_id} review={review} role="buyer" />
                ))
              ) : (
                <EmptyState
                  body={tReviews("emptyLeftBodyDetailed")}
                  className="lg:col-span-2"
                  title={tReviews("emptyLeftTitleDetailed")}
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
  const locale = useLocale();
  const tReviews = useTranslations("Ui.Reviews");
  return (
    <article className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <StarRating rating={`${review.rating}.0`} />
          <h3 className="mt-2 min-w-0 break-words font-display text-2xl leading-tight text-ink">
            {review.listing_title}
          </h3>
          <p className="mt-1 text-xs text-ink-soft">
            {role === "seller" ? `${tReviews("from")} ${review.buyer_name}` : `${tReviews("to")} ${review.seller_name}`}
            {" · "}
            {formatReviewDate(review.created_at, locale)}
          </p>
        </div>
        <Link
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-brand"
          href={`/listing/${review.listing_slug ?? review.listing_id}`}
        >
          {tReviews("viewFind")} <ArrowRight />
        </Link>
      </div>
      <p className="mt-4 text-sm leading-7 text-ink-soft">“{review.body}”</p>
      {review.reply ? (
        <div className="mt-4 rounded-2xl border border-gold/20 bg-gold/10 p-4 text-sm leading-6 text-ink-soft">
          <p className="font-bold text-ink">{tReviews("yourReply")}</p>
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
  const tReviews = useTranslations("Ui.Reviews");
  const tUiCommon = useTranslations("Ui.Common");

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
      setError(err instanceof Error ? err.message : tReviews("replyError"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        className="mt-4 text-sm font-bold text-brand"
        onClick={() => setOpen(true)}
        type="button"
      >
        {tReviews("replyToThisReview")}
      </button>
    );
  }

  return (
    <form className="mt-4" onSubmit={handleSubmit}>
      <textarea
        className="w-full rounded-xl border border-border bg-cream px-3 py-2 text-sm text-ink outline-none transition focus:border-gold/70"
        maxLength={2000}
        minLength={1}
        onChange={(event) => setReply(event.target.value)}
        placeholder={tReviews("replyPrompt")}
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
          {submitting ? tReviews("saving") : tReviews("postReply")}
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

