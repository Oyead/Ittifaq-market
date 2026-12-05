"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "./auth/auth-provider";
import { LanguageToggle } from "./language-toggle";
import { LanternIcon, MashrabiyaOverlay } from "./ornaments";

const links = [
  { href: "/browse", label: "Browse" },
  { href: "/sell", label: "Sell" },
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
        className="flex shrink-0 items-center gap-2 rounded-full border border-gold/30 bg-white/5 py-1 pl-1 pr-3 text-sm font-medium text-sandstone transition hover:border-gold/70 hover:bg-white/10 hover:text-gold cursor-pointer"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-linear-to-br from-gold to-terracotta text-xs font-bold text-cream">
          {initialsFor(user.user_name)}
        </span>
        <span className="max-w-24 truncate">
          {user.user_name.split(" ")[0]}
        </span>
        <svg
          aria-hidden="true"
          className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            d="m6 9 6 6 6-6"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.6"
          />
        </svg>
      </button>

      {open ? (
        <div
          className="absolute right-0 top-[calc(100%+0.6rem)] z-50 w-60 overflow-hidden rounded-2xl border border-gold/25 bg-night text-parchment shadow-lantern"
          role="menu"
        >
          <div className="border-b border-gold/15 px-4 py-3">
            <p className="truncate font-semibold text-cream">{user.user_name}</p>
            <p className="truncate text-xs text-sandstone/70">
              {user.user_email ?? user.phone}
            </p>
          </div>
          <div className="p-1.5">
            <Link
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-sandstone transition hover:bg-white/5 hover:text-gold"
              href="/account"
              onClick={() => setOpen(false)}
              role="menuitem"
            >
              Account
            </Link>
            <Link
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-sandstone transition hover:bg-white/5 hover:text-gold"
              href="/orders"
              onClick={() => setOpen(false)}
              role="menuitem"
            >
              Your orders
            </Link>
            <Link
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-sandstone transition hover:bg-white/5 hover:text-gold"
              href="/account/reviews"
              onClick={() => setOpen(false)}
              role="menuitem"
            >
              Your reviews
            </Link>
            <Link
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-sandstone transition hover:bg-white/5 hover:text-gold"
              href="/settings"
              onClick={() => setOpen(false)}
              role="menuitem"
            >
              Settings
            </Link>
            <button
              className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-[#eaa39d] transition hover:bg-ruby/20 hover:text-[#f5c3be] cursor-pointer"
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

  return (
    <header className="sticky top-0 z-50 border-b border-gold/20 bg-navy/95 text-parchment shadow-[0_10px_30px_rgba(17,27,49,0.16)] backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-10">
        <Link
          className="group flex shrink-0 items-center gap-3"
          href="/"
          onClick={() => setOpen(false)}
        >
          <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/50 bg-white/5 text-gold transition group-hover:bg-gold/15">
            <LanternIcon className="h-6 w-6" />
          </span>
          <span className="font-display text-3xl leading-none tracking-wide text-cream">
            Ittifaq
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 lg:flex">
          {links.map((link) => (
            <Link
              className="rounded-full px-4 py-2 text-sm font-medium text-sandstone transition hover:bg-white/5 hover:text-gold"
              href={link.href}
              key={link.href}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <form
          action="/browse"
          className="ml-auto hidden w-full max-w-xs items-center rounded-full border border-gold/25 bg-white/5 px-4 py-2 text-cream shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition focus-within:border-gold/70 focus-within:bg-white/10 md:flex"
          method="get"
          role="search"
        >
          <svg
            aria-hidden="true"
            className="mr-2 h-4 w-4 shrink-0 text-gold"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="m16 16 4 4"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="1.6"
            />
          </svg>
          <input
            aria-label="Search the market"
            className="min-w-0 flex-1 bg-transparent text-sm text-cream outline-none placeholder:text-sandstone/60"
            name="q"
            placeholder="Search the market..."
            type="search"
          />
        </form>

        <div className="hidden items-center gap-1 xl:flex">
          <Link
            aria-label="Saved finds"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sandstone transition hover:bg-white/5 hover:text-gold"
            href="/favorites"
            title="Saved finds"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
              <path
                d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
                stroke="currentColor"
                strokeLinejoin="round"
                strokeWidth="1.5"
              />
            </svg>
          </Link>
          <Link
            aria-label="Cart"
            className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full text-sandstone transition hover:bg-white/5 hover:text-gold"
            href="/cart"
            title="Cart"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
              <path d="M5 7h14l-1.5 12h-11L5 7Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
              <path d="M9 7a3 3 0 0 1 6 0" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gold" />
          </Link>
          <Link
            aria-label="Messages"
            className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full text-sandstone transition hover:bg-white/5 hover:text-gold"
            href="/messages"
            title="Messages"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
              <path d="M4 6h16v11H9l-5 4V6Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
            </svg>
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-ruby" />
          </Link>
          <Link
            aria-label="Notifications"
            className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full text-sandstone transition hover:bg-white/5 hover:text-gold"
            href="/notifications"
            title="Notifications"
          >
            <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24">
              <path d="M6 16h12l-1.5-2V9a4.5 4.5 0 0 0-9 0v5L6 16Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
              <path d="M10 19h4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
            </svg>
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gold" />
          </Link>
        </div>

        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <LanguageToggle />
          {!ready ? (
            <span
              aria-hidden="true"
              className="hidden h-10 w-24 animate-pulse rounded-full border border-gold/20 bg-white/5 sm:block"
            />
          ) : user ? (
            <ProfileMenu/>
          ) : (
            <Link
              className="hidden shrink-0 rounded-full px-4 py-2 text-sm font-medium text-sandstone transition hover:text-gold sm:inline-flex"
              href="/login"
            >
              Sign in
            </Link>
          )}
          <Link
            className="btn-primary hidden shrink-0 !px-5 !py-2.5 text-sm sm:inline-flex"
            href="/register"
          >
            Start selling
          </Link>
          <button
            aria-controls="mobile-menu"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/35 text-gold transition hover:bg-white/10 lg:hidden"
            onClick={() => setOpen((value) => !value)}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
            >
              {open ? (
                <path
                  d="m6 6 12 12M18 6 6 18"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                />
              ) : (
                <path
                  d="M4 7h16M4 12h16M4 17h16"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open ? (
        <div
          className="relative overflow-hidden border-t border-gold/15 bg-night lg:hidden"
          id="mobile-menu"
        >
          <MashrabiyaOverlay
            className="pointer-events-none absolute inset-0 text-gold opacity-[0.06]"
            id="header-mashrabiya"
          />
          <div className="relative space-y-2 px-4 py-5 sm:px-6">
            <form
              action="/browse"
              className="mb-4 flex items-center rounded-full border border-gold/25 bg-white/5 px-4 py-2.5"
              method="get"
              role="search"
            >
              <svg
                aria-hidden="true"
                className="mr-2 h-4 w-4 text-gold"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.6" />
                <path
                  d="m16 16 4 4"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.6"
                />
              </svg>
              <input
                aria-label="Search the market"
                className="min-w-0 flex-1 bg-transparent text-sm text-cream outline-none placeholder:text-sandstone/60"
                name="q"
                placeholder="Search the market..."
                type="search"
              />
            </form>
            {links.map((link) => (
              <Link
                className="block rounded-2xl border border-transparent px-4 py-3 text-base text-sandstone transition hover:border-gold/20 hover:bg-white/5 hover:text-gold"
                href={link.href}
                key={link.href}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <div className="grid grid-cols-4 gap-2 pt-2">
              {[
                { href: "/favorites", label: "Saved" },
                { href: "/cart", label: "Cart" },
                { href: "/messages", label: "Messages" },
                { href: "/notifications", label: "Alerts" },
              ].map((item) => (
                <Link
                  className="rounded-xl border border-gold/15 bg-white/5 px-2 py-2 text-center text-xs font-semibold text-sandstone transition hover:border-gold/40 hover:text-gold"
                  href={item.href}
                  key={item.href}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="grid gap-2 pt-3 sm:grid-cols-2">
              {ready && user ? (
                <>
                  <Link
                    className="btn-secondary !bg-transparent !text-sandstone"
                    href="/account"
                    onClick={() => setOpen(false)}
                  >
                    Account setting
                  </Link>
                  <button
                    className="btn-secondary !bg-transparent !text-sandstone"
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
                <Link
                  className="btn-secondary !bg-transparent !text-sandstone"
                  href="/login"
                  onClick={() => setOpen(false)}
                >
                  Sign in
                </Link>
              )}
              <Link
                className="btn-primary"
                href="/register"
                onClick={() => setOpen(false)}
              >
                Start selling
              </Link>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
