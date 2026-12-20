import {Link} from "@/i18n/navigation";
import {useTranslations} from "next-intl";

import { FooterAccountLinks } from "./footer-account-links";


const columns = [
  {
    key: "marketplace",
    links: [
      { labelKey: "browseMarket", href: "/browse" },
      { labelKey: "savedFinds", href: "/favorites" },
      { labelKey: "sellAnItem", href: "/sell" },
      { labelKey: "aboutIttifaq", href: "/about" },
    ],
  },
  {
    key: "account",
    links: null,
  },
  {
    key: "trust",
    links: [
      { labelKey: "trustSafety", href: "/trust-safety" },
      { labelKey: "helpCentre", href: "/help" },
      { labelKey: "contactSupport", href: "/messages" },
    ],
  },
] as const;

export function SiteFooter() {
  const t = useTranslations("Common");
  const tf = useTranslations("Footer");
  return (
    <footer className="border-t border-line bg-white text-ink-soft">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-[1.2fr_2fr] lg:px-10">
        <div>
          <Link className="inline-flex items-center gap-2.5 text-charcoal" href="/">
            <img
              alt=""
              aria-hidden="true"
              className="h-9 w-9 shrink-0 rounded-xl object-contain"
              height={36}
              src="/favicon-96x96.png"
              width={36}
            />
            <span className="font-display text-2xl font-semibold tracking-tight">
              {t("brand")}
            </span>
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-7 text-ink-soft">
            {tf("tagline")}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {["Paymob", "InstaPay", "Mobile wallets", "Fawry"].map((provider) => (
              <span
                className="rounded-xl border border-line bg-mist px-3 py-1 text-xs font-medium text-ink-soft"
                key={provider}
              >
                {provider}
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-8 sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.key}>
              <h2 className="font-display text-lg font-semibold text-charcoal">
                {tf(column.key)}
              </h2>
              {column.links ? (
                <ul className="mt-4 space-y-3 text-sm">
                  {column.links.map((link) => (
                    <li key={link.labelKey}>
                      <Link
                        className="text-ink-soft transition hover:text-charcoal"
                        href={link.href}
                      >
                        {t(link.labelKey)}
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
          <p>{tf("copyright")}</p>
          <p>{tf("madeFor")}</p>
        </div>
      </div>
    </footer>
  );
}
