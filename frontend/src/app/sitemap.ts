import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_SITE_URL || "https://ittifaq.com";
const locales = ["en", "ar"] as const;
const routes = ["", "/browse", "/sell", "/about", "/help", "/trust-safety", "/login", "/register"];

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];
  for (const route of routes) {
    for (const locale of locales) {
      entries.push({
        url: `${base}/${locale}${route}`,
        alternates: {
          languages: {
            en: `${base}/en${route}`,
            ar: `${base}/ar${route}`,
          },
        },
      });
    }
  }
  return entries;
}
