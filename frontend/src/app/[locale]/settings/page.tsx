import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";

import { SettingsContent } from "@/components/settings/settings-content";

export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Settings.title"),
    description: t("Settings.description"),
  };
}

export default function SettingsPage() {
  return <SettingsContent />;
}
