import type { Metadata } from "next";
import {getLocale, getTranslations} from "next-intl/server";

import { AccountContent } from "@/components/account/account-content";
import { MarketShell } from "@/components/market-shell";
import { getListings } from "@/lib/marketplace";
export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Account.title"),
    description: t("Account.description"),
  };
}

export default async function AccountPage() {
  const locale = await getLocale();
  const allListings = await getListings(locale);

  return (
    <MarketShell>
      <AccountContent listings={allListings} />
    </MarketShell>
  );
}

export const instant = false;
