import type { Metadata } from "next";
import {Link} from "@/i18n/navigation";
import {getTranslations, setRequestLocale} from "next-intl/server";

import { MashrabiyaOverlay, OrnateDivider } from "@/components/ornaments";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs} from "@/components/ui";

export const instant = false;

export async function generateMetadata({params}:{params: Promise<{locale:string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "TrustSafety"});
  return { title: t("title"), description: t("metaDescription") };
}

export default async function TrustSafetyPage({params}:{params: Promise<{locale:string}>}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Ui.TrustSafetyPage");
  const tc = await getTranslations("Ui.Common");

  const principles = [
    { title: t("principleRealTitle"), body: t("principleRealBody") },
    { title: t("principlePaymentTitle"), body: t("principlePaymentBody") },
    { title: t("principleChatTitle"), body: t("principleChatBody") },
    { title: t("principleResolveTitle"), body: t("principleResolveBody") },
  ];

  const redFlags = [
    t("redFlag1"),
    t("redFlag2"),
    t("redFlag3"),
    t("redFlag4"),
  ];

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href="/help">
              {t("getHelp")}
            </Link>
            <Link className="btn-secondary" href="/messages">
              {t("reportConcern")}
            </Link>
          </>
        }
        description={t("description")}
        eyebrow={t("eyebrow")}
        title={t("title")}
      >
        <Breadcrumbs items={[{ label: tc("home"), href: "/" }, { label: t("title") }]} />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-4 md:grid-cols-2">
          {principles.map((principle, index) => (
            <article className="relative overflow-hidden rounded-[1.5rem] border border-border bg-cream/80 p-6 shadow-sm" key={principle.title}>
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-gold/35 bg-gold/10 font-display text-xl text-brand">
                  {`0${index + 1}`}
                </span>
                <div>
                  <h2 className="font-display text-2xl text-ink">{principle.title}</h2>
                  <p className="mt-2 text-sm leading-7 text-ink-soft">{principle.body}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[1.5rem] border border-border bg-cream/85 p-6 shadow-soft sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">{t("pauseEyebrow")}</p>
            <h2 className="mt-1 font-display text-4xl text-ink">{t("pauseHeading")}</h2>
            <ul className="mt-5 space-y-4">
              {redFlags.map((flag) => (
                <li className="flex gap-3 text-sm leading-7 text-ink-soft" key={flag}>
                  <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-xl bg-error/10 text-xs font-bold text-ruby">
                    !
                  </span>
                  {flag}
                </li>
              ))}
            </ul>
            <OrnateDivider className="my-6 opacity-60" />
            <p className="text-sm leading-7 text-ink-soft">
              {t("pauseBody")}
            </p>
          </section>

          <aside className="space-y-4">
            <div className="arch-card-sm relative overflow-hidden border border-gold/35 bg-brand p-6 text-parchment shadow-card">
              <MashrabiyaOverlay
                className="pointer-events-none absolute inset-0 text-gold opacity-[0.08]"
                id="trust-aside-mashrabiya"
              />
              <div className="relative">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{t("ifWrong")}</p>
                <h2 className="mt-2 font-display text-3xl leading-tight text-cream">{t("keepRecord")}</h2>
                <p className="mt-3 text-sm leading-7 text-cream/75">
                  {t("keepRecordBody")}
                </p>
                <Link className="btn-primary mt-5 w-full" href="/orders">
                  {t("goToOrders")}
                </Link>
              </div>
            </div>



            <div className="rounded-2xl border border-border bg-cream/70 p-5">
              <Badge tone="teal">{t("communityStandards")}</Badge>
              <p className="mt-3 text-sm leading-7 text-ink-soft">
                {t("communityBody")}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
