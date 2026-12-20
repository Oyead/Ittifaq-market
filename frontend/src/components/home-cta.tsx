"use client";

import {useTranslations} from "next-intl";
import {Link} from "@/i18n/navigation";

import { useAuth } from "@/components/auth/auth-provider";

export function HomeCta() {
  const { user, ready } = useAuth();
  const t = useTranslations("Ui.HomeCta");

  if (!ready || user) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
      <div className="relative overflow-hidden rounded-[1.5rem] bg-charcoal p-8 text-white shadow-card sm:p-12 lg:p-16">
        <div className="relative grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
              {t("eyebrow")}
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl font-semibold leading-tight sm:text-5xl">
              {t("sellTitle")}
            </h2>
            <p className="mt-4 max-w-xl text-base leading-8 text-white/70">
              {t("sellBody")}
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <Link
              className="inline-flex min-w-[220px] justify-center rounded-xl bg-copper px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-copper-deep"
              href="/register"
            >
              {t("createAccount")}
            </Link>
            <Link
              className="inline-flex min-w-[220px] justify-center rounded-xl border border-white/25 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              href="/login"
            >
              {t("haveAccount")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeTrustActions() {
  const { user, ready } = useAuth();
  const t = useTranslations("Ui.HomeCta");

  if (!ready || user) return null;

  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link className="btn-primary" href="/register">
        {t("joinMarket")}
      </Link>
      <Link className="btn-secondary" href="/login">
        {t("signIn")}
      </Link>
    </div>
  );
}
