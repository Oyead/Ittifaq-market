import {getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";
import type { ReactNode } from "react";

type AuthShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

export async function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  const t = await getTranslations("Ui.Auth.Shell");

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-parchment px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col">
        <header className="flex items-center justify-between gap-4">
          <Link className="inline-flex items-center gap-2.5" href="/">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-charcoal text-white">
              <img
                alt=""
                aria-hidden="true"
                className="h-9 w-9 rounded-xl object-contain"
                height={36}
                src="/favicon-96x96.png"
                width={36}
              />
            </span>
            <span className="font-display text-2xl font-semibold tracking-tight text-charcoal">
              {t("brand")}
            </span>
          </Link>
          <Link
            className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-medium text-ink-soft transition hover:border-charcoal/30 hover:text-charcoal"
            href="/"
          >
            {t("backToMarket")}
          </Link>
        </header>

        <div className="mt-8 grid flex-1 items-stretch gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="relative hidden overflow-hidden rounded-[1.5rem] bg-charcoal p-10 text-white shadow-card lg:flex lg:flex-col lg:justify-between">
            <div className="relative z-10">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
                {t("eyebrow")}
              </p>
              <h2 className="mt-4 max-w-lg font-display text-5xl font-semibold leading-[1.02]">
                {t("heroTitle")}
              </h2>
              <p className="mt-5 max-w-md text-base leading-8 text-white/70">
                {t("heroBody")}
              </p>
            </div>

            <div className="relative z-10 mt-10 space-y-3">
              {[
                [t("features.verifiedTitle"), t("features.verifiedBody")],
                [t("features.paymentsTitle"), t("features.paymentsBody")],
                [t("features.conversationsTitle"), t("features.conversationsBody")],
              ].map(([itemTitle, body], index) => (
                <div
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4"
                  key={itemTitle}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-white/10 font-display text-sm text-gold">
                    {`0${index + 1}`}
                  </span>
                  <div>
                    <p className="font-semibold text-white">{itemTitle}</p>
                    <p className="mt-1 text-sm text-white/65">{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="flex items-center justify-center">
            <div className="w-full max-w-xl rounded-[1.25rem] border border-line bg-white p-6 shadow-soft sm:p-8 lg:p-10">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-copper-deep">
                {eyebrow}
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-tight text-charcoal sm:text-5xl">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-7 text-ink-soft">{description}</p>
              <div className="my-6 h-px w-full bg-line" />
              {children}
              <div className="mt-6 border-t border-line pt-5 text-sm text-ink-soft">
                {footer}
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
