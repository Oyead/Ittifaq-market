"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import { MarketShell, PageIntro } from "@/components/market-shell";
import { Badge, Breadcrumbs, EmptyState, TrustStrip } from "@/components/ui";
import { announceActivityChanged } from "@/lib/messages";
import {
  formatNotificationTime,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type ApiNotification,
} from "@/lib/notifications";

const toneMap = {
  message: "clay",
  order: "teal",
  review: "ruby",
  listing: "gold",
  system: "gold",
} as const;

const labelMap = {
  message: "Message",
  order: "Order",
  review: "Review",
  listing: "Listing",
  system: "Notice",
} as const;

export function NotificationsContent() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  useEffect(() => {
    if (!ready || !user) return;
    let active = true;

    getNotifications()
      .then((items) => {
        if (active) setNotifications(items);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load your notifications.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user]);

  const unread = notifications.filter((notification) => !notification.read_at).length;

  function handleMarkAll() {
    setNotifications((current) =>
      current.map((notification) => ({
        ...notification,
        read_at: notification.read_at ?? new Date().toISOString(),
      })),
    );
    markAllNotificationsRead()
      .then(() => announceActivityChanged())
      .catch(() => {
        // Keep the optimistic state; the next load will reconcile it.
      });
  }

  function handleOpen(notification: ApiNotification) {
    if (notification.read_at) return;
    setNotifications((current) =>
      current.map((item) =>
        item.notification_id === notification.notification_id
          ? { ...item, read_at: new Date().toISOString() }
          : item,
      ),
    );
    markNotificationRead(notification.notification_id)
      .then(() => announceActivityChanged())
      .catch(() => {
        // Keep the optimistic state; the next load will reconcile it.
      });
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

  return (
    <MarketShell>
      <PageIntro
        actions={
          <button
            className="btn-secondary disabled:cursor-not-allowed disabled:opacity-50"
            disabled={unread === 0}
            onClick={handleMarkAll}
            type="button"
          >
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
                  index === 0
                    ? "border-gold/70 bg-gold/20 text-ink"
                    : "border-border bg-cream/60 text-ink-soft"
                }`}
                key={filter}
              >
                {filter}
              </span>
            ))}
          </div>
          {unread > 0 ? <Badge tone="ruby">{unread} unread</Badge> : null}
        </div>

        {error ? (
          <p className="mt-6 rounded-2xl border border-ruby/30 bg-error/5 p-4 text-sm font-semibold text-ruby">
            {error}
          </p>
        ) : null}

        {loading ? (
          <div className="mt-6 space-y-3">
            <div className="h-28 animate-pulse rounded-2xl bg-brand/10" />
            <div className="h-28 animate-pulse rounded-2xl bg-brand/10" />
          </div>
        ) : notifications.length > 0 ? (
          <div className="mt-6 space-y-3">
            {notifications.map((notification) => (
              <Link
                className={`group flex gap-4 rounded-2xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-soft ${
                  notification.read_at
                    ? "border-border bg-cream/65"
                    : "border-gold/35 bg-cream/90"
                }`}
                href={notification.href || "/notifications"}
                key={notification.notification_id}
                onClick={() => handleOpen(notification)}
              >
                <span
                  className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                    notification.read_at
                      ? "bg-sandstone/60"
                      : "bg-gold shadow-[0_0_0_4px_rgba(224,169,78,0.16)]"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="font-display text-2xl leading-tight text-ink transition group-hover:text-brand">
                      {notification.title}
                    </h2>
                    <span className="text-xs text-ink-soft">
                      {formatNotificationTime(notification.created_at)}
                    </span>
                  </div>
                  {notification.body ? (
                    <p className="mt-1 text-sm leading-6 text-ink-soft">{notification.body}</p>
                  ) : null}
                  <div className="mt-3">
                    <Badge tone={toneMap[notification.kind]}>
                      {labelMap[notification.kind]}
                    </Badge>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            body="Replies, order updates, and saved-find alerts will appear here as they happen."
            className="mt-6"
            title="Nothing new right now."
          />
        )}

        <div className="mt-8 rounded-2xl border border-border bg-cream/70 p-5 text-sm leading-6 text-ink-soft">
          <p className="font-bold text-ink">Too many alerts?</p>
          <p className="mt-1">
            You can pause price-drop alerts and saved-find reminders from Account settings.
          </p>
          <Link
            className="mt-2 inline-flex items-center gap-1.5 font-bold text-brand"
            href="/account"
          >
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
