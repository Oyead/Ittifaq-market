"use client";

import {Link, usePathname} from "@/i18n/navigation";
import {useTranslations} from "next-intl";
import type { ComponentType } from "react";

import { House, LayoutGrid, MessagesCircle } from "./asset-icons";

type TabIcon = ComponentType<{ className?: string }>;

function AccountIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" />
    </svg>
  );
}

const tabs: { href: string; key: "home"|"browse"|"inbox"|"account"; icon: TabIcon }[] = [
  { href: "/", key: "home", icon: House },
  { href: "/browse", key: "browse", icon: LayoutGrid },
  { href: "/messages", key: "inbox", icon: MessagesCircle },
  { href: "/account", key: "account", icon: AccountIcon },
];

export function BottomTabBar() {
  const pathname = usePathname();
  const t = useTranslations("Common");
  const tNav = useTranslations("Ui.BottomNav");

  return (
    <nav
      aria-label={tNav("mobileNavigation")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1.5 text-ink-soft shadow-[0_-10px_30px_rgba(43,47,54,0.08)] backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-end">
        {tabs.slice(0, 2).map((tab) => (
          <Tab key={tab.href} pathname={pathname} tab={tab} label={t(tab.key)} />
        ))}

        <Link
          aria-current={pathname.startsWith("/sell") ? "page" : undefined}
          className="group relative -mt-5 flex flex-col items-center justify-end gap-0.5"
          href="/sell"
        >
          <span className="grid h-14 w-14 place-items-center rounded-xl border-4 border-white bg-copper text-white shadow-[0_8px_20px_rgba(164,88,31,0.35)] transition group-hover:bg-copper-deep group-active:scale-95">
            <svg
              aria-hidden="true"
              className="shrink-0"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.9"
              viewBox="0 0 24 24"
              style={{ width: "1.5em", height: "1.5em" }}
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span className="text-[0.62rem] font-bold uppercase tracking-[0.06em] text-copper-deep">
            {t("sell")}
          </span>
        </Link>

        {tabs.slice(2).map((tab) => (
          <Tab key={tab.href} pathname={pathname} tab={tab} label={t(tab.key)} />
        ))}
      </div>
    </nav>
  );
}

function Tab({
  tab,
  pathname,
  label,
}: {
  tab: { href: string; key: string; icon: TabIcon };
  pathname: string;
  label: string;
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
        className={`grid h-8 w-8 place-items-center rounded-xl transition ${
          active ? "bg-teal-soft" : ""
        }`}
      >
        <tab.icon className="text-[1.25rem]" />
      </span>
      {label}
    </Link>
  );
}
