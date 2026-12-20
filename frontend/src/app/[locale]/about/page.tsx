import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { MashrabiyaOverlay, OrnateDivider, MarketGlyph } from "@/components/ornaments";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, SectionHeading, Stat } from "@/components/ui";

export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("About.title"),
    description: t("About.description"),
  };
}

export default async function AboutPage() {
  const t = await getTranslations("Ui.About");
  const tc = await getTranslations("Ui.Common");

  const values = [
    { title: t("value1Title"), body: t("value1Body"), glyph: "home" as const },
    { title: t("value2Title"), body: t("value2Body"), glyph: "service" as const },
    { title: t("value3Title"), body: t("value3Body"), glyph: "fashion" as const },
  ];

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-primary" href="/register">
              {t("actionSell")}
            </Link>
            <Link className="btn-secondary" href="/browse">
              {t("actionBrowse")}
            </Link>
          </>
        }
        description={t("heroDescription")}
        eyebrow={t("eyebrow")}
        title={t("heroTitle")}
      >
        <Breadcrumbs items={[{ label: tc("home"), href: "/" }, { label: t("breadcrumb") }]} />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="font-display text-4xl leading-tight text-ink sm:text-5xl">
              {t("storyTitle")}
            </h2>
            <div className="mt-5 space-y-4 text-base leading-8 text-ink-soft">
              <p>{t("storyP1")}</p>
              <p>{t("storyP2")}</p>
              <p>{t("storyP3")}</p>
            </div>
            <OrnateDivider className="my-8 opacity-70" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label={t("statFindsLabel")} value={t("statFindsValue")} />
              <Stat label={t("statStallsLabel")} value={t("statStallsValue")} />
              <Stat label={t("statRatingLabel")} value={t("statRatingValue")} />
              <Stat label={t("statCitiesLabel")} value={t("statCitiesValue")} />
            </div>
          </div>

          <div className="arch-card relative overflow-hidden border border-gold/40 bg-brand p-8 text-parchment shadow-card">
            <MashrabiyaOverlay
              className="pointer-events-none absolute inset-0 text-gold opacity-[0.1]"
              id="about-mashrabiya"
            />
            <div className="relative">
              <Badge tone="gold">{t("ideaBadge")}</Badge>
              <p className="mt-5 font-display text-4xl leading-[1.05] text-cream">
                {t("ideaQuote")}
              </p>
              <p className="mt-5 text-sm leading-7 text-cream/75">
                {t("ideaBody")}
              </p>
              <div className="mt-6 border-t border-white/10 pt-5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{t("teamLabel")}</p>
                <p className="mt-2 text-sm leading-7 text-cream/70">
                  {t("teamBody")}
                </p>
              </div>
            </div>
          </div>
        </div>

        <section className="mt-14">
          <SectionHeading
            description={t("valuesDescription")}
            eyebrow={t("valuesEyebrow")}
            title={t("valuesHeading")}
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {values.map((value) => (
              <article className="rounded-[1.5rem] border border-border bg-cream/80 p-6" key={value.title}>
                <span className="grid h-14 w-12 place-items-center rounded-2xl border border-border bg-sand/60 text-brand">
                  <MarketGlyph className="h-7 w-7" name={value.glyph} />
                </span>
                <h3 className="mt-5 font-display text-2xl text-ink">{value.title}</h3>
                <p className="mt-2 text-sm leading-7 text-ink-soft">{value.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-14 rounded-[1.5rem] border border-gold/25 bg-gold/10 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-ink-soft">{t("ctaEyebrow")}</p>
              <h2 className="mt-1 font-display text-4xl text-ink">{t("ctaTitle")}</h2>
              <p className="mt-2 max-w-xl text-sm leading-7 text-ink-soft">
                {t("ctaBody")}
              </p>

            </div>
            <div className="flex flex-wrap gap-3">
              <Link className="btn-primary" href="/browse">
                {t("ctaBrowse")}
              </Link>
              <Link className="btn-secondary" href="/register">
                {t("ctaSell")}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </MarketShell>
  );
}
