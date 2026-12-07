import Link from "next/link";

import { LanternIcon, OrnateDivider } from "./ornaments";

const columns = [
  {
    title: "Marketplace",
    links: [
      { label: "Browse the market", href: "/browse" },
      { label: "Saved finds", href: "/favorites" },
      { label: "Open a stall", href: "/sell" },
      { label: "About Ittifaq", href: "/about" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/register" },
      { label: "Orders & pickups", href: "/orders" },
      { label: "Your reviews", href: "/account/reviews" },
      { label: "Messages", href: "/messages" },
    ],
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
    <footer className="relative overflow-hidden bg-brand-deep text-cream/85">
      <OrnateDivider className="mx-auto max-w-7xl px-6 pt-10 opacity-70 lg:px-10" />
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-[1.2fr_2fr] lg:px-10">
        <div>
          <Link className="inline-flex items-center gap-3 text-cream" href="/">
            <span className="grid h-11 w-11 place-items-center rounded-full border border-gold/50 bg-white/5 text-gold">
              <LanternIcon className="h-6 w-6" />
            </span>
            <span className="font-display text-3xl tracking-wide">Ittifaq</span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-7 text-cream/75">
            A market built on trust. Thoughtful finds, verified people, and the
            warm rhythm of a neighborhood market in Cairo.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {["Paymob", "InstaPay", "Mobile wallets", "Fawry"].map((provider) => (
              <span
                className="rounded-full border border-gold/25 bg-white/5 px-3 py-1 text-xs font-medium text-cream/80"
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
              <h2 className="font-display text-xl text-gold">{column.title}</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      className="text-cream/75 transition hover:text-cream"
                      href={link.href}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10 px-6 pb-28 pt-6 text-xs text-cream/60 md:pb-6 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Ittifaq. All rights reserved.</p>
          <p>Made for the modern market in Egypt.</p>
        </div>
      </div>
    </footer>
  );
}
