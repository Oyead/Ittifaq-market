import Link from "next/link";

import { MarketShell } from "@/components/market-shell";

export default function NotFound() {
  return (
    <MarketShell>
      <div className="mx-auto flex min-h-[65vh] max-w-3xl items-center px-4 py-16 sm:px-6 lg:px-10">
        <div className="relative w-full overflow-hidden rounded-[1.5rem] border border-line bg-white p-8 text-center shadow-card sm:p-12">
          <div className="relative">
            <span className="mx-auto grid h-20 w-20 place-items-center rounded-2xl bg-mist">
              <img
                alt=""
                aria-hidden="true"
                className="h-16 w-16 object-contain"
                height={64}
                src="/favicon-96x96.png"
                width={64}
              />
            </span>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-copper-deep">
              A wrong turn
            </p>
            <h1 className="mt-2 font-display text-5xl font-semibold leading-tight text-charcoal">
              This listing has moved.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink-soft">
              The find may have sold, the link may have changed, or the page was
              simply put away. Let us walk you back to the market.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link className="btn-primary" href="/browse">
                Browse finds
              </Link>
              <Link className="btn-secondary" href="/">
                Return home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </MarketShell>
  );
}
