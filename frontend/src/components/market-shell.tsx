import type { ReactNode } from "react";

import { BottomTabBar } from "./bottom-tab-bar";
import { MashrabiyaOverlay, OrnateDivider } from "./ornaments";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function MarketShell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <SiteHeader />
      <main className={className}>{children}</main>
      <SiteFooter />
      <BottomTabBar />
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
  actions,
  children,
  compact = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children?: ReactNode;
  compact?: boolean;
}) {
  return (
    <section
      className={`relative isolate overflow-hidden px-4 sm:px-6 lg:px-10 ${
        compact ? "pb-8 pt-8" : "pb-12 pt-10 lg:pb-16 lg:pt-14"
      }`}
    >
      <div className="absolute inset-0 -z-10 bg-market-glow" />
      <MashrabiyaOverlay
        className="pointer-events-none absolute inset-0 -z-10 text-terracotta opacity-[0.045]"
        id={`page-intro-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
      />
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-terracotta">{eyebrow}</p>
            <h1 className="mt-3 font-display text-4xl leading-[1.02] text-ink sm:text-5xl lg:text-6xl">
              {title}
            </h1>
            {description ? (
              <p className="mt-4 max-w-2xl text-base leading-8 text-ink-soft">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
        </div>
        {children ? <div className="mt-7">{children}</div> : null}
        <OrnateDivider className="mt-8 opacity-70" />
      </div>
    </section>
  );
}
