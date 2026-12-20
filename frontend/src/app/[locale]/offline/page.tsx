import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { WifiOff } from "@/components/icons";
import { Breadcrumbs, TrustStrip } from "@/components/ui";
import { MarketShell, PageIntro } from "@/components/market-shell";
export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Offline.title"),
    description: t("Offline.description"),
  robots: { index: false, follow: false },
  };
}

export default async function OfflinePage() {
  const t = await getTranslations("Ui.OfflinePage");
  const tc = await getTranslations("Ui.Common");

  const tips = [t("tip1"), t("tip2"), t("tip3")];

  return (
    <MarketShell>
      <PageIntro
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
      >
        <Breadcrumbs items={[{ label: tc("home"), href: "/" }, { label: t("breadcrumb") }]} />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <section className="relative overflow-hidden rounded-[1.6rem] border border-line bg-cream p-6 shadow-card sm:p-8">
            <div
              aria-hidden="true"
              className="absolute -end-10 -top-10 h-40 w-40 rounded-xl bg-teal-soft"
            />
            <div className="relative">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-mist text-teal-deep ring-1 ring-line">
                <WifiOff className="h-8 w-8" />
              </span>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-copper-deep">
                {t("noInternetLabel")}
              </p>
              <h2 className="mt-2 font-display text-4xl leading-tight text-charcoal sm:text-5xl">
                {t("cantReachTitle")}
              </h2>
              <p className="mt-4 max-w-xl text-base leading-8 text-ink-soft">
                {t("bodyLong")}
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link className="btn-primary" href="/">
                  {t("tryAgain")}
                </Link>
                <Link className="btn-secondary" href="/help">
                  {t("getHelp")}
                </Link>
              </div>

              <p className="mt-5 text-xs leading-6 text-ink-soft/80">
                {t("tipLong")}
              </p>
            </div>
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-cream/85 p-6 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
                {t("thingsToTry")}
              </p>
              <ul className="mt-4 space-y-4">
                {tips.map((tip, index) => (
                  <li className="flex gap-3 text-sm leading-7 text-ink-soft" key={tip}>
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-xl bg-teal-soft text-xs font-bold text-teal-deep">
                      {index + 1}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-soft">
                {t("whileYouWait")}
              </p>
              <p className="mt-2 text-sm leading-7 text-ink-soft">
                {t("whileBodyInline")}
              </p>
              <div className="mt-4">
                <TrustStrip items={[t("trust1Label"), t("trust2Label"), t("trust3Label")]} />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
