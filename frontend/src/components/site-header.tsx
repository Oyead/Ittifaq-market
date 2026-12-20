"use client";

import {Link, useRouter} from "@/i18n/navigation";
import {useTranslations} from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import { playNewMessageSound, playNotificationSound } from "@/lib/sounds";
import {
  cartCount,
  getCartSnapshot,
  getEmptyCartSnapshot,
  subscribeToCart,
} from "@/lib/cart";
import { getUnreadMessageCount, onActivityChanged } from "@/lib/messages";
import { getUnreadNotificationCount } from "@/lib/notifications";
import { getFavoriteCount } from "@/lib/favorites";
import { LISTING_SAVED_EVENT } from "@/lib/listing-events";

import { useAuth } from "./auth/auth-provider";
import {
  Bell,
  Heart,
  MessagesCircle,
  ShoppingCart,
} from "./asset-icons";
import { ChevronDown } from "./icons";
import { LanguageToggle } from "./language-toggle";
import { SearchForm } from "./search-form";
import { PlatformTag } from "./platform-tag";



const navCategorySlugs = ["", "home-living", "devices", "fashion", "vehicles", "services", "collectibles"] as const;
const navLinks = [
  { href: "/browse", key: "browse" },
  { href: "/orders", key: "orders" },
  { href: "/help", key: "help" },
] as const;

function initialsFor(name: string): string {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  return initials || "?";
}

function BrandMark({ className = "" }: { className?: string }) {
  return (
    <img
      alt=""
      aria-hidden="true"
      className={`h-9 w-9 shrink-0 rounded-xl object-contain ${className}`}
      height={36}
      src="/favicon-96x96.png"
      width={36}
    />
  );
}



const badgeTones = {
  copper: "bg-copper text-white",
  teal: "bg-teal text-white",
  gold: "bg-gold text-charcoal",
} as const;

function IconLink({
  href,
  label,
  children,
  count,
  badgeTone = "teal",
}: {
  href: string;
  label: string;
  children: ReactNode;
  count?: number;
  badgeTone?: keyof typeof badgeTones;
}) {
  const showBadge = typeof count === "number" && count > 0;
  const displayCount = showBadge && count > 99 ? "99+" : count;

  return (
    <Link
      aria-label={showBadge ? `${label}, ${count}` : label}
      className="relative grid h-10 w-10 shrink-0 place-items-center rounded-lg text-ink-soft transition hover:bg-mist hover:text-charcoal"
      href={href}
      title={showBadge ? `${label} (${count})` : label}
    >
      {children}
      {showBadge ? (
        <span
          className={`absolute -end-0.5 -top-0.5 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-md px-1 text-[0.6rem] font-bold leading-none ring-2 ring-cream ${badgeTones[badgeTone]}`}
        >
          {displayCount}
        </span>
      ) : null}
    </Link>
  );
}

function ProfileMenu() {
  const router = useRouter();
  const t = useTranslations("Common");
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!user) return null;

  async function handleSignOut() {
    setOpen(false);
    await signOut();
    router.push("/");
  }

  return (
    <div className="relative hidden sm:block" ref={containerRef}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t("openAccountMenu")}
        className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-line bg-cream py-1 ps-1 pe-2.5 text-sm font-medium text-charcoal transition hover:border-charcoal/30 hover:bg-mist"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="grid h-8 w-8 place-items-center rounded-md bg-teal-soft text-xs font-bold text-teal-deep">
          {initialsFor(user.user_name)}
        </span>
        <span className="hidden max-w-20 truncate lg:inline">
          {user.user_name.split(" ")[0]}
        </span>
        <ChevronDown className={`h-4 w-4 text-ink-soft transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div
          className="absolute end-0 top-[calc(100%+0.6rem)] z-50 w-60 overflow-hidden rounded-2xl border border-line bg-cream text-charcoal shadow-card"
          role="menu"
        >
          <div className="border-b border-line px-4 py-3">
            <p className="truncate font-semibold text-charcoal">{user.user_name}</p>
            <p className="truncate text-xs text-ink-soft">
              {user.user_email ?? user.phone}
            </p>
          </div>
          <div className="p-1.5">
            {[
              { href: "/account", label: t("account") },
              { href: "/orders", label: t("yourOrders") },
              { href: "/account/reviews", label: t("yourReviews") },
              { href: "/settings", label: t("settings") },
            ].map((item) => (
              <Link
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink-soft transition hover:bg-mist hover:text-charcoal"
                href={item.href}
                key={item.href}
                onClick={() => setOpen(false)}
                role="menuitem"
              >
                {item.label}
              </Link>
            ))}
            <button
              className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-start text-sm font-semibold text-error transition hover:bg-error/10"
              onClick={handleSignOut}
              role="menuitem"
              type="button"
            >
              {t("signOut")}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { user, ready, signOut } = useAuth();
  const t = useTranslations("Common");
  const tu = useTranslations("Ui.Header");
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [favoriteCount, setFavoriteCount] = useState(0);
  const previousCounts = useRef<{ messages: number | null; notifications: number | null }>({
    messages: null,
    notifications: null,
  });
  const cartEntries = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getEmptyCartSnapshot,
  );
  const cartItems = cartCount(cartEntries);
  const messageBadge = user ? unreadMessages : 0;
  const notificationBadge = user ? unreadNotifications : 0;
  const favoriteBadge = user ? favoriteCount : 0;

  useEffect(() => {
    if (!ready || !user) return;

    let active = true;
    const load = () => {
      Promise.allSettled([
        getUnreadMessageCount(),
        getUnreadNotificationCount(),
        getFavoriteCount(),
      ]).then(([messages, notifications, favorites]) => {
        if (!active) return;
        if (messages.status === "fulfilled") {
          const previous = previousCounts.current.messages;
          if (previous !== null && messages.value > previous) {
            playNewMessageSound();
          }
          previousCounts.current.messages = messages.value;
          setUnreadMessages(messages.value);
        }
        if (notifications.status === "fulfilled") {
          const previous = previousCounts.current.notifications;
          if (previous !== null && notifications.value > previous) {
            playNotificationSound();
          }
          previousCounts.current.notifications = notifications.value;
          setUnreadNotifications(notifications.value);
        }
        if (favorites.status === "fulfilled") {
          setFavoriteCount(favorites.value);
        }
      });
    };

    load();
    const stopListening = onActivityChanged(load);
    window.addEventListener("focus", load);
    const interval = window.setInterval(load, 60_000);

    return () => {
      active = false;
      stopListening();
      window.removeEventListener("focus", load);
      window.clearInterval(interval);
    };
  }, [ready, user]);

  useEffect(() => {
    if (!user) return;

    const refreshFavorites = () => {
      getFavoriteCount()
        .then(setFavoriteCount)
        .catch(() => {
          // Keep the last known count if the network is unavailable.
        });
    };

    window.addEventListener(LISTING_SAVED_EVENT, refreshFavorites);
    return () => window.removeEventListener(LISTING_SAVED_EVENT, refreshFavorites);
  }, [user]);

  return (
    <header className="sticky top-0 z-50 text-charcoal">


      <div className="relative z-20 border-b border-line bg-cream/95 shadow-[0_1px_0_rgba(43,47,54,0.03)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:h-[4.5rem] lg:px-10">
          <Link
            className="group flex shrink-0 items-center gap-2.5"
            href="/"
            onClick={() => setOpen(false)}
          >
            <BrandMark className="transition group-hover:bg-charcoal-deep" />
            <span className="font-display text-2xl font-semibold leading-none tracking-tight text-charcoal">
              Ittifaq
            </span>
          </Link>

          <SearchForm className="hidden w-full max-w-2xl flex-1 md:flex" />

          <div className="ms-auto flex items-center gap-1.5">
            <div className="hidden items-center gap-1 xl:flex">
              <IconLink count={favoriteBadge} href="/favorites" label={tu("savedFinds")}>
                <Heart className="text-[1.25rem]" />
              </IconLink>
              <IconLink badgeTone="copper" count={cartItems} href="/cart" label={t("cart")}>
                <ShoppingCart className="text-[1.25rem]" />
              </IconLink>
              <IconLink
                badgeTone="teal"
                count={messageBadge}
                href="/messages"
                label={t("messages")}
              >
                <MessagesCircle className="text-[1.25rem]" />
              </IconLink>
              <IconLink
                badgeTone="gold"
                count={notificationBadge}
                href="/notifications"
                label={t("notifications")}
              >
                <Bell className="text-[1.25rem]" />
              </IconLink>
            </div>

          <Link
            className="ms-1 hidden h-10 shrink-0 items-center gap-2 rounded-lg bg-copper px-4 text-sm font-bold text-white transition hover:bg-copper-deep sm:inline-flex"
            href="/sell"
          >
            <svg aria-hidden="true" className="shrink-0" fill="none" viewBox="0 0 24 24" style={{ width: "1em", height: "1em" }}>
              <path d="M12 5v14M5 12h14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
            </svg>
            {tu("sell")}
          </Link>

            <LanguageToggle />

            {!ready ? (
              <span
                aria-hidden="true"
                className="hidden h-10 w-24 animate-pulse rounded-xl border border-line bg-mist sm:block"
              />
            ) : user ? (
              <ProfileMenu />
            ) : (
              <Link
                className="hidden shrink-0 rounded-xl px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-mist hover:text-charcoal sm:inline-flex"
                href="/login"
              >
                {tu("signIn")}
              </Link>
            )}

            <button
              aria-controls="mobile-nav"
              aria-expanded={open}
              aria-label={open ? tu("closeMenu") : tu("openMenu")}
              className="grid h-10 w-10 place-items-center rounded-lg border border-line bg-cream text-[1.25rem] text-charcoal transition hover:bg-mist md:hidden"
              onClick={() => setOpen((value) => !value)}
              type="button"
            >
              <svg aria-hidden="true" className="shrink-0" fill="none" viewBox="0 0 24 24" style={{ width: "1em", height: "1em" }}>
                {open ? (
                  <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
                )}
              </svg>
            </button>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl gap-2 px-4 pb-3 sm:px-6 md:hidden">
          <SearchForm className="w-full" />
        </div>
      </div>

      <div className="relative z-10 hidden border-b border-line bg-cream/95 backdrop-blur-md md:block">
        <div className="rail-scroll mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6 lg:px-10">
          <PlatformTag className="me-2" source="Etsy" />
          {navCategorySlugs.map((slug) => (
            <Link
              className="whitespace-nowrap rounded-xl px-3 py-2.5 text-[0.8rem] font-semibold text-ink-soft transition hover:bg-mist hover:text-charcoal"
              href={slug ? `/browse?category=${slug}` : "/browse"}
              key={slug || "all"}
            >
              {tu(`categories.${slug || "all"}`)}
            </Link>
          ))}
          <div className="ms-auto flex items-center gap-1 border-s border-line ps-2">
            {navLinks.slice(1).map((link) => (
              <Link
                className="whitespace-nowrap rounded-xl px-3 py-2 text-[0.78rem] font-medium text-ink-soft transition hover:bg-mist hover:text-charcoal"
                href={link.href}
                key={link.href}
              >
                {t(link.key)}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {open ? (
        <div
          className="relative max-h-[calc(100vh-8rem)] overflow-y-auto border-b border-line bg-cream lg:hidden"
          id="mobile-menu"
        >
          <div className="space-y-4 px-4 py-5 sm:px-6">
            <div>
              <p className="field-label">{tu("shopByCategory")}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {navCategorySlugs.map((slug) => (
                  <Link
                    className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-semibold text-charcoal transition hover:border-charcoal/25 hover:bg-mist"
                    href={slug ? `/browse?category=${slug}` : "/browse"}
                    key={slug || "all"}
                    onClick={() => setOpen(false)}
                  >
                    {tu(`categories.${slug || "all"}`)}
                  </Link>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[
                {
                  href: "/favorites",
                  label: tu("saved"),
                  count: favoriteBadge,
                  tone: "bg-teal text-white",
                },
                {
                  href: "/cart",
                  label: tu("cartShort"),
                  count: cartItems,
                  tone: "bg-copper text-white",
                },
                {
                  href: "/messages",
                  label: tu("messagesShort"),
                  count: messageBadge,
                  tone: "bg-teal text-white",
                },
                {
                  href: "/notifications",
                  label: tu("alerts"),
                  count: notificationBadge,
                  tone: "bg-gold text-charcoal",
                },
              ].map((item) => (
                <Link
                  className="flex items-center justify-center gap-1 rounded-xl border border-line bg-mist px-2 py-2 text-center text-xs font-semibold text-charcoal transition hover:bg-teal-soft hover:text-teal-deep"
                  href={item.href}
                  key={item.href}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                  {item.count > 0 ? (
                    <span
                      className={`grid h-4 min-w-4 place-items-center rounded-md px-1 text-[0.6rem] font-bold leading-none ${item.tone}`}
                    >
                      {item.count > 99 ? "99+" : item.count}
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>

            <div className="grid gap-2">
              <Link className="btn-primary" href="/sell" onClick={() => setOpen(false)}>
                Sell an item
              </Link>
              {user ? (
                <>
                  <Link className="btn-secondary" href="/settings" onClick={() => setOpen(false)}>
                    Settings
                  </Link>
                  <button
                    className="btn-secondary"
                    onClick={async () => {
                      setOpen(false);
                      await signOut();
                    }}
                    type="button"
                  >
                    {t("signOut")}
                  </button>
                </>
              ) : (
                <Link className="btn-secondary" href="/login" onClick={() => setOpen(false)}>
                  {tu("signIn")}
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
