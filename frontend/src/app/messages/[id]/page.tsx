import type { Metadata } from "next";

import { MessageThreadContent } from "@/components/messages/message-thread-content";

type MessageThreadProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Conversation",
};

export const instant = false;

export default async function MessageThread({ params }: MessageThreadProps) {
  const { id } = await params;
  return <MessageThreadContent threadKey={id} />;
}
