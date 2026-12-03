"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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
    href: "/sell",
    label: "Sell",
    icon: (
      <>
        <path d="M12 5v14M5 12h14" />
        <circle cx="12" cy="12" r="9" />
      </>
    ),
  },
  {
    href: "/messages",
    label: "Messages",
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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/25 bg-navy/95 px-2 pb-[env(safe-area-inset-bottom)] pt-1.5 text-sandstone shadow-[0_-10px_30px_rgba(17,27,49,0.2)] backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {tabs.map((tab) => {
          const active =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <Link
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[0.66rem] font-semibold transition ${
                active ? "bg-gold/15 text-gold" : "text-sandstone/70 hover:text-cream"
              }`}
              href={tab.href}
              key={tab.href}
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
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
