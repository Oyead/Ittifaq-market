import type { Metadata } from "next";
import {getLocale, getTranslations} from "next-intl/server";
import { getCategories } from "@/lib/marketplace";
import {Link} from "@/i18n/navigation";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { SellForm } from "@/components/sell-form";
import { Breadcrumbs } from "@/components/ui";
export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Sell.title"),
    description: t("Sell.description"),
  };
}

export const instant = false;

type SellPageProps = {
  searchParams: Promise<{
    title?: string | string[];
    category?: string | string[];
    price?: string | string[];
  }>;
};

function first(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function SellPage({ searchParams }: SellPageProps) {
  const locale = await getLocale();
  const t = await getTranslations("Ui.SellPage");
  const tCommon = await getTranslations("Common");
  const [categories, params] = await Promise.all([getCategories(locale), searchParams]);
  const defaultTitle = first(params.title).slice(0, 140);
  const defaultCategory = first(params.category);
  const defaultPrice = first(params.price).replace(/[^\d.]/g, "").slice(0, 12);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/help">
            {t("guideTitle")}
          </Link>
        }
        compact
        description={t("guideBody")}
        eyebrow={t("eyebrow")}
        title={t("titleList")}
      >
        <Breadcrumbs items={[{ label: tCommon("home"), href: "/" }, { label: tCommon("sell") }]} />
      </PageIntro>

      <div className="page-measure pb-16">
        <SellForm
          categories={categories}
          defaultCategory={defaultCategory}
          defaultPrice={defaultPrice}
          defaultTitle={defaultTitle}
        />
      </div>
    </MarketShell>
  );
}

