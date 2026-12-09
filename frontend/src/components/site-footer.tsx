import Link from "next/link";

import { FooterAccountLinks } from "./footer-account-links";

const columns = [
  {
    title: "Marketplace",
    links: [
      { label: "Browse the market", href: "/browse" },
      { label: "Saved finds", href: "/favorites" },
      { label: "Sell an item", href: "/sell" },
      { label: "About Ittifaq", href: "/about" },
    ],
  },
  {
    title: "Account",
    links: null,
  },
  {
    title: "Trust",
    links: [
      { label: "Trust & safety", href: "/trust-safety" },
      { label: "Help centre", href: "/help" },
      { label: "Contact support", href: "/messages" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white text-ink-soft">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-[1.2fr_2fr] lg:px-10">
        <div>
          <Link className="inline-flex items-center gap-2.5 text-charcoal" href="/">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-charcoal text-white">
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
            <span className="font-display text-2xl font-semibold tracking-tight">
              Ittifaq
            </span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-7 text-ink-soft">
            A market built on trust. Thoughtful finds, verified people, and a calm
            place to buy and sell across Egypt.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {["Paymob", "InstaPay", "Mobile wallets", "Fawry"].map((provider) => (
              <span
                className="rounded-full border border-line bg-mist px-3 py-1 text-xs font-medium text-ink-soft"
                key={provider}
              >
                {provider}
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="font-display text-lg font-semibold text-charcoal">
                {column.title}
              </h2>
              {column.links ? (
                <ul className="mt-4 space-y-3 text-sm">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        className="text-ink-soft transition hover:text-charcoal"
                        href={link.href}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <FooterAccountLinks />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-line px-6 pb-28 pt-6 text-xs text-ink-soft md:pb-6 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Ittifaq. All rights reserved.</p>
          <p>Made for the modern market in Egypt.</p>
        </div>
      </div>
    </footer>
  );
}
