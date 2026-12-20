import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import {Breadcrumbs} from "@/components/ui";
export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Help.title"),
    description: t("Help.description"),
  };
}

export default async function HelpPage() {
  const t = await getTranslations("Ui.Help");
  const tc = await getTranslations("Ui.Common");

  const topics = [
    { title: t("topicBuyingTitle"), body: t("topicBuyingBody"), href: "/trust-safety" },
    { title: t("topicSellingTitle"), body: t("topicSellingBody"), href: "/sell" },
    { title: t("topicAccountTitle"), body: t("topicAccountBody"), href: "/account" },
    { title: t("topicTrustTitle"), body: t("topicTrustBody"), href: "/trust-safety" },
  ];

  const faqs = [
    { question: t("faq1Q"), answer: t("faq1A") },
    { question: t("faq2Q"), answer: t("faq2A") },
    { question: t("faq3Q"), answer: t("faq3A") },
    { question: t("faq4Q"), answer: t("faq4A") },
    { question: t("faq5Q"), answer: t("faq5A") },
    { question: t("faq6Q"), answer: t("faq6A") },
  ];

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-primary" href="/messages">
            {t("contact")}
          </Link>
        }
        description={t("description")}
        eyebrow={t("eyebrow")}
        title={t("title")}
      >
        <Breadcrumbs items={[{ label: tc("home"), href: "/" }, { label: t("breadcrumb") }]} />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {topics.map((topic) => (
            <Link
              className="group rounded-2xl border border-border bg-cream/80 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-soft"
              href={topic.href}
              key={topic.title}
            >
              <h2 className="font-display text-2xl text-ink transition group-hover:text-brand">{topic.title}</h2>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{topic.body}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand">
                {t("readMore")} <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">{t("faqEyebrow")}</p>
                <h2 className="mt-1 font-display text-4xl text-ink">{t("faqTitle")}</h2>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {faqs.map((faq, index) => (
                <details
                  className="group rounded-2xl border border-border bg-cream/85 p-5 shadow-sm open:border-gold/45 open:bg-cream"
                  key={faq.question}
                  open={index === 0}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl text-ink">
                    {faq.question}
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-xl border border-border text-brand transition group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 border-t border-border pt-3 text-sm leading-7 text-ink-soft">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          <aside className="space-y-4  lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-gold/35 bg-brand p-6 text-parchment shadow-card">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{t("supportEyebrow")}</p>
              <h2 className="mt-2 font-display text-3xl leading-tight text-cream">{t("supportTitle")}</h2>
              <p className="mt-3 text-sm leading-7 text-cream/75">
                {t("supportBodyInline")}
              </p>
              <Link className="btn-primary mt-5 w-full" href="/messages">
                {t("messageSupport")}
              </Link>
              <p className="mt-3 text-center text-xs text-cream/60">{t("email")}</p>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">{t("urgentTitle")}</p>
              <p className="mt-1">{t("urgentBodyInline")}</p>
              <Link className="mt-3 inline-flex items-center gap-1.5 font-bold text-brand" href="/trust-safety">
                {t("urgentCta")} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>


          </aside>
        </div>
      </div>
    </MarketShell>
  );
}
