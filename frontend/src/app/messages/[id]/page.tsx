import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import { Badge, Breadcrumbs, Medallion, PriceTag, StarRating, TrustStrip } from "@/components/ui";
import { getConversation, getListings, getSeller } from "@/lib/marketplace";

type MessageThreadProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: MessageThreadProps): Promise<Metadata> {
  const { id } = await params;
  const conversation = getConversation(id);
  const seller = conversation ? getSeller(conversation.sellerId) : undefined;
  return { title: seller ? `Chat with ${seller.shop}` : "Conversation" };
}

export default async function MessageThread({ params }: MessageThreadProps) {
  const { id } = await params;
  const conversation = getConversation(id);

  if (!conversation) notFound();

  const allListings = await getListings();
  const seller = getSeller(conversation.sellerId);
  const listing = allListings.find((item) => item.id === conversation.listingId);
  if (!seller || !listing) notFound();

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/messages">
            All messages
          </Link>
        }
        compact
        description={`About ${listing.title} · ${listing.condition}`}
        eyebrow="Saved conversation"
        title={seller.shop}
      >
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Messages", href: "/messages" },
            { label: seller.shop },
          ]}
        />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="overflow-hidden rounded-2xl border border-terracotta/20 bg-cream/85 shadow-market">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-terracotta/15 bg-sand/35 p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <Medallion
                  className="h-14 w-12"
                  glyph={seller.glyph}
                  patternId={`thread-header-${conversation.id}`}
                  tone={seller.tone}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl leading-tight text-ink">{seller.shop}</h2>
                    {seller.verified ? <Badge tone="teal">Verified</Badge> : null}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <StarRating rating={seller.rating} />
                    <span>· {seller.responseTime}</span>
                  </div>
                </div>
              </div>
              <Link className="btn-ghost border border-terracotta/20 !px-4 !py-2 text-sm" href={`/seller/${seller.id}`}>
                Visit stall
              </Link>
            </header>

            <div className="space-y-4 p-4 sm:p-6">
              <div className="mx-auto max-w-md rounded-full border border-gold/25 bg-gold/10 px-4 py-2 text-center text-xs font-semibold text-ink-soft">
                Conversation started about {listing.title}
              </div>
              {conversation.messages.map((message, index) => (
                <div
                  className={`flex ${message.from === "buyer" ? "justify-end" : "justify-start"}`}
                  key={`${message.time}-${index}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
                      message.from === "buyer"
                        ? "rounded-br-md bg-navy text-parchment"
                        : "rounded-bl-md border border-terracotta/15 bg-sand/45 text-ink"
                    }`}
                  >
                    <p>{message.text}</p>
                    <p className={`mt-1 text-[0.65rem] ${message.from === "buyer" ? "text-sandstone/60" : "text-ink-soft/60"}`}>
                      {message.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <form className="border-t border-terracotta/15 bg-sand/25 p-4 sm:p-5">
              <label className="sr-only" htmlFor="message">
                Write a message
              </label>
              <textarea
                className="input-market min-h-24 resize-y"
                id="message"
                placeholder={`Ask ${seller.name.split(" ")[0]} about the ${listing.title.toLowerCase()}...`}
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-ink-soft">Keep payment and delivery details in this thread.</p>
                <button className="btn-primary !px-5 !py-2.5 text-sm" type="submit">
                  Send message
                </button>
              </div>
            </form>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-terracotta/20 bg-cream/85 p-5 shadow-market">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-terracotta">About this find</p>
              <Link className="mt-3 flex gap-4" href={`/listing/${listing.id}`}>
                <Medallion className="h-20 w-16" glyph={listing.glyph} patternId={`thread-listing-${listing.id}`} tone={listing.tone} />
                <div className="min-w-0">
                  <h3 className="font-display text-2xl leading-tight text-ink">{listing.title}</h3>
                  <p className="mt-1 text-xs text-ink-soft">{listing.location}</p>
                  <PriceTag className="mt-2">{listing.price}</PriceTag>
                </div>
              </Link>
              <Link className="btn-secondary mt-4 w-full" href={`/checkout?listing=${listing.id}`}>
                Buy this find
              </Link>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">Stay protected</p>
              <p className="mt-1">
                Pay inside Ittifaq so the order and conversation stay linked. If a seller asks you to move the deal elsewhere, pause
                and report it.
              </p>
              <Link className="mt-3 inline-flex items-center gap-1.5 font-bold text-terracotta" href="/trust-safety">
                Safety guide <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-terracotta/15 bg-cream/70 p-5">
              <TrustStrip items={["Saved thread", "Verified seller", "Report concern"]} />
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
