import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import { Badge, Breadcrumbs, Medallion, TrustStrip } from "@/components/ui";
import { conversations, getListings, getSeller } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Messages",
  description: "Keep every conversation and deal in one warm, saved thread.",
};

export default async function MessagesPage() {
  const allListings = await getListings();
  const listingById = new Map(allListings.map((listing) => [listing.id, listing]));
  const unread = conversations.reduce((total, conversation) => total + conversation.unread, 0);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/browse">
            Find a seller
          </Link>
        }
        description="Ask about condition, arrange a pickup, or keep the thread of a deal. Conversations stay attached to the listing and order."
        eyebrow="The conversation"
        title="Messages."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Messages" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-gold/70 bg-gold/20 px-4 py-2 text-sm font-semibold text-ink">
                  All threads
                </span>
                <span className="rounded-full border border-terracotta/20 bg-cream/60 px-4 py-2 text-sm font-semibold text-ink-soft">
                  Buying
                </span>
                <span className="rounded-full border border-terracotta/20 bg-cream/60 px-4 py-2 text-sm font-semibold text-ink-soft">
                  Selling
                </span>
              </div>
              {unread > 0 ? <Badge tone="ruby">{unread} unread</Badge> : null}
            </div>

            <label className="mt-5 block">
              <span className="sr-only">Search conversations</span>
              <input className="input-market" placeholder="Search conversations..." type="search" />
            </label>

            <div className="mt-5 space-y-3">
              {conversations.map((conversation) => {
                const seller = getSeller(conversation.sellerId);
                const listing = listingById.get(conversation.listingId);
                if (!seller || !listing) return null;

                return (
                  <Link
                    className="group flex gap-4 rounded-2xl border border-terracotta/20 bg-cream/80 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-market sm:p-5"
                    href={`/messages/${conversation.id}`}
                    key={conversation.id}
                  >
                    <Medallion
                      className="h-16 w-14"
                      glyph={seller.glyph}
                      patternId={`thread-${conversation.id}`}
                      tone={seller.tone}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="font-display text-2xl leading-tight text-ink transition group-hover:text-terracotta">
                            {seller.shop}
                          </h2>
                          <p className="mt-0.5 text-xs text-ink-soft">{listing.title}</p>
                        </div>
                        <span className="shrink-0 text-xs text-ink-soft">{conversation.time}</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <p className="line-clamp-1 text-sm text-ink-soft">{conversation.last}</p>
                        {conversation.unread > 0 ? (
                          <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-ruby px-1.5 text-xs font-bold text-cream">
                            {conversation.unread}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          <aside className="space-y-4  lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-gold/35 bg-navy p-6 text-parchment shadow-lantern">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">A good thread</p>
              <h2 className="mt-2 font-display text-3xl leading-tight text-cream">Ask directly, decide kindly.</h2>
              <p className="mt-3 text-sm leading-7 text-sandstone/75">
                Ask about marks, measurements, pickup, or the story behind a piece. A clear question is often the beginning of a
                good deal.
              </p>
              <div className="mt-5">
                <TrustStrip items={["Saved messages", "Order linked", "Report a concern"]} />
              </div>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">Keep it in the market.</p>
              <p className="mt-1">
                Never share card details or pay outside Ittifaq. If someone asks you to, report the conversation.
              </p>
              <Link className="mt-3 inline-flex items-center gap-1.5 font-bold text-terracotta" href="/trust-safety">
                Safety guide <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
