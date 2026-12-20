import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { AccountReviewsContent } from "@/components/account/account-reviews-content";
import { MarketShell, PageIntro } from "@/components/market-shell";
import { Breadcrumbs } from "@/components/ui";
export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Reviews.title"),
    description: t("Reviews.description"),
  };
}

export default async function AccountReviewsPage() {
  const t = await getTranslations("Ui.Reviews");
  const tCommon = await getTranslations("Common");

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/account">
            {t("pageBack")}
          </Link>
        }
        description={t("pageDescription")}
        eyebrow={t("pageEyebrow")}
        title={t("pageTitle")}
      >
        <Breadcrumbs
          items={[
            { label: tCommon("home"), href: "/" },
            { label: tCommon("account"), href: "/account" },
            { label: t("breadcrumb") },
          ]}
        />
      </PageIntro>
      <AccountReviewsContent />
    </MarketShell>
  );
}

export const instant = false;
