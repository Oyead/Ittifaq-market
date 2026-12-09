"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import { MarketShell, PageIntro } from "@/components/market-shell";
import type { MarketGlyphName } from "@/components/ornaments";
import {
  Badge,
  Breadcrumbs,
  EmptyState,
  Medallion,
  PriceTag,
  StarRating,
  TrustStrip,
} from "@/components/ui";
import type { MarketTone } from "@/lib/marketplace";
import {
  announceActivityChanged,
  formatMessageTime,
  getMessageThread,
  markThreadRead,
  replyToThread,
  type MessageThread,
} from "@/lib/messages";

export function MessageThreadContent({ threadKey }: { threadKey: string }) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [thread, setThread] = useState<MessageThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  useEffect(() => {
    if (!ready || !user) return;
    let active = true;

    getMessageThread(threadKey)
      .then((next) => {
        if (!active) return;
        setThread(next);
        if (next && next.unread > 0) {
          markThreadRead(next.key)
            .then(() => announceActivityChanged())
            .catch(() => {
              // The thread still opens; the unread badge will reconcile later.
            });
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load this conversation.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user, threadKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length]);

  async function handleReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = reply.trim();
    const lastMessage = thread?.messages[thread.messages.length - 1];
    if (!message || !lastMessage) return;

    setSending(true);
    setError(null);
    try {
      const created = await replyToThread(lastMessage.inquiry_id, message);
      setThread((current) =>
        current
          ? {
              ...current,
              messages: [...current.messages, created],
              last_message: created.message,
              last_at: created.created_at,
            }
          : current,
      );
      setReply("");
      announceActivityChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  if (!ready || !user) {
    return (
      <MarketShell>
        <div className="page-measure py-16">
          <div className="h-40 animate-pulse rounded-2xl bg-brand/10" />
        </div>
      </MarketShell>
    );
  }

  if (loading) {
    return (
      <MarketShell>
        <div className="page-measure py-16">
          <div className="h-40 animate-pulse rounded-2xl bg-brand/10" />
        </div>
      </MarketShell>
    );
  }

  if (!thread) {
    return (
      <MarketShell>
        <div className="page-measure py-16">
          <EmptyState
            action={
              <Link className="btn-primary" href="/messages">
                Back to messages
              </Link>
            }
            body={error ?? "This conversation may have been removed, or the link is no longer valid."}
            title="Conversation not found."
          />
        </div>
      </MarketShell>
    );
  }

  const seller = thread.other_user;
  const listing = thread.listing;
  const glyph = (listing.glyph || "home") as MarketGlyphName;
  const tone = (listing.tone || "clay") as MarketTone;

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/messages">
            All messages
          </Link>
        }
        compact
        description={`About ${listing.title}${listing.condition_label ? ` · ${listing.condition_label}` : ""}`}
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
          <section className="overflow-hidden rounded-2xl border border-border bg-cream/85 shadow-soft">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-sand/35 p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <Medallion
                  className="h-14 w-12"
                  glyph={glyph}
                  patternId={`thread-header-${thread.key}`}
                  tone={tone}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl leading-tight text-ink">
                      {seller.shop}
                    </h2>
                    {seller.is_verified ? <Badge tone="teal">Verified</Badge> : null}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <StarRating rating={Number(seller.rating_avg || 0).toFixed(1)} />
                    <span>· {seller.rating_count} reviews</span>
                  </div>
                </div>
              </div>
              <Link
                className="btn-ghost border border-border !px-4 !py-2 text-sm"
                href={`/seller/${seller.slug}`}
              >
                Visit stall
              </Link>
            </header>

            <div className="space-y-4 p-4 sm:p-6">
              <div className="mx-auto max-w-md rounded-full border border-gold/25 bg-gold/10 px-4 py-2 text-center text-xs font-semibold text-ink-soft">
                Conversation started about {listing.title}
              </div>
              {thread.messages.map((message) => {
                const mine = message.sender === user.user_id;
                return (
                  <div
                    className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    key={message.inquiry_id}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
                        mine
                          ? "rounded-br-md bg-brand text-parchment"
                          : "rounded-bl-md border border-border bg-sand/45 text-ink"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{message.message}</p>
                      <p
                        className={`mt-1 text-[0.65rem] ${
                          mine ? "text-cream/60" : "text-ink-soft/60"
                        }`}
                      >
                        {formatMessageTime(message.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form
              className="border-t border-border bg-sand/25 p-4 sm:p-5"
              onSubmit={handleReply}
            >
              <label className="sr-only" htmlFor="message">
                Write a message
              </label>
              <textarea
                className="input-market min-h-24 resize-y"
                id="message"
                onChange={(event) => setReply(event.target.value)}
                placeholder={`Ask ${seller.name.split(" ")[0]} about the ${listing.title.toLowerCase()}...`}
                value={reply}
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-ink-soft">
                  Keep payment and delivery details in this thread.
                </p>
                <button
                  className="btn-primary !px-5 !py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={sending || !reply.trim()}
                  type="submit"
                >
                  {sending ? "Sending..." : "Send message"}
                </button>
              </div>
              {error ? (
                <p className="mt-3 text-xs font-semibold text-ruby">{error}</p>
              ) : null}
            </form>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-border bg-cream/85 p-5 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
                About this find
              </p>
              <Link className="mt-3 flex gap-4" href={`/listing/${listing.slug}`}>
                <Medallion
                  className="h-20 w-16"
                  glyph={glyph}
                  patternId={`thread-listing-${listing.listing_id}`}
                  tone={tone}
                />
                <div className="min-w-0">
                  <h3 className="font-display text-2xl leading-tight text-ink">
                    {listing.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-soft">{listing.location}</p>
                  <PriceTag className="mt-2">
                    {Number(listing.price).toLocaleString("en-US", {
                      style: "currency",
                      currency: "EGP",
                      maximumFractionDigits: 0,
                    })}
                  </PriceTag>
                </div>
              </Link>
              <Link className="btn-secondary mt-4 w-full" href={`/checkout?listing=${listing.slug}`}>
                Buy this find
              </Link>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">Stay protected</p>
              <p className="mt-1">
                Pay inside Ittifaq so the order and conversation stay linked. If a seller
                asks you to move the deal elsewhere, pause and report it.
              </p>
              <Link
                className="mt-3 inline-flex items-center gap-1.5 font-bold text-brand"
                href="/trust-safety"
              >
                Safety guide <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-border bg-cream/70 p-5">
              <TrustStrip items={["Saved thread", "Verified seller", "Report concern"]} />
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
