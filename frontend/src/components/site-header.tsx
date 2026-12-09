"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import {
  cartCount,
  getCartSnapshot,
  getEmptyCartSnapshot,
  subscribeToCart,
} from "@/lib/cart";
import { getUnreadMessageCount, onActivityChanged } from "@/lib/messages";
import { getUnreadNotificationCount } from "@/lib/notifications";

import { useAuth } from "./auth/auth-provider";
import { ChevronDown, ShieldCheck } from "./icons";
import { LanguageToggle } from "./language-toggle";
import { PlatformTag } from "./platform-tag";

const navCategories = [
  { slug: "", label: "All finds" },
  { slug: "home-living", label: "Home & Living" },
  { slug: "devices", label: "Devices" },
  { slug: "fashion", label: "Fashion" },
  { slug: "vehicles", label: "Vehicles" },
  { slug: "services", label: "Services" },
  { slug: "collectibles", label: "Collectibles" },
];

const links = [
  { href: "/browse", label: "Browse" },
  { href: "/orders", label: "Orders" },
  { href: "/help", label: "Help" },
];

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
    <span
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-charcoal text-white ${className}`}
    >
      <svg
        aria-hidden="true"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
        viewBox="0 0 24 24"
      >
        <path d="M4 9h16M6 9v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9" />
        <path d="M9 9V6a3 3 0 0 1 6 0v3M12 13v3" />
      </svg>
    </span>
  );
}

function SearchForm({ className = "" }: { className?: string }) {
  return (
    <form
      action="/browse"
      className={`flex h-11 items-center gap-2 rounded-full border border-line bg-mist px-2 transition focus-within:border-teal focus-within:bg-cream ${className}`}
      method="get"
      role="search"
    >
      <span className="relative flex shrink-0 items-center">
        <select
          aria-label="Category"
          className="h-8 max-w-[7.25rem] appearance-none rounded-full bg-transparent py-0 pl-3 pr-7 text-xs font-semibold text-charcoal outline-none"
          defaultValue=""
          name="category"
        >
          <option value="">All categories</option>
          {navCategories
            .filter((category) => category.slug)
            .map((category) => (
              <option key={category.slug} value={category.slug}>
                {category.label}
              </option>
            ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-ink-soft" />
      </span>
      <span aria-hidden="true" className="h-5 w-px bg-line" />
      <input
        aria-label="Search the market"
        className="min-w-0 flex-1 bg-transparent text-sm text-charcoal outline-none placeholder:text-ink-soft/70"
        name="q"
        placeholder="Search the market"
        type="search"
      />
      <button
        aria-label="Search"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-charcoal text-white transition hover:bg-charcoal-deep"
        type="submit"
      >
        <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.7" />
          <path d="m16 16 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
        </svg>
      </button>
    </form>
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
      className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-soft transition hover:bg-mist hover:text-charcoal"
      href={href}
      title={showBadge ? `${label} (${count})` : label}
    >
      {children}
      {showBadge ? (
        <span
          className={`absolute -right-0.5 -top-0.5 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full px-1 text-[0.6rem] font-bold leading-none ring-2 ring-cream ${badgeTones[badgeTone]}`}
        >
          {displayCount}
        </span>
      ) : null}
    </Link>
  );
}

function ProfileMenu() {
  const router = useRouter();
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
        aria-label="Open account menu"
        className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-line bg-cream py-1 pl-1 pr-2.5 text-sm font-medium text-charcoal transition hover:border-charcoal/30 hover:bg-mist"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-teal-soft text-xs font-bold text-teal-deep">
          {initialsFor(user.user_name)}
        </span>
        <span className="hidden max-w-20 truncate lg:inline">
          {user.user_name.split(" ")[0]}
        </span>
        <ChevronDown className={`h-4 w-4 text-ink-soft transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open ? (
        <div
          className="absolute right-0 top-[calc(100%+0.6rem)] z-50 w-60 overflow-hidden rounded-2xl border border-line bg-cream text-charcoal shadow-card"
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
              { href: "/account", label: "Account" },
              { href: "/orders", label: "Your orders" },
              { href: "/account/reviews", label: "Your reviews" },
              { href: "/settings", label: "Settings" },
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
              className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-error transition hover:bg-error/10"
              onClick={handleSignOut}
              role="menuitem"
              type="button"
            >
              Sign out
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
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const cartEntries = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getEmptyCartSnapshot,
  );
  const cartItems = cartCount(cartEntries);
  const messageBadge = user ? unreadMessages : 0;
  const notificationBadge = user ? unreadNotifications : 0;

  useEffect(() => {
    if (!ready || !user) return;

    let active = true;
    const load = () => {
      Promise.all([getUnreadMessageCount(), getUnreadNotificationCount()])
        .then(([messages, notifications]) => {
          if (!active) return;
          setUnreadMessages(messages);
          setUnreadNotifications(notifications);
        })
        .catch(() => {
          // Leave the last known counts in place if the network is unavailable.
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

  return (
    <header className="sticky top-0 z-50 text-charcoal">
      <div className="bg-green-deep text-white">
        <div className="mx-auto flex min-h-9 max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-1.5 text-center text-[0.68rem] font-semibold tracking-[0.01em] sm:px-6 lg:px-10">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Buyer protection on every order</span>
          <span aria-hidden="true" className="hidden text-white/40 sm:inline">·</span>
          <span className="hidden text-white/80 sm:inline">Secure payments · 48-hour support</span>
          <PlatformTag className="ml-1" source="Vinted" />
        </div>
      </div>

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

          <SearchForm className="ml-2 hidden w-full max-w-2xl flex-1 md:flex" />

          <div className="ml-auto flex items-center gap-1.5">
            <div className="hidden items-center gap-1 xl:flex">
              <IconLink href="/favorites" label="Saved finds">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <path
                    d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                  />
                </svg>
              </IconLink>
              <IconLink badgeTone="copper" count={cartItems} href="/cart" label="Cart">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <path d="M5 7h14l-1.5 12h-11L5 7Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
                  <path d="M9 7a3 3 0 0 1 6 0" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </IconLink>
              <IconLink
                badgeTone="teal"
                count={messageBadge}
                href="/messages"
                label="Messages"
              >
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <path d="M4 6h16v11H9l-5 4V6Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
                </svg>
              </IconLink>
              <IconLink
                badgeTone="gold"
                count={notificationBadge}
                href="/notifications"
                label="Notifications"
              >
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <path d="M6 16h12l-1.5-2V9a4.5 4.5 0 0 0-9 0V5L6 16Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
                  <path d="M10 19h4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
                </svg>
              </IconLink>
            </div>

            <Link
              className="hidden h-10 shrink-0 items-center gap-2 rounded-full bg-copper px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-copper-deep sm:inline-flex"
              href="/sell"
            >
              <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
                <path d="M12 5v14M5 12h14" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
              </svg>
              Sell an item
            </Link>

            <LanguageToggle />

            {!ready ? (
              <span
                aria-hidden="true"
                className="hidden h-10 w-24 animate-pulse rounded-full border border-line bg-mist sm:block"
              />
            ) : user ? (
              <ProfileMenu />
            ) : (
              <Link
                className="hidden shrink-0 rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition hover:bg-mist hover:text-charcoal sm:inline-flex"
                href="/login"
              >
                Sign in
              </Link>
            )}

            <button
              aria-controls="mobile-menu"
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-line bg-cream text-charcoal transition hover:bg-mist lg:hidden"
              onClick={() => setOpen((value) => !value)}
              type="button"
            >
              <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
                {open ? (
                  <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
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
          <PlatformTag className="mr-2" source="Etsy" />
          {navCategories.map((category) => (
            <Link
              className="whitespace-nowrap rounded-full px-3 py-2.5 text-[0.8rem] font-semibold text-ink-soft transition hover:bg-mist hover:text-charcoal"
              href={category.slug ? `/browse?category=${category.slug}` : "/browse"}
              key={category.slug || "all"}
            >
              {category.label}
            </Link>
          ))}
          <div className="ml-auto flex items-center gap-1 border-l border-line pl-2">
            {links.slice(1).map((link) => (
              <Link
                className="whitespace-nowrap rounded-full px-3 py-2 text-[0.78rem] font-medium text-ink-soft transition hover:bg-mist hover:text-charcoal"
                href={link.href}
                key={link.href}
              >
                {link.label}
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
              <p className="field-label">Shop by category</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {navCategories.map((category) => (
                  <Link
                    className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-semibold text-charcoal transition hover:border-charcoal/25 hover:bg-mist"
                    href={category.slug ? `/browse?category=${category.slug}` : "/browse"}
                    key={category.slug || "all"}
                    onClick={() => setOpen(false)}
                  >
                    {category.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[
                {
                  href: "/favorites",
                  label: "Saved",
                  count: 0,
                  tone: "bg-teal text-white",
                },
                {
                  href: "/cart",
                  label: "Cart",
                  count: cartItems,
                  tone: "bg-copper text-white",
                },
                {
                  href: "/messages",
                  label: "Messages",
                  count: messageBadge,
                  tone: "bg-teal text-white",
                },
                {
                  href: "/notifications",
                  label: "Alerts",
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
                      className={`grid h-4 min-w-4 place-items-center rounded-full px-1 text-[0.6rem] font-bold leading-none ${item.tone}`}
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
                  <Link className="btn-secondary" href="/account" onClick={() => setOpen(false)}>
                    Account settings
                  </Link>
                  <button
                    className="btn-secondary"
                    onClick={async () => {
                      setOpen(false);
                      await signOut();
                    }}
                    type="button"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <Link className="btn-secondary" href="/login" onClick={() => setOpen(false)}>
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
