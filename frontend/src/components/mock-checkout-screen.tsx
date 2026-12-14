"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { LoadingScreen } from "@/components/loading-screen";
import { getOrder, getPayment, sendMockWebhook, type Order, type Payment } from "@/lib/checkout";

type MethodTab = "card" | "wallet" | "instapay" | "fawry";

const tabs: { id: MethodTab; label: string; hint: string }[] = [
  { id: "card", label: "Card", hint: "Paymob-style card form" },
  { id: "wallet", label: "Mobile wallet", hint: "Vodafone Cash / wallets" },
  { id: "instapay", label: "InstaPay", hint: "Bank transfer / QR" },
  { id: "fawry", label: "Fawry", hint: "Cash reference code" },
];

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
  orderId,
  paymentId,
  listingId,
}: {
  orderId: number;
  paymentId: number;
  listingId?: string;
}) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [tab, setTab] = useState<MethodTab>("card");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<"success" | "failure" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(`/mock-checkout/${orderId}?payment=${paymentId}`)}`);
      return;
    }
    let active = true;
    Promise.all([getOrder(orderId), getPayment(paymentId)])
      .then(([nextOrder, nextPayment]) => {
        if (!active) return;
        setOrder(nextOrder);
        setPayment(nextPayment);
        setTab(methodToTab(nextPayment.method));
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load mock checkout.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, paymentId, ready, router, user]);

  const reference = useMemo(() => {
    const base = `${orderId}${paymentId}`.padStart(10, "7").slice(-10);
    return `${base.slice(0, 4)} ${base.slice(4, 7)} ${base.slice(7)}`;
  }, [orderId, paymentId]);

  async function simulate(result: "success" | "failure") {
    setSubmitting(result);
    setError(null);
    try {
      const response = await sendMockWebhook({
        order_id: orderId,
        payment_id: paymentId,
        result,
        provider_ref: result === "success" ? `mock-paid-${orderId}-${paymentId}` : `mock-failed-${orderId}-${paymentId}`,
      });
      setOrder(response.order);
      setPayment(response.payment);
      if (result === "success") {
        router.push(`/checkout/confirmation?order=${orderId}&payment=${paymentId}${listingId ? `&listing=${listingId}` : ""}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not simulate payment.");
    } finally {
      setSubmitting(null);
    }
  }

  if (loading) {
    return <LoadingScreen compact message="Opening secure checkout..." />;
  }

  if (error && !order) {
    return <div className="rounded-2xl border border-ruby/30 bg-ruby/5 p-8 text-sm text-ruby">{error}</div>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Local mock provider</p>
            <h2 className="mt-2 font-display text-3xl text-ink">Choose a payment flow</h2>
          </div>
          <span className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-bold text-ink">
            No real charge
          </span>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                tab === item.id
                  ? "border-gold/70 bg-gold/20 text-ink"
                  : "border-border bg-cream/60 text-ink-soft hover:border-gold/50 hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-white/60 p-5">
          {tab === "card" ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">Mock Paymob card checkout. Use any fake values.</p>
              <label className="block">
                <span className="field-label">Card number</span>
                <input className="input-market" defaultValue="5123 4567 8901 2346" readOnly />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">Expiry</span>
                  <input className="input-market" defaultValue="12/29" readOnly />
                </label>
                <label className="block">
                  <span className="field-label">CVC</span>
                  <input className="input-market" defaultValue="123" readOnly />
                </label>
              </div>
            </div>
          ) : null}

          {tab === "wallet" ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">Mock mobile wallet flow (Vodafone Cash / Etisalat / Orange / WE Pay).</p>
              <label className="block">
                <span className="field-label">Wallet phone number</span>
                <input className="input-market" defaultValue="+20 10 1234 5678" readOnly />
              </label>
              <p className="rounded-xl border border-border bg-cream/70 p-4 text-sm text-ink-soft">
                In a real flow the provider would send a wallet prompt. Here you just simulate the result.
              </p>
            </div>
          ) : null}

          {tab === "instapay" ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">Mock InstaPay transfer. Scan the QR in a real app, or simulate here.</p>
              <div className="grid gap-4 sm:grid-cols-[180px_1fr] sm:items-center">
                <div className="grid aspect-square place-items-center rounded-2xl border border-border bg-[linear-gradient(45deg,#2f2a24_25%,transparent_25%,transparent_75%,#2f2a24_75%),linear-gradient(45deg,#2f2a24_25%,transparent_25%,transparent_75%,#2f2a24_75%)] bg-[length:24px_24px] bg-[position:0_0,12px_12px] p-4">
                  <div className="rounded-xl bg-cream/95 px-3 py-2 text-center text-xs font-bold text-ink">Mock QR</div>
                </div>
                <div className="space-y-2 text-sm text-ink-soft">
                  <p><span className="font-semibold text-ink">Pay to:</span> Ittifaq Market</p>
                  <p><span className="font-semibold text-ink">Reference:</span> ITQ-{orderId}</p>
                  <p><span className="font-semibold text-ink">Amount:</span> EGP {Number(order?.price ?? 0).toLocaleString()}</p>
                </div>
              </div>
            </div>
          ) : null}

          {tab === "fawry" ? (
            <div className="space-y-4">
              <p className="text-sm text-ink-soft">Mock Fawry cash reference. A real customer would pay this at an outlet.</p>
              <div className="rounded-2xl border border-gold/40 bg-gold/10 p-5 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">Fawry reference</p>
                <p className="mt-2 font-display text-4xl tracking-[0.08em] text-ink">{reference}</p>
                <p className="mt-2 text-xs text-ink-soft">Expires in 24 hours (mock)</p>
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
            {submitting === "success" ? "Simulating success…" : "Simulate success"}
          </button>
          <button
            className="btn-secondary disabled:cursor-not-allowed disabled:opacity-60"
            disabled={submitting !== null}
            onClick={() => simulate("failure")}
            type="button"
          >
            {submitting === "failure" ? "Simulating failure…" : "Simulate failure"}
          </button>
        </div>
      </section>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft">
          <h3 className="font-display text-2xl text-ink">Order state</h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">Order</dt><dd className="font-semibold text-ink">#{orderId}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">Payment</dt><dd className="font-semibold text-ink">#{paymentId}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">Order status</dt><dd className="font-semibold capitalize text-ink">{statusLabel(order?.status ?? "unknown")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">Payment status</dt><dd className="font-semibold capitalize text-ink">{statusLabel(payment?.status ?? "unknown")}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink-soft">Provider</dt><dd className="font-semibold text-ink">{payment?.provider ?? "mock"}</dd></div>
            <div className="flex justify-between gap-4 border-t border-border pt-3"><dt className="text-ink-soft">Amount</dt><dd className="font-display text-2xl text-brand">EGP {Number(payment?.price ?? order?.price ?? 0).toLocaleString()}</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
          <p className="font-bold text-ink">What this tests</p>
          <p className="mt-2">Success posts a mock webhook, marks payment captured, marks the order paid, and redirects to confirmation. Failure marks the payment failed and keeps the order pending.</p>
        </div>
      </aside>
    </div>
  );
}
