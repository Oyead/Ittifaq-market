import type { Metadata } from "next";
import localFont from "next/font/local";

import { AuthProvider } from "@/components/auth/auth-provider";
import { OfflineBanner } from "@/components/offline-banner";

import "./globals.css";

const poppins = localFont({
  src: [
    { path: "../assets/fonts/Poppins/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "../assets/fonts/Poppins/Poppins-Medium.ttf", weight: "500", style: "normal" },
    { path: "../assets/fonts/Poppins/Poppins-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../assets/fonts/Poppins/Poppins-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

const voces = localFont({
  src: [{ path: "../assets/fonts/Voces/Voces-Regular.ttf", weight: "400", style: "normal" }],
  variable: "--font-voces",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Ittifaq - A market built on trust",
    template: "%s — Ittifaq",
  },
  description:
    "Buy and sell verified finds in a calm, modern marketplace. Phone-verified sellers, clear prices, and every deal covered by Ittifaq.",
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      className={`${poppins.variable} ${voces.variable}`}
      data-palette="market"
      data-platform-labels="off"
      lang="en"
    >
      <body>
        <AuthProvider>{children}</AuthProvider>
        <OfflineBanner />
      </body>
    </html>
  );
}
