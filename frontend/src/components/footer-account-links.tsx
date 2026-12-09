"use client";

import Link from "next/link";

import { useAuth } from "./auth/auth-provider";

const sharedLinks = [
  { label: "Orders & pickups", href: "/orders" },
  { label: "Your reviews", href: "/account/reviews" },
  { label: "Messages", href: "/messages" },
];

export function FooterAccountLinks() {
  const { user, ready } = useAuth();
  const links = !ready
    ? sharedLinks
    : user
      ? [{ label: "Account", href: "/account" }, ...sharedLinks]
      : [
          { label: "Sign in", href: "/login" },
          { label: "Create account", href: "/register" },
          ...sharedLinks,
        ];

  return (
    <ul className="mt-4 space-y-3 text-sm">
      {links.map((link) => (
        <li key={link.label}>
          <Link className="text-ink-soft transition hover:text-charcoal" href={link.href}>
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
