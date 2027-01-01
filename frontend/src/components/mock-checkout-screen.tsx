"use client";

import {useLocale, useTranslations} from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { LoadingScreen } from "@/components/loading-screen";
import { getOrder, getPayment, sendMockWebhook, type Order, type Payment } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";

type MethodTab = "card" | "wallet" | "instapay" | "fawry";
type OrderPaymentPair = { orderId: number; paymentId: number };
type OrderPaymentState = { order: Order; payment: Payment };

const tabIds: MethodTab[] = ["card", "wallet", "instapay", "fawry"];

function methodToTab(method: Payment["method"] | null | undefined): MethodTab {
  if (method === "card") return "card";
  if (method === "wallet") return "wallet";
  if (method === "bank_transfer") return "instapay";
  if (method === "cash") return "fawry";
  return "card";
}

function statusLabel(status: string) {
  return status.replace(/_/g, " ");
}

export function MockCheckoutScreen({
  pairs,
  listingId,
}: {
  pairs: OrderPaymentPair[];
  listingId?: string;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Ui.MockCheckout");
  const tt = useTranslations("Ui.MockCheckout.tabs");
  const { user, ready } = useAuth();
  const [states, setStates] = useState<OrderPaymentState[]>([]);
  const [tab, setTab] = useState<MethodTab>("card");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<"success" | "failure" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const primary = pairs[0];
  const order = states[0]?.order ?? null;
  const payment = states[0]?.payment ?? null;
  const totalAmount = states.reduce((sum, state) => sum + Number(state.payment.price), 0);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      const next = `/mock-checkout/${primary.orderId}?payment=${primary.paymentId}&orders=${encodeURIComponent(JSON.stringify(pairs))}${listingId ? `&listing=${encodeURIComponent(listingId)}` : ""}`;
      router.replace(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    let active = true;
    Promise.all(
      pairs.map(async (pair) => ({
        order: await getOrder(pair.orderId),
        payment: await getPayment(pair.paymentId),
      })),
    )
      .then((nextStates) => {
        if (!active) return;
        setStates(nextStates);
        setTab(methodToTab(nextStates[0]?.payment.method));
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : t("loadError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pairs, primary.orderId, primary.paymentId, listingId, ready, router, user, t]);

  const reference = useMemo(() => {
    const base = `${primary.orderId}${primary.paymentId}`.padStart(10, "7").slice(-10);
    return `${base.slice(0, 4)} ${base.slice(4, 7)} ${base.slice(7)}`;
  }, [primary.orderId, primary.paymentId]);

  async function simulate(result: "success" | "failure") {
    setSubmitting(result);
    setError(null);
    try {
      const responses = await Promise.all(
        pairs.map((pair) =>
          sendMockWebhook({
            order_id: pair.orderId,
            payment_id: pair.paymentId,
            result,
            provider_ref:
              result === "success"
                ? `mock-paid-${pair.orderId}-${pair.paymentId}`
                : `mock-failed-${pair.orderId}-${pair.paymentId}`,
          }),
        ),
      );
      setStates(responses.map((response) => ({ order: response.order, payment: response.payment })));
      if (result === "success") {
        const query = new URLSearchParams({
          order: String(primary.orderId),
          payment: String(primary.paymentId),
          orders: JSON.stringify(pairs),
        });
        if (listingId) query.set("listing", listingId);
        router.push(`/checkout/confirmation?${query.toString()}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("simulateError"));
    } finally {
      setSubmitting(null);
    }
  }

  if (loading) {
    return <LoadingScreen compact message={t("opening")} />;
  }

  if (error && states.length === 0) {
    return <div className="rounded-2xl border border-ruby/30 bg-ruby/5 p-8 text-sm text-ruby">{error}</div>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{t("localMockProvider")}</p>
            <h2 className="mt-2 font-display text-3xl text-ink">{t("chooseFlow")}</h2>
          </div>
          <span className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-bold text-ink">
            {t("noRealCharge")}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {tabIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                tab === id
                  ? "border-gold/70 bg-gold/20 text-ink"
                  : "border-border bg-cream/60 text-ink-soft hover:border-gold/50 hover:text-ink"
              }`}
            >
              {tt(id)}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-white/60 p-5">
          {tab === "card" ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">{t("cardBody")}</p>
              <label className="block">
                <span className="field-label">{t("cardNumber")}</span>
                <input className="input-market" defaultValue="5123 4567 8901 2346" readOnly />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">{t("expiry")}</span>
                  <input className="input-market" defaultValue="12/29" readOnly />
                </label>
                <label className="block">
                  <span className="field-label">{t("cvc")}</span>
                  <input className="input-market" defaultValue="123" readOnly />
                </label>
              </div>
            </div>
          ) : null}

          {tab === "wallet" ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">{t("walletBody")}</p>
              <label className="block">
                <span className="field-label">{t("walletPhone")}</span>
                <input className="input-market" defaultValue="+20 10 1234 5678" readOnly />
              </label>
              <p className="rounded-xl border border-border bg-cream/70 p-4 text-sm text-ink-soft">
                {t("walletNote")}
              </p>
            </div>
          ) : null}

          {tab === "instapay" ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">{t("instapayBody")}</p>
              <div className="grid gap-4 sm:grid-cols-[180px_1fr] sm:items-center">
                <div className="grid aspect-square place-items-center rounded-2xl border border-border bg-[linear-gradient(45deg,#2f2a24_25%,transparent_25%,transparent_75%,#2f2a24_75%),linear-gradient(45deg,#2f2a24_25%,transparent_25%,transparent_75%,#2f2a24_75%)] bg-[length:24px_24px] bg-[position:0_0,12px_12px] p-4">
                  <div className="rounded-xl bg-cream/95 px-3 py-2 text-center text-xs font-bold text-ink">{t("mockQr")}</div>
                </div>
                <div className="space-y-2 text-sm text-ink-soft">
                  <p><span className="font-semibold text-ink">{t("payTo")}</span> Ittifaq Market</p>
                  <p><span className="font-semibold text-ink">{t("reference")}</span> ITQ-{primary.orderId}</p>
                  <p><span className="font-semibold text-ink">{t("amount")}</span> {formatPrice(totalAmount, locale)}</p>
                </div>
              </div>
            </div>
          ) : null}

          {tab === "fawry" ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">{t("fawryBody")}</p>
              <div className="rounded-2xl border border-gold/40 bg-gold/10 p-5 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">{t("fawryReference")}</p>
                <p className="mt-2 font-display text-4xl tracking-[0.08em] text-ink">{reference}</p>
                <p className="mt-2 text-xs text-ink-soft">{t("expiresMock")}</p>
              </div>
            </div>
          ) : null}
        </div>

        {error ? <p className="mt-4 text-sm font-semibold text-ruby">{error}</p> : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            className="btn-primary disabled:cursor-not-allowed disabled:opacity-60"
            disabled={submitting !== null}
            onClick={() => simulate("success")}
            type="button"
          >
            {submitting === "success" ? t("simulatingSuccess") : t("simulateSuccess")}
          </button>
          <button
            className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
            disabled={submitting !== null}
            onClick={() => simulate("failure")}
            type="button"
          >
            {submitting === "failure" ? t("simulatingFailure") : t("simulateFailure")}
          </button>
        </div>
      </section>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft">
          <h3 className="font-display text-2xl text-ink">{t("orderState")}</h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">{t("order")}</dt><dd className="font-semibold text-ink">#{primary.orderId}{pairs.length > 1 ? ` +${pairs.length - 1}` : ""}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">{t("payment")}</dt><dd className="font-semibold text-ink">#{primary.paymentId}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">{t("orderStatus")}</dt><dd className="font-semibold capitalize text-ink">{statusLabel(order?.status ?? "unknown")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">{t("paymentStatus")}</dt><dd className="font-semibold capitalize text-ink">{statusLabel(payment?.status ?? "unknown")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">{t("provider")}</dt><dd className="font-semibold text-ink">{payment?.provider ?? "mock"}</dd></div>
            <div className="flex justify-between gap-4 border-t border-border pt-3"><dt className="text-ink-soft">{t("amountLabel")}</dt><dd className="font-display text-2xl text-brand">{formatPrice(totalAmount, locale)}</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
          <p className="font-bold text-ink">{t("whatTests")}</p>
          <p className="mt-2">{t("whatTestsBody")}</p>
        </div>
      </aside>
    </div>
  );
}
