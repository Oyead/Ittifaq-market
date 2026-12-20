import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";

import { MessageThreadContent } from "@/components/messages/message-thread-content";

type MessageThreadProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Messages.title"),
    description: t("Messages.description"),
  };
}

export const instant = false;

export default async function MessageThread({ params }: MessageThreadProps) {
  const { id } = await params;
  return <MessageThreadContent threadKey={id} />;
}
