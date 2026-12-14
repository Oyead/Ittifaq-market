"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import { LoadingScreen } from "@/components/loading-screen";
import { MarketShell, PageIntro } from "@/components/market-shell";
import { Badge, Breadcrumbs, TrustStrip } from "@/components/ui";

type NotificationPrefs = {
  orderUpdates: boolean;
  messages: boolean;
  savedFinds: boolean;
};

const PREFS_KEY = "ittifaq:notification-prefs";

const defaultPrefs: NotificationPrefs = {
  orderUpdates: true,
  messages: true,
  savedFinds: true,
};

function loadPrefs(): NotificationPrefs {
  if (typeof window === "undefined") return defaultPrefs;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return defaultPrefs;
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return { ...defaultPrefs, ...parsed };
  } catch {
    return defaultPrefs;
  }
}

function savePrefs(prefs: NotificationPrefs) {
  window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-border bg-cream/70 px-4 py-4 transition hover:border-gold/50">
      <div className="min-w-0">
        <p className="font-semibold text-ink">{label}</p>
        <p className="mt-1 text-sm leading-6 text-ink-soft">{description}</p>
      </div>
      <span className="relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center">
        <input
          checked={checked}
          className="peer sr-only"
          onChange={(e) => onChange(e.target.checked)}
          type="checkbox"
        />
        <span className="h-7 w-12 rounded-md bg-sandstone/40 transition peer-checked:bg-teal peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal" />
        <span className="absolute left-1 h-5 w-5 rounded-sm bg-cream shadow-sm transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export function SettingsContent() {
  const router = useRouter();
  const { user, ready, signOut } = useAuth();
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => loadPrefs());
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  function updatePref<K extends keyof NotificationPrefs>(key: K, value: NotificationPrefs[K]) {
    setPrefs((current) => {
      const next = { ...current, [key]: value };
      savePrefs(next);
      return next;
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1200);
  }

  if (!ready || !user) return <LoadingScreen message="Opening settings..." />;

  const phoneVerified = Boolean(user.phone_verified_at);
  const emailVerified = Boolean(user.email_verified_at);

  return (
    <MarketShell>
      <PageIntro
        description="Manage your account details and how Ittifaq keeps you in the loop."
        eyebrow="Your account"
        title="Settings."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Settings" }]} />
      </PageIntro>

      <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-10">
        <div className="grid gap-6">
          <section className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
                  Profile
                </p>
                <h2 className="mt-2 font-display text-3xl text-ink">{user.user_name}</h2>
                <p className="mt-2 text-sm leading-6 text-ink-soft">
                  {[user.user_email, user.phone, user.location].filter(Boolean).join(" · ")}
                </p>
              </div>
              <Link className="btn-ghost border border-border !px-4 !py-2 text-sm" href="/account">
                View account <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Badge tone={phoneVerified ? "teal" : "clay"}>
                {phoneVerified ? "Phone verified" : "Phone not verified"}
              </Badge>
              {user.user_email ? (
                <Badge tone={emailVerified ? "teal" : "clay"}>
                  {emailVerified ? "Email verified" : "Email on file"}
                </Badge>
              ) : (
                <Badge tone="clay">No email on file</Badge>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
                  Notifications
                </p>
                <h2 className="mt-2 font-display text-3xl text-ink">What you hear about.</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">
                  Choose which alerts you want to see. These preferences are saved on this device.
                </p>
              </div>
              {saved ? <span className="text-sm font-semibold text-teal">Saved</span> : null}
            </div>

            <div className="mt-5 grid gap-3">
              <ToggleRow
                checked={prefs.orderUpdates}
                description="Updates when an order is placed, confirmed, or changes status."
                label="Order updates"
                onChange={(value) => updatePref("orderUpdates", value)}
              />
              <ToggleRow
                checked={prefs.messages}
                description="Alerts when a buyer or seller sends you a new message."
                label="Messages"
                onChange={(value) => updatePref("messages", value)}
              />
              <ToggleRow
                checked={prefs.savedFinds}
                description="Price drops and reminders for listings you saved."
                label="Saved finds"
                onChange={(value) => updatePref("savedFinds", value)}
              />
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
              Session
            </p>
            <h2 className="mt-2 font-display text-3xl text-ink">Signed in on this device.</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Sign out if you are using a shared device.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                className="btn-secondary"
                onClick={async () => {
                  await signOut();
                  router.push("/");
                }}
                type="button"
              >
                Sign out
              </button>
              <Link className="btn-ghost border border-border !px-4 !py-2 text-sm" href="/help">
                Get help
              </Link>
            </div>
          </section>

          <TrustStrip items={["Your data stays private", "Secure sign-in", "You control alerts"]} />
        </div>
      </div>
    </MarketShell>
  );
}
