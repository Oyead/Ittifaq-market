import type { Metadata } from "next";

import { NotificationsContent } from "@/components/notifications/notifications-content";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Order updates, seller replies, and price drops.",
};

export default function NotificationsPage() {
  return <NotificationsContent />;
}
