"use client";

import {useLocale, useTranslations} from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { MarketSelect } from "@/components/market-select";
import { createMockCheckout, type MockPaymentMethod } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";

const cityNames = [
  "Cairo",
  "Giza",
  "Alexandria",
  "Port Said",
  "Suez",
  "Mansoura",
  "Tanta",
  "Aswan",
  "Luxor",
] as const;

const cityMessageKeys: Record<(typeof cityNames)[number], string> = {
  Cairo: "Cairo",
  Giza: "Giza",
  Alexandria: "Alexandria",
  "Port Said": "PortSaid",
  Suez: "Suez",
  Mansoura: "Mansoura",
  Tanta: "Tanta",
  Aswan: "Aswan",
  Luxor: "Luxor",
};

const paymentOptionIds: MockPaymentMethod[] = ["card", "instapay", "wallet", "fawry", "cashondelivery"];

export function CheckoutForm({
  total,
  items,
  directListing,
}: {
  total: number;
  items: number[];
  directListing?: string;
}) {
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations("Ui.Checkout");
  const tp = useTranslations("Ui.Checkout.paymentMethods");
  const tc = useTranslations("Ui.Checkout.cityNames");
  const { user, ready } = useAuth();
  const [payment, setPayment] = useState<MockPaymentMethod>("card");
  const [agreed, setAgreed] = useState(false);
  const [city, setCity] = useState("");
  const [formValid, setFormValid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [navigating, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const activeRef = useRef(false);

  useEffect(() => {
    activeRef.current = true;
    return () => {
      activeRef.current = false;
    };
  }, []);

  function refreshValidity(event: FormEvent<HTMLFormElement>) {
    setFormValid(event.currentTarget.checkValidity());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const form = event.currentTarget;
    if (!form.reportValidity() || !payment) return;
    if (!city) {
      setError(t("cityError"));
      return;
    }

    if (!user) {
      if (!ready) return;
      const next = directListing ? `/checkout?listing=${encodeURIComponent(directListing)}` : "/checkout";
      router.push(`/login?next=${encodeURIComponent(next)}`);
      return;
    }

    const data = new FormData(form);
    setSubmitting(true);
    try {
      const pairs: { orderId: number; paymentId: number }[] = [];
      for (const listing of items) {
        const result = await createMockCheckout({
          listing,
          fulfillment_method: "delivery",
          payment_method: payment,
          name: String(data.get("name") ?? ""),
          phone: String(data.get("phone") ?? ""),
          address: String(data.get("address") ?? ""),
          city: String(data.get("city") ?? ""),
          note: String(data.get("note") ?? ""),
          location: [data.get("address"), data.get("city")].filter(Boolean).join(", "),
        });
        if (!activeRef.current) return;
        pairs.push({ orderId: result.order.order_id, paymentId: result.payment.id });
      }
      const first = pairs[0];
      const query = new URLSearchParams({
        payment: String(first.paymentId),
        orders: JSON.stringify(pairs),
      });
      if (directListing) query.set("listing", directListing);
      startTransition(() => {
        router.push(`/mock-checkout/${first.orderId}?${query.toString()}`);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("startError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className="space-y-5"
      onChange={refreshValidity}
      onInput={refreshValidity}
      onSubmit={handleSubmit}
    >
      <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
        <h2 className="font-display text-3xl text-ink">{t("deliveryDetails")}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">{t("fullName")}</span>
            <input
              autoComplete="name"
              className="input-market"
              minLength={2}
              name="name"
              placeholder={t("fullNamePlaceholder")}
              required
            />
          </label>
          <label className="block">
            <span className="field-label">{t("phone")}</span>
            <input
              autoComplete="tel"
              className="input-market"
              inputMode="tel"
              name="phone"
              pattern="[+0-9][0-9\s\-]{9,16}"
              placeholder={t("phonePlaceholder")}
              required
              title={t("phoneTitle")}
              type="tel"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="field-label">{t("address")}</span>
            <input
              autoComplete="street-address"
              className="input-market"
              minLength={5}
              name="address"
              placeholder={t("addressPlaceholder")}
              required
            />
          </label>
          <div className="block">
            <span className="field-label">{t("city")}</span>
            <MarketSelect
              ariaLabel={t("city")}
              defaultValue=""
              name="city"
              onValueChange={(nextCity) => {
                setCity(nextCity);
                setError(null);
              }}
              options={[
                { label: t("selectCity"), value: "" },
                ...cityNames.map((cityOption) => ({
                  label: tc(cityMessageKeys[cityOption]),
                  value: cityOption,
                })),
              ]}
              placeholder={t("selectCity")}
            />
          </div>
          <label className="block">
            <span className="field-label">{t("deliveryNote")}</span>
            <input
              className="input-market"
              name="note"
              placeholder={t("deliveryNotePlaceholder")}
            />
          </label>
        </div>
        <input name="fulfillment_method" type="hidden" value="delivery" />
      </section>

      <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
        <h2 className="font-display text-3xl text-ink">{t("payment")}</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          {t("paymentBody")}
        </p>
        <div className="mt-5 space-y-3" role="radiogroup" aria-label={t("payment")}>
          {paymentOptionIds.map((id) => {
            const option = {
              id,
              name: tp(`${id}Name`),
              description: tp(`${id}Desc`),
              tag: tp(`${id}Tag`),
            };
            const selected = payment === option.id;
            return (
              <label
                className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 transition ${
                  selected
                    ? "border-gold/70 bg-gold/10"
                    : "border-border bg-cream/60 hover:border-gold/50"
                }`}
                key={option.id}
              >
                <span className="flex items-center gap-3">
                  <input
                    checked={selected}
                    className="accent-brand"
                    name="payment"
                    onChange={() => setPayment(option.id)}
                    required
                    type="radio"
                    value={option.id}
                  />
                  <span>
                    <span className="block text-sm font-bold text-ink">{option.name}</span>
                    <span className="block text-xs text-ink-soft">{option.description}</span>
                  </span>
                </span>
                <span className="shrink-0 rounded-xl bg-white/70 px-3 py-1 text-xs font-bold text-ink-soft">
                  {option.tag}
                </span>
              </label>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
        <h2 className="font-display text-3xl text-ink">{t("review")}</h2>
        <label className="mt-5 flex items-start gap-3 text-sm leading-6 text-ink-soft">
          <input
            checked={agreed}
            className="mt-1 accent-brand"
            name="agreement"
            onChange={(event) => setAgreed(event.target.checked)}
            required
            type="checkbox"
          />
          <span>
            {t("agreeText")}
          </span>
        </label>
        {!agreed ? (
          <p className="mt-2 text-xs font-semibold text-ink-soft">
            {t("confirmEnable")}
          </p>
        ) : !formValid ? (
          <p className="mt-2 text-xs font-semibold text-ink-soft">
            {t("completeEnable")}
          </p>
        ) : !city ? (
          <p className="mt-2 text-xs font-semibold text-ink-soft">
            {t("selectCityEnable")}
          </p>
        ) : null}
        {error ? <p className="mt-3 text-sm font-semibold text-ruby">{error}</p> : null}
        {!ready ? (
          <p className="mt-3 text-xs font-semibold text-ink-soft">{t("checkingSession")}</p>
        ) : !user ? (
          <p className="mt-3 text-xs font-semibold text-ink-soft">
            {t("signInPrompt")}
          </p>
        ) : null}
        <button
          className="btn-primary mt-5 w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          disabled={!formValid || !city || submitting || navigating}
          type="submit"
        >
          {submitting || navigating
            ? t("creating")
            : t("pay", {amount: formatPrice(total, locale)})}
        </button>
      </section>
    </form>
  );
}
