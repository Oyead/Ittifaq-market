import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";

import {NotificationsContent} from "@/components/notifications/notifications-content";

export const instant = false;

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Notifications.title"),
    description: t("Notifications.description"),
  };
}

export default function NotificationsPage() {
  return <NotificationsContent />;
}
