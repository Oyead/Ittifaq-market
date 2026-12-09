import type { Metadata } from "next";

import { MessagesContent } from "@/components/messages/messages-content";

export const metadata: Metadata = {
  title: "Messages",
  description: "Keep every conversation and deal in one warm, saved thread.",
};

export default function MessagesPage() {
  return <MessagesContent />;
}
