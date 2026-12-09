"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const tabs = [
  {
    href: "/",
    label: "Home",
    icon: (
      <>
        <path d="M4 11 12 4l8 7v9H4v-9Z" />
        <path d="M9 20v-6h6v6" />
      </>
    ),
  },
  {
    href: "/browse",
    label: "Browse",
    icon: (
      <>
        <circle cx="10.5" cy="10.5" r="6" />
        <path d="m15 15 4 4" />
      </>
    ),
  },
  {
    href: "/messages",
    label: "Inbox",
    icon: (
      <>
        <path d="M4 6h16v11H9l-5 4V6Z" />
        <path d="M8 10h8M8 13h5" />
      </>
    ),
  },
  {
    href: "/account",
    label: "Account",
    icon: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" />
      </>
    ),
  },
];

export function BottomTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1.5 text-ink-soft shadow-[0_-10px_30px_rgba(43,47,54,0.08)] backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-end">
        {tabs.slice(0, 2).map((tab) => (
          <Tab key={tab.href} pathname={pathname} tab={tab} />
        ))}

        <Link
          aria-current={pathname.startsWith("/sell") ? "page" : undefined}
          className="group relative -mt-5 flex flex-col items-center justify-end gap-0.5"
          href="/sell"
        >
          <span className="grid h-14 w-14 place-items-center rounded-full border-4 border-white bg-copper text-white shadow-[0_8px_20px_rgba(164,88,31,0.35)] transition group-hover:bg-copper-deep group-active:scale-95">
            <svg
              aria-hidden="true"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.9"
              viewBox="0 0 24 24"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span className="text-[0.62rem] font-bold uppercase tracking-[0.06em] text-copper-deep">
            Sell
          </span>
        </Link>

        {tabs.slice(2).map((tab) => (
          <Tab key={tab.href} pathname={pathname} tab={tab} />
        ))}
      </div>
    </nav>
  );
}

function Tab({
  tab,
  pathname,
}: {
  tab: { href: string; label: string; icon: ReactNode };
  pathname: string;
}) {
  const active =
    tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);

  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[0.62rem] font-semibold transition ${
        active ? "text-teal-deep" : "text-ink-soft hover:text-charcoal"
      }`}
      href={tab.href}
    >
      <span
        className={`grid h-8 w-8 place-items-center rounded-full transition ${
          active ? "bg-teal-soft" : ""
        }`}
      >
        <svg
          aria-hidden="true"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.6"
          viewBox="0 0 24 24"
        >
          {tab.icon}
        </svg>
      </span>
      {tab.label}
    </Link>
  );
}
