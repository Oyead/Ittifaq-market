"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Check } from "@/components/icons";

const cities = [
  "Cairo",
  "Giza",
  "Alexandria",
  "Port Said",
  "Suez",
  "Mansoura",
  "Tanta",
  "Aswan",
  "Luxor",
];

const paymentOptions = [
  {
    id: "paymob",
    name: "Paymob",
    description: "Cards, Meeza, and Apple Pay",
    tag: "Card",
  },
  {
    id: "instapay",
    name: "InstaPay",
    description: "Instant bank transfer from your InstaPay app",
    tag: "Bank",
  },
  {
    id: "wallets",
    name: "Mobile wallets",
    description: "Vodafone Cash, Etisalat Cash, Orange Cash, and WE Pay",
    tag: "Wallet",
  },
  {
    id: "fawry",
    name: "Fawry",
    description: "Pay in cash at any Fawry outlet",
    tag: "Cash",
  },
];

export function CheckoutForm({ total }: { total: number }) {
  const router = useRouter();
  const [payment, setPayment] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [formValid, setFormValid] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function refreshValidity(event: FormEvent<HTMLFormElement>) {
    setFormValid(event.currentTarget.checkValidity());
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    setSubmitting(true);
    router.push("/checkout/confirmation");
  }

  return (
    <form
      className="space-y-5"
      onChange={refreshValidity}
      onInput={refreshValidity}
      onSubmit={handleSubmit}
    >
      <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
        <h2 className="font-display text-3xl text-ink">Delivery details</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="field-label">Full name</span>
            <input
              autoComplete="name"
              className="input-market"
              minLength={2}
              name="name"
              placeholder="Your full name"
              required
            />
          </label>
          <label className="block">
            <span className="field-label">Phone</span>
            <input
              autoComplete="tel"
              className="input-market"
              inputMode="tel"
              name="phone"
              pattern="[+0-9][0-9\s-]{9,16}"
              placeholder="+20 10 0000 0000"
              required
              title="Enter a valid phone number with country code."
              type="tel"
            />
          </label>
          <label className="block sm:col-span-2">
            <span className="field-label">Address</span>
            <input
              autoComplete="street-address"
              className="input-market"
              minLength={5}
              name="address"
              placeholder="Street, building, apartment"
              required
            />
          </label>
          <label className="block">
            <span className="field-label">City</span>
            <select className="input-market" defaultValue="" name="city" required>
              <option disabled value="">
                Select a city
              </option>
              {cities.map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Delivery note</span>
            <input
              className="input-market"
              name="note"
              placeholder="Landmark, preferred time..."
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
        </div>
        <input name="fulfillment_method" type="hidden" value="delivery" />
      </section>

      <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
        <h2 className="font-display text-3xl text-ink">Payment</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Choose how you want to pay in Egypt. Payment is handled by the provider,
          never shared with the seller.
        </p>
        <div className="mt-5 space-y-3" role="radiogroup" aria-label="Payment method">
          {paymentOptions.map((option) => {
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
                <span className="shrink-0 rounded-full bg-white/70 px-3 py-1 text-xs font-bold text-ink-soft">
                  {option.tag}
                </span>
              </label>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
        <h2 className="font-display text-3xl text-ink">Review</h2>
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
            I have read the listing, understand the condition notes, and agree to
            the marketplace terms. I know to keep payment and conversation inside
            Ittifaq.
          </span>
        </label>
        {!agreed ? (
          <p className="mt-2 text-xs font-semibold text-ink-soft">
            Confirm the statement above to enable payment.
          </p>
        ) : !formValid ? (
          <p className="mt-2 text-xs font-semibold text-ink-soft">
            Complete every required field and choose a payment method to enable
            payment.
          </p>
        ) : null}
        <button
          className="btn-primary mt-5 w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          disabled={!formValid || submitting}
          type="submit"
        >
          {submitting ? "Processing payment…" : `Pay EGP ${total.toLocaleString()}`}
        </button>
      </section>
    </form>
  );
}
