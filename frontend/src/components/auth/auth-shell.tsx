import Link from "next/link";
import type { ReactNode } from "react";

import { LanternIcon, OrnateDivider } from "../ornaments";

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
    <main className="relative isolate min-h-screen overflow-hidden bg-parchment px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col">
        <header className="flex items-center justify-between gap-4">
          <Link className="inline-flex items-center gap-3" href="/">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-border bg-cream text-brand shadow-sm">
              <LanternIcon className="h-6 w-6" />
            </span>
            <span className="font-display text-3xl tracking-wide text-brand">
              Ittifaq
            </span>
          </Link>
          <Link
            className="rounded-full border border-border bg-cream px-4 py-2 text-sm font-medium text-ink-soft transition hover:border-gold/70 hover:text-brand"
            href="/"
          >
            Back to market
          </Link>
        </header>

        <div className="mt-8 grid flex-1 items-stretch gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="hero-lattice relative hidden overflow-hidden rounded-[2rem] border border-gold/25 p-10 text-cream shadow-card lg:flex lg:flex-col lg:justify-between">
            <div className="absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
            <div className="relative z-10">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
                A warmer marketplace
              </p>
              <h2 className="mt-4 max-w-lg font-display text-5xl leading-[1.02] text-cream">
                The lanterns are lit. Come find your people.
              </h2>
              <p className="mt-5 max-w-md text-base leading-8 text-cream/80">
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
                    <p className="mt-1 text-sm text-cream/70">{body}</p>
                  </div>
                </div>
              ))}
            </div>

            <OrnateDivider className="relative z-10 mt-8 opacity-70" />
          </section>

          <section className="flex items-center justify-center">
            <div className="arch-card-sm w-full max-w-xl border border-border bg-cream/85 p-6 shadow-soft backdrop-blur-sm sm:p-8 lg:p-10">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">
                {eyebrow}
              </p>
              <h1 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-7 text-ink-soft">{description}</p>
              <OrnateDivider className="my-6 opacity-70" />
              {children}
              <div className="mt-6 border-t border-border pt-5 text-sm text-ink-soft">
                {footer}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
