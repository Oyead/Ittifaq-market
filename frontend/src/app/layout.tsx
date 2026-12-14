import type { Metadata } from "next";
import { Inter, Inter_Tight, Tajawal } from "next/font/google";

import { AuthProvider } from "@/components/auth/auth-provider";
import { OfflineBanner } from "@/components/offline-banner";
import { ViewControls } from "@/components/view-controls";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
});

const tajawal = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  variable: "--font-tajawal",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Ittifaq — A market built on trust",
    template: "%s — Ittifaq",
  },
  description:
    "Buy and sell verified finds in a calm, modern marketplace. Phone-verified sellers, clear prices, and every deal covered by Ittifaq.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      className={`${inter.variable} ${interTight.variable} ${tajawal.variable}`}
      data-palette="market"
      data-platform-labels="off"
      lang="en"
    >
      <body>
        <AuthProvider>{children}</AuthProvider>
        <OfflineBanner />
        <ViewControls />
      </body>
    </html>
  );
}
