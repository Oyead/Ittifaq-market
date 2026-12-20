import type { Metadata } from "next";
import localFont from "next/font/local";
import {notFound} from "next/navigation";
import {NextIntlClientProvider, hasLocale} from "next-intl";
import {getMessages, getTranslations, setRequestLocale} from "next-intl/server";

import { AuthProvider } from "@/components/auth/auth-provider";
import { OfflineBanner } from "@/components/offline-banner";
import {routing} from "@/i18n/routing";

import "./globals.css";

const poppins = localFont({
  src: [
    { path: "../../assets/fonts/Poppins/Poppins-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../assets/fonts/Poppins/Poppins-Medium.ttf", weight: "500", style: "normal" },
    { path: "../../assets/fonts/Poppins/Poppins-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../../assets/fonts/Poppins/Poppins-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-poppins",
  display: "swap",
});

const voces = localFont({
  src: [{ path: "../../assets/fonts/Voces/Voces-Regular.ttf", weight: "400", style: "normal" }],
  variable: "--font-voces",
  display: "swap",
});

const firjar = localFont({
  src: "../../assets/fonts/Firjar/Firjar-VariableFont_wdth,wght.ttf",
  variable: "--font-firjar",
  display: "swap",
  weight: "100 900",
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{locale: string}>;
}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "Metadata"});
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://ittifaq.com";
  return {
    title: {
      default: t("title"),
      template: t("titleTemplate"),
    },
    description: t("description"),
    alternates: {
      canonical: `${base}/${locale}`,
      languages: {
        en: `${base}/en`,
        ar: `${base}/ar`,
        "x-default": `${base}/en`,
      },
    },
    icons: {
      icon: [
        { url: "/favicon.ico", type: "image/x-icon" },
        { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
      ],
      shortcut: "/favicon.ico",
      apple: [{ url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" }],
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html
      className={`${poppins.variable} ${voces.variable} ${firjar.variable}`}
      data-palette="market"
      data-platform-labels="off"
      lang={locale}
      dir={dir}
    >
      <body>
        <NextIntlClientProvider messages={messages}>
          <AuthProvider>{children}</AuthProvider>
          <OfflineBanner />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
