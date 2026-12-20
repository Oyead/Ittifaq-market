"use client";

import {useTranslations} from "next-intl";
import {Link} from "@/i18n/navigation";

import { useAuth } from "./auth/auth-provider";

export function FooterAccountLinks() {
  const { user, ready } = useAuth();
  const t = useTranslations("Common");
  const tu = useTranslations("Ui.Footer");
  const sharedLinks = [
    { label: tu("ordersPickups"), href: "/orders" },
    { label: t("yourReviews"), href: "/account/reviews" },
    { label: t("messages"), href: "/messages" },
  ];
  const links = !ready
    ? sharedLinks
    : user
      ? [{ label: t("account"), href: "/account" }, ...sharedLinks]
      : [
          { label: tu("signIn"), href: "/login" },
          { label: tu("createAccount"), href: "/register" },
          ...sharedLinks,
        ];

  return (
    <ul className="mt-4 space-y-3 text-sm">
      {links.map((link) => (
        <li key={link.href}>
          <Link className="text-ink-soft transition hover:text-charcoal" href={link.href}>
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
