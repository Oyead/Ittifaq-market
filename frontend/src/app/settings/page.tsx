import type { Metadata } from "next";

import { SettingsContent } from "@/components/settings/settings-content";

export const metadata: Metadata = {
  title: "Settings",
  description: "Manage your account and notification preferences.",
};

export default function SettingsPage() {
  return <SettingsContent />;
}
