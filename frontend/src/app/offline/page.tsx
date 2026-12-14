import type { Metadata } from "next";
import Link from "next/link";

import { WifiOff } from "@/components/icons";
import { MarketShell, PageIntro } from "@/components/market-shell";
import { Breadcrumbs, TrustStrip } from "@/components/ui";

export const metadata: Metadata = {
  title: "No connection",
  description: "Ittifaq could not reach the internet. Check your connection and try again.",
  robots: { index: false, follow: false },
};

const tips = [
  "Check your Wi‑Fi or mobile data.",
  "Turn airplane mode off, then on again.",
  "If you are on a captive network, sign in first.",
];

export default function OfflinePage() {
  return (
    <MarketShell>
      <PageIntro
        eyebrow="Connection lost"
        title="The market is out of reach."
        description="It looks like you are offline. Your saved finds and account details are safe — reconnect and we will pick up where you left off."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "No connection" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <section className="relative overflow-hidden rounded-[1.6rem] border border-line bg-cream p-6 shadow-card sm:p-8">
            <div
              aria-hidden="true"
              className="absolute -right-10 -top-10 h-40 w-40 rounded-xl bg-teal-soft"
            />
            <div className="relative">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-mist text-teal-deep ring-1 ring-line">
                <WifiOff className="h-8 w-8" />
              </span>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-copper-deep">
                No internet connection
              </p>
              <h2 className="mt-2 font-display text-4xl leading-tight text-charcoal sm:text-5xl">
                We can&apos;t reach Ittifaq right now.
              </h2>
              <p className="mt-4 max-w-xl text-base leading-8 text-ink-soft">
                This usually means your device lost its connection. Once you&apos;re back online,
                refresh the page or head home to keep browsing.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link className="btn-primary" href="/">
                  Try again
                </Link>
                <Link className="btn-secondary" href="/help">
                  Get help
                </Link>
              </div>

              <p className="mt-5 text-xs leading-6 text-ink-soft/80">
                Tip: if you were checking out, don&apos;t worry — an order is only placed after payment is confirmed.
              </p>
            </div>
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
                A few things to try
              </p>
              <ul className="mt-4 space-y-4">
                {tips.map((tip, index) => (
                  <li className="flex gap-3 text-sm leading-7 text-ink-soft" key={tip}>
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-xl bg-teal-soft text-xs font-bold text-teal-deep">
                      {index + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
                While you wait
              </p>
              <p className="mt-2 text-sm leading-7 text-ink-soft">
                Ittifaq keeps deals clear and protected. When you&apos;re back, you can pick up your messages and orders right where they were.
              </p>
              <div className="mt-4">
                <TrustStrip items={["Saved messages", "Secure payments", "Human support"]} />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
