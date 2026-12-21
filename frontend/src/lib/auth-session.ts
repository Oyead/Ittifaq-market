import type { CurrentUser } from "@/lib/auth";

export type SessionPayload = {
  user: CurrentUser;
  accessToken: string;
};

export type SessionResult =
  | { ok: true; status: number; data: SessionPayload; setCookies: string[] }
  | { ok: false; status: number; data: null; setCookies: string[] };

function withApiBase(base: string): string {
  const normalized = base.replace(/\/+$/, "");
  return normalized.endsWith("/api/v1") ? normalized : `${normalized}/api/v1`;
}

function backendBases(): string[] {
  const bases: string[] = [];
  const add = (value?: string) => {
    if (!value) return;
    const base = withApiBase(value);
    if (!bases.includes(base)) bases.push(base);
  };

  // Server-side only: prefer internal/service URLs, never expose secrets.
  add(process.env.API_BASE);
  add(process.env.BACKEND_URL);
  // NEXT_PUBLIC_API_BASE may point at a public origin that doesn't reach the
  // backend in the same way; keep as fallback.
  add(process.env.NEXT_PUBLIC_API_BASE);
  add("http://backend:8000/api/v1");
  add("http://127.0.0.1:8000/api/v1");
  return bases;
}

function getSetCookies(headers: Headers): string[] {
  const maybe = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof maybe.getSetCookie === "function") {
    const values = maybe.getSetCookie();
    if (values.length > 0) return values;
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

function hasRefreshCookie(cookieHeader: string): boolean {
  const name = process.env.REFRESH_COOKIE_NAME ?? "ittifaq_refresh";
  // Match `name=` as a cookie pair boundary.
  return cookieHeader.split(/;\s*/).some((part) => part.startsWith(`${name}=`) && part.length > name.length + 1);
}

async function postAuthEndpoint(
  endpoint: "refresh" | "session",
  options: {
    cookieHeader?: string;
    origin?: string;
    referer?: string;
    userAgent?: string;
    forwardedFor?: string;
  },
): Promise<SessionResult> {
  const cookieHeader = options.cookieHeader?.trim();
  if (!cookieHeader || !hasRefreshCookie(cookieHeader)) {
    // No refresh cookie present for this origin/path. Do NOT call backend,
    // otherwise backend will respond with "missing refresh token" + a
    // Set-Cookie that clears the real cookie.
    return { ok: false, status: 401, data: null, setCookies: [] };
  }

  let lastStatus = 502;
  let lastSetCookies: string[] = [];

  for (const base of backendBases()) {
    const headers = new Headers();
    headers.set("Accept", "application/json");
    headers.set("Content-Type", "application/json");
    headers.set("Cookie", cookieHeader);
    // Origin/Referer are used by backend origin checks for refresh endpoint.
    if (options.origin) headers.set("Origin", options.origin);
    if (options.referer) headers.set("Referer", options.referer);
    if (options.userAgent) headers.set("User-Agent", options.userAgent);
    if (options.forwardedFor) headers.set("X-Forwarded-For", options.forwardedFor);

    let response: Response;
    try {
      response = await fetch(`${base}/auth/${endpoint}/`, {
        method: "POST",
        headers,
        cache: "no-store",
        redirect: "manual",
      });
    } catch {
      continue;
    }

    const setCookies = getSetCookies(response.headers);
    lastStatus = response.status;
    lastSetCookies = setCookies;

    if (!response.ok) {
      // Try next base only on gateway-ish failures; auth failures are authoritative.
      if (response.status >= 500) continue;
      return { ok: false, status: response.status, data: null, setCookies };
    }

    const body = (await response.json().catch(() => null)) as
      | { accessToken?: unknown; user?: CurrentUser }
      | null;
    if (
      !body ||
      typeof body.accessToken !== "string" ||
      !body.accessToken ||
      !body.user
    ) {
      return { ok: false, status: 502, data: null, setCookies };
    }

    return {
      ok: true,
      status: response.status,
      data: { accessToken: body.accessToken, user: body.user },
      setCookies,
    };
  }

  return { ok: false, status: lastStatus, data: null, setCookies: lastSetCookies };
}

// Rotates refresh cookie (use from Route Handler so Set-Cookie reaches browser).
export async function exchangeRefreshCookie(options: {
  cookieHeader?: string;
  origin?: string;
  referer?: string;
  userAgent?: string;
  forwardedFor?: string;
}): Promise<SessionResult> {
  return postAuthEndpoint("refresh", options);
}

// Read-only session check (safe for SSR; does NOT rotate/set cookie).
export async function readSessionCookie(options: {
  cookieHeader?: string;
  origin?: string;
  referer?: string;
  userAgent?: string;
  forwardedFor?: string;
}): Promise<SessionResult> {
  return postAuthEndpoint("session", options);
}

export function applySetCookies(
  target: { headers: Headers },
  setCookies: string[],
): void {
  for (const cookie of setCookies) {
    target.headers.append("set-cookie", cookie);
  }
}
