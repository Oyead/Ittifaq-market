import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import { Badge, Breadcrumbs, TrustStrip } from "@/components/ui";
import { notifications } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Order updates, seller replies, and price drops.",
};

const toneMap = {
  teal: "teal",
  clay: "clay",
  gold: "gold",
  ruby: "ruby",
} as const;

export default function NotificationsPage() {
  const unread = notifications.filter((notification) => notification.unread).length;

  return (
    <MarketShell>
      <PageIntro
        actions={
          <button className="btn-secondary" type="button">
            Mark all as read
          </button>
        }
        description="The small signals that keep a deal moving: a reply, a price drop, a parcel on the way."
        eyebrow="The latest"
        title="Notifications."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Notifications" }]} />
      </PageIntro>

      <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {["All", "Unread", "Orders", "Messages", "Saved finds"].map((filter, index) => (
              <span
                className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                  index === 0 ? "border-gold/70 bg-gold/20 text-ink" : "border-terracotta/20 bg-cream/60 text-ink-soft"
                }`}
                key={filter}
              >
                {filter}
              </span>
            ))}
          </div>
          {unread > 0 ? <Badge tone="ruby">{unread} unread</Badge> : null}
        </div>

        <div className="mt-6 space-y-3">
          {notifications.map((notification) => (
            <Link
              className={`group flex gap-4 rounded-2xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-market ${
                notification.unread ? "border-gold/35 bg-cream/90" : "border-terracotta/15 bg-cream/65"
              }`}
              href={notification.href}
              key={notification.id}
            >
              <span
                className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                  notification.unread ? "bg-gold shadow-[0_0_0_4px_rgba(224,169,78,0.16)]" : "bg-sandstone/60"
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="font-display text-2xl leading-tight text-ink transition group-hover:text-terracotta">
                    {notification.title}
                  </h2>
                  <span className="text-xs text-ink-soft">{notification.time}</span>
                </div>
                <p className="mt-1 text-sm leading-6 text-ink-soft">{notification.body}</p>
                <div className="mt-3">
                  <Badge tone={toneMap[notification.tone as keyof typeof toneMap]}>{notification.tone === "teal" ? "Order" : notification.tone === "clay" ? "Message" : notification.tone === "gold" ? "Market" : "Review"}</Badge>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-terracotta/15 bg-cream/70 p-5 text-sm leading-6 text-ink-soft">
          <p className="font-bold text-ink">Too many lanterns?</p>
          <p className="mt-1">You can pause price-drop alerts and saved-find reminders from Account settings.</p>
          <Link className="mt-2 inline-flex items-center gap-1.5 font-bold text-terracotta" href="/account">
            Manage notifications <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5">
          <TrustStrip items={["Order updates", "Seller replies", "Price drops"]} />
        </div>
      </div>
    </MarketShell>
  );
}
