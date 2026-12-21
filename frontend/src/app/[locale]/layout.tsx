import type { Metadata } from "next";
import localFont from "next/font/local";
import {cookies, headers} from "next/headers";
import {notFound} from "next/navigation";
import {NextIntlClientProvider, hasLocale} from "next-intl";
import {getMessages, getTranslations, setRequestLocale} from "next-intl/server";

import { AuthProvider } from "@/components/auth/auth-provider";
import { OfflineBanner } from "@/components/offline-banner";
import {routing} from "@/i18n/routing";
import { readSessionCookie } from "@/lib/auth-session";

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

async function getInitialSession() {
  const cookieStore = await cookies();
  const cookieName = process.env.REFRESH_COOKIE_NAME ?? "ittifaq_refresh";
  const hasRefresh = cookieStore.getAll(cookieName).length > 0;
  if (!hasRefresh) {
    // Can't see refresh cookie on the Next origin (common in cross-origin dev
    // where cookie path/domain belongs to the backend). Let client bootstrap
    // decide via BFF/direct refresh fallback.
    return { user: null, accessToken: null, ready: false };
  }
  const cookieHeader = cookieStore.toString();

  const headerStore = await headers();
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const origin = host ? `${proto}://${host}` : undefined;

  const result = await readSessionCookie({
    cookieHeader,
    origin,
    referer: origin,
    userAgent: headerStore.get("user-agent") ?? undefined,
    forwardedFor: headerStore.get("x-forwarded-for") ?? undefined,
  });

  // Read-only: validates cookie without rotating it, so it's safe during SSR
  // (Server Components cannot persist Set-Cookie). The client AuthProvider
  // then calls POST /api/auth/session (Route Handler) which rotates and
  // forwards Set-Cookie to the browser.
  if (result.ok) return { ...result.data, ready: true };
  const definitive = result.status === 401 || result.status === 403;
  return { user: null, accessToken: null, ready: definitive };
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
  const [messages, initialSession] = await Promise.all([
    getMessages(),
    getInitialSession(),
  ]);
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
          <AuthProvider
            initialAccessToken={initialSession.accessToken}
            initialUser={initialSession.user}
            initialReady={initialSession.ready}
          >
            {children}
          </AuthProvider>
          <OfflineBanner />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
