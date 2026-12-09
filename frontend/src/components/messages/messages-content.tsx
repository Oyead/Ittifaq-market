"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import { MarketShell, PageIntro } from "@/components/market-shell";
import type { MarketGlyphName } from "@/components/ornaments";
import { Badge, Breadcrumbs, EmptyState, Medallion, TrustStrip } from "@/components/ui";
import {
  formatMessageTime,
  getMessageThreads,
  type MessageThread,
} from "@/lib/messages";
import type { MarketTone } from "@/lib/marketplace";

export function MessagesContent() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  useEffect(() => {
    if (!ready || !user) return;
    let active = true;

    getMessageThreads()
      .then((next) => {
        if (active) setThreads(next);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load your messages.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user]);

  const unread = threads.reduce((total, thread) => total + thread.unread, 0);

  if (!ready || !user) {
    return (
      <MarketShell>
        <div className="page-measure py-16">
          <div className="h-40 animate-pulse rounded-2xl bg-brand/10" />
        </div>
      </MarketShell>
    );
  }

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
                <span className="rounded-full border border-border bg-cream/60 px-4 py-2 text-sm font-semibold text-ink-soft">
                  Buying
                </span>
                <span className="rounded-full border border-border bg-cream/60 px-4 py-2 text-sm font-semibold text-ink-soft">
                  Selling
                </span>
              </div>
              {unread > 0 ? <Badge tone="ruby">{unread} unread</Badge> : null}
            </div>

            <label className="mt-5 block">
              <span className="sr-only">Search conversations</span>
              <input
                className="input-market"
                placeholder="Search conversations..."
                type="search"
              />
            </label>

            {error ? (
              <p className="mt-6 rounded-2xl border border-ruby/30 bg-error/5 p-4 text-sm font-semibold text-ruby">
                {error}
              </p>
            ) : null}

            {loading ? (
              <div className="mt-5 space-y-3">
                <div className="h-24 animate-pulse rounded-2xl bg-brand/10" />
                <div className="h-24 animate-pulse rounded-2xl bg-brand/10" />
                <div className="h-24 animate-pulse rounded-2xl bg-brand/10" />
              </div>
            ) : threads.length > 0 ? (
              <div className="mt-5 space-y-3">
                {threads.map((thread) => {
                  const glyph = (thread.listing.glyph || "home") as MarketGlyphName;
                  const tone = (thread.listing.tone || "clay") as MarketTone;
                  return (
                    <Link
                      className="group flex gap-4 rounded-2xl border border-border bg-cream/80 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-soft sm:p-5"
                      href={`/messages/${thread.key}`}
                      key={thread.key}
                    >
                      <Medallion
                        className="h-16 w-14"
                        glyph={glyph}
                        patternId={`thread-${thread.key}`}
                        tone={tone}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h2 className="font-display text-2xl leading-tight text-ink transition group-hover:text-brand">
                              {thread.other_user.shop}
                            </h2>
                            <p className="mt-0.5 text-xs text-ink-soft">
                              {thread.listing.title}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs text-ink-soft">
                            {formatMessageTime(thread.last_at)}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="line-clamp-1 text-sm text-ink-soft">
                            {thread.last_message}
                          </p>
                          {thread.unread > 0 ? (
                            <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-error px-1.5 text-xs font-bold text-cream">
                              {thread.unread}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                body="When you contact a seller, or a buyer contacts you, the conversation will appear here."
                className="mt-5"
                title="No conversations yet."
              />
            )}
          </section>

          <aside className="space-y-4 lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-gold/35 bg-brand p-6 text-parchment shadow-card">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
                A good thread
              </p>
              <h2 className="mt-2 font-display text-3xl leading-tight text-cream">
                Ask directly, decide kindly.
              </h2>
              <p className="mt-3 text-sm leading-7 text-cream/75">
                Ask about marks, measurements, pickup, or the story behind a piece. A clear
                question is often the beginning of a good deal.
              </p>
              <div className="mt-5">
                <TrustStrip
                  items={["Saved messages", "Order linked", "Report a concern"]}
                  tone="dark"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">Keep it in the market.</p>
              <p className="mt-1">
                Never share card details or pay outside Ittifaq. If someone asks you to,
                report the conversation.
              </p>
              <Link
                className="mt-3 inline-flex items-center gap-1.5 font-bold text-brand"
                href="/trust-safety"
              >
                Safety guide <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
