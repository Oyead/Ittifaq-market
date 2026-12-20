import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";

import { MessagesContent } from "@/components/messages/messages-content";

export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Messages.title"),
    description: t("Messages.description"),
  };
}

export default function MessagesPage() {
  return <MessagesContent />;
}
