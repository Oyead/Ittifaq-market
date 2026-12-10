import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MashrabiyaOverlay, OrnateDivider } from "@/components/ornaments";
import { ArrowRight } from "@/components/icons";
import { MarketShell } from "@/components/market-shell";
import { PriceTag, ProgressSteps, TrustStrip } from "@/components/ui";
import { getListings, getSeller } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Order confirmed",
  description: "Your payment is recorded and the seller has been notified.",
};

type ConfirmationPageProps = {
  searchParams: Promise<{ order?: string; listing?: string; payment?: string }>;
};

export default async function ConfirmationPage({ searchParams }: ConfirmationPageProps) {
  const params = await searchParams;
  const allListings = await getListings();
  const item =
    (params.listing ? allListings.find((listing) => listing.id === params.listing) : undefined) ??
    allListings[0];
  if (!item) notFound();
  const seller = getSeller(item.sellerId);

  return (
    <MarketShell>
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-10 sm:px-6 lg:px-10 lg:pt-14">
        <div className="arch-card relative overflow-hidden border border-gold/40 bg-brand p-8 text-center text-parchment shadow-card sm:p-12">
          <MashrabiyaOverlay
            className="pointer-events-none absolute inset-0 text-gold opacity-[0.1]"
            id="confirmation-mashrabiya"
          />
          <div className="relative">
            <span className="mx-auto grid h-20 w-16 place-items-center rounded-2xl border border-gold/50 bg-gold/15 text-gold">
              <svg aria-hidden="true" className="h-9 w-9" fill="none" viewBox="0 0 24 24">
                <path d="m5 12 4 4L19 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
              </svg>
            </span>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.22em] text-gold">Payment recorded</p>
            <h1 className="mt-2 font-display text-5xl leading-tight text-cream">The deal is sealed.</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-cream/75">
              Your order is confirmed. {seller?.name.split(" ")[0] ?? "The seller"} has been notified and will pack your find with care.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link className="btn-primary" href="/orders">
                Track this order
              </Link>
              <Link className="btn-secondary !border-gold/40 !bg-white/5 !text-cream hover:!bg-white/10" href="/browse">
                Keep browsing
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
          <div className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">The find</p>
                <h2 className="mt-1 font-display text-2xl text-ink">{item.title}</h2>
                <p className="mt-1 text-xs text-ink-soft">{item.category} · {item.condition}</p>
              </div>
              <PriceTag>{item.price}</PriceTag>
            </div>
            <OrnateDivider className="my-5 opacity-60" />
            <ProgressSteps active={1} steps={["Order placed", "Payment confirmed", "Packed", "In transit", "Delivered"]} />
          </div>
          <div className="rounded-2xl border border-gold/25 bg-gold/10 p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">Buyer protection</p>
            <p className="mt-2 max-w-48 text-sm leading-6 text-ink-soft">
              Keep this order in your account. If anything is wrong on arrival, report it within 48 hours.
            </p>
            <Link className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-brand" href="/trust-safety">
              Read the guide <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <TrustStrip items={["Encrypted payment", "Receipt saved", "Seller notified", "48h support"]} />
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
