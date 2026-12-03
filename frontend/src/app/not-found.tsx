import Link from "next/link";

import { LanternIcon, MashrabiyaOverlay } from "@/components/ornaments";
import { MarketShell } from "@/components/market-shell";

export default function NotFound() {
  return (
    <MarketShell>
      <div className="mx-auto flex min-h-[65vh] max-w-3xl items-center px-4 py-16 sm:px-6 lg:px-10">
        <div className="arch-card relative w-full overflow-hidden border border-gold/40 bg-navy p-8 text-center text-parchment shadow-lantern sm:p-12">
          <MashrabiyaOverlay
            className="pointer-events-none absolute inset-0 text-gold opacity-[0.1]"
            id="not-found-mashrabiya"
          />
          <div className="relative">
            <span className="mx-auto grid h-20 w-16 place-items-center rounded-t-[4rem] border border-gold/50 bg-gold/15 text-gold">
              <LanternIcon className="h-10 w-10" />
            </span>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.22em] text-gold">A wrong turn</p>
            <h1 className="mt-2 font-display text-5xl leading-tight text-cream">This stall has moved.</h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-sandstone/75">
              The find may have sold, the street may have changed, or the lantern was simply turned another way. Let us walk you
              back to the market.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link className="btn-primary" href="/browse">
                Browse the market
              </Link>
              <Link className="btn-secondary !border-gold/40 !bg-white/5 !text-cream hover:!bg-white/10" href="/">
                Return home
              </Link>
            </div>
          </div>
        </div>
      </div>
    </MarketShell>
  );
}
