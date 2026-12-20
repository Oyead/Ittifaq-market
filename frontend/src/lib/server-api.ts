import { headers } from "next/headers";
import { getLocale } from "next-intl/server";

function withApiBase(base: string): string {
  const normalized = base.replace(/\/+$/, "");
  return normalized.endsWith("/api/v1") ? normalized : `${normalized}/api/v1`;
}

export async function serverApiUrls(path: string): Promise<string[]> {
  const urls: string[] = [];
  const add = (base?: string) => {
    if (!base) return;
    const url = `${withApiBase(base)}${path}`;
    if (!urls.includes(url)) urls.push(url);
  };

  add(process.env.API_BASE);

  if (process.env.VERCEL || process.env.VERCEL_URL) {
    const requestHeaders = await headers();
    const host =
      requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
    const proto = requestHeaders.get("x-forwarded-proto") || "https";
    if (host) add(`${proto}://${host}`);
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
      add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
    }
    if (process.env.VERCEL_URL) add(`https://${process.env.VERCEL_URL}`);
  }

  add(process.env.NEXT_PUBLIC_API_BASE);
  add(process.env.BACKEND_URL);
  return urls;
}

export async function serverApiUrl(path: string): Promise<string> {
  const urls = await serverApiUrls(path);
  return urls[0] ?? `${withApiBase("")}${path}`;
}

export async function serverApiHeaders(extra?: HeadersInit): Promise<Headers> {
  const h = new Headers(extra);
  if (!h.has("Accept-Language")) {
    try {
      const locale = await getLocale();
      if (locale) h.set("Accept-Language", locale);
    } catch {
      // no locale context
    }
  }
  const internalKey = process.env.INTERNAL_API_KEY;
  if (internalKey && !h.has("X-Ittifaq-Internal-Key")) {
    h.set("X-Ittifaq-Internal-Key", internalKey);
  }
  return h;
}
