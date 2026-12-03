import Link from "next/link";
import type { ReactNode } from "react";

import { LanternIcon, MashrabiyaOverlay, OrnateDivider } from "../ornaments";

type AuthShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-market-glow" />
      <MashrabiyaOverlay
        className="pointer-events-none absolute inset-0 -z-10 text-terracotta opacity-[0.045]"
        id="auth-page-mashrabiya"
      />

      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between">
          <Link className="flex items-center gap-3 text-ink" href="/">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-terracotta/30 bg-cream/70 text-terracotta shadow-sm">
              <LanternIcon className="h-6 w-6" />
            </span>
            <span className="font-display text-3xl tracking-wide text-terracotta">
              Ittifaq
            </span>
          </Link>
          <Link
            className="rounded-full border border-terracotta/25 bg-cream/60 px-4 py-2 text-sm font-medium text-ink-soft transition hover:border-gold/70 hover:text-terracotta"
            href="/"
          >
            Back to the market
          </Link>
        </div>

        <div className="grid flex-1 items-stretch gap-6 py-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-10 lg:py-12">
          <section className="relative hidden overflow-hidden border border-gold/35 bg-navy p-10 text-parchment shadow-lantern lg:flex lg:flex-col lg:justify-between arch-card">
            <MashrabiyaOverlay
              className="pointer-events-none absolute inset-0 text-gold opacity-[0.1]"
              id="auth-panel-mashrabiya"
            />
            <div className="absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
            <div className="relative z-10">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
                A warmer marketplace
              </p>
              <h2 className="mt-4 max-w-lg font-display text-5xl leading-[1.02] text-cream">
                The lanterns are lit. Come find your people.
              </h2>
              <p className="mt-5 max-w-md text-base leading-8 text-sandstone/80">
                Join a marketplace where reputation matters, conversations feel
                human, and every find has a story worth keeping.
              </p>
            </div>

            <div className="relative z-10 mt-10 space-y-4">
              {[
                ["Phone-verified sellers", "A real number behind every stall."],
                ["Local payments", "Clear records for buyer and seller."],
                ["Saved conversations", "Keep the thread of every deal."],
              ].map(([title, body], index) => (
                <div
                  className="flex items-start gap-3 rounded-2xl border border-gold/20 bg-white/5 p-4"
                  key={title}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/15 font-display text-sm text-gold">
                    {`0${index + 1}`}
                  </span>
                  <div>
                    <p className="font-semibold text-cream">{title}</p>
                    <p className="mt-1 text-sm text-sandstone/65">{body}</p>
                  </div>
                </div>
              ))}
            </div>

            <OrnateDivider className="relative z-10 mt-8 opacity-70" />
          </section>

          <section className="flex items-center justify-center">
            <div className="arch-card-sm w-full max-w-xl border border-terracotta/20 bg-cream/85 p-6 shadow-market backdrop-blur-sm sm:p-8 lg:p-10">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-terracotta">
                {eyebrow}
              </p>
              <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-7 text-ink-soft">{description}</p>
              <OrnateDivider className="my-6 opacity-70" />
              {children}
              <div className="mt-6 border-t border-terracotta/15 pt-5 text-sm text-ink-soft">
                {footer}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
