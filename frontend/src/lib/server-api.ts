import { headers } from "next/headers";
import { getLocale } from "next-intl/server";

export async function serverApiUrl(path: string): Promise<string> {
  let base =
    process.env.API_BASE ||
    process.env.BACKEND_URL ||
    "";

  if (!base && (process.env.VERCEL || process.env.VERCEL_URL)) {
    const requestHeaders = await headers();
    const host =
      requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
    const proto = requestHeaders.get("x-forwarded-proto") || "https";
    if (host) base = `${proto}://${host}`;
    else if (process.env.VERCEL_URL) base = `https://${process.env.VERCEL_URL}`;
  }

  if (!base) {
    base = process.env.NEXT_PUBLIC_API_BASE || "";
  }

  const normalized = base.replace(/\/+$/, "");
  const withApi = normalized.endsWith("/api/v1")
    ? normalized
    : `${normalized}/api/v1`;
  return `${withApi}${path}`;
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
