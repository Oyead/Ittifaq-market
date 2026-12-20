"use client";

import { Link, useRouter } from "@/i18n/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import { LoadingScreen } from "@/components/loading-screen";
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
  const locale = useLocale();
  const t = useTranslations("Ui.Messages");
  const tCommon = useTranslations("Common");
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
          setError(err instanceof Error ? err.message : t("loadError"));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user, t]);

  const unread = threads.reduce((total, thread) => total + thread.unread, 0);

  if (!ready || !user) {
    return (
      <MarketShell>
        <LoadingScreen message={t("opening")} />
      </MarketShell>
    );
  }

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/browse">
            {t("findSeller")}
          </Link>
        }
        description={t("description")}
        eyebrow={t("eyebrow")}
        title={t("title")}
      >
        <Breadcrumbs items={[{ label: tCommon("home"), href: "/" }, { label: tCommon("messages") }]} />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-xl border border-gold/70 bg-gold/20 px-4 py-2 text-sm font-semibold text-ink">
                  {t("filterAll")}
                </span>
                <span className="rounded-xl border border-border bg-cream/60 px-4 py-2 text-sm font-semibold text-ink-soft">
                  {t("filterBuying")}
                </span>
                <span className="rounded-xl border border-border bg-cream/60 px-4 py-2 text-sm font-semibold text-ink-soft">
                  {t("filterSelling")}
                </span>
              </div>
              {unread > 0 ? <Badge tone="ruby">{t("unreadCount", { count: unread })}</Badge> : null}
            </div>

            <label className="mt-5 block">
              <span className="sr-only">{t("searchAria")}</span>
              <input
                className="input-market"
                placeholder={t("searchPlaceholder")}
                type="search"
              />
            </label>

            {error ? (
              <p className="mt-6 rounded-2xl border border-ruby/30 bg-error/5 p-4 text-sm font-semibold text-ruby">
                {error}
              </p>
            ) : null}

            {loading ? (
              <LoadingScreen compact message={t("loading")} />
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
                            {formatMessageTime(thread.last_at, locale)}
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="line-clamp-1 text-sm text-ink-soft">
                            {thread.last_message}
                          </p>
                          {thread.unread > 0 ? (
                            <span className="grid h-6 min-w-6 shrink-0 place-items-center rounded-xl bg-error px-1.5 text-xs font-bold text-cream">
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
                body={t("emptyBody")}
                className="mt-5"
                title={t("emptyTitle")}
              />
            )}
          </section>

          <aside className="space-y-4 lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-gold/35 bg-brand p-6 text-parchment shadow-card">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
                {t("asideEyebrow")}
              </p>
              <h2 className="mt-2 font-display text-3xl leading-tight text-cream">
                {t("asideTitle")}
              </h2>
              <p className="mt-3 text-sm leading-7 text-cream/75">
                {t("asideBody")}
              </p>
              <div className="mt-5">
                <TrustStrip
                  items={[t("trust1"), t("trust2"), t("trust3")]}
                  tone="dark"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">{t("keepTitle")}</p>
              <p className="mt-1">{t("keepBody")}</p>
              <Link
                className="mt-3 inline-flex items-center gap-1.5 font-bold text-brand"
                href="/trust-safety"
              >
                {t("safetyGuide")} <ArrowRight />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
