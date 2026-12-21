const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "/api/v1";

const AUTH_ENDPOINTS = [
  "/auth/refresh/",
  "/auth/password/login/",
  "/auth/password/reset/request/",
  "/auth/password/reset/confirm/",
  "/auth/register/",
  "/auth/logout/",
  "/auth/logout-all/",
];

export type SessionUser = {
  user_id: number;
  phone: string;
  user_email: string | null;
  user_name: string;
  user_dob?: string | null;
  picture_url?: string | null;
  location?: string | null;
  is_verified?: boolean;
  phone_verified_at: string | null;
  email_verified_at?: string | null;
  rating_avg?: string | number;
  rating_count?: number;
  created_at?: string;
  roles: string[];
  seller_tier: string | null;
};

type SessionPayload = { accessToken: string; user: SessionUser };

let accessToken: string | null = null;
let refreshPromise: Promise<SessionPayload | null> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  const cookie = document.cookie
    .split("; ")
    .find((entry) => entry.startsWith("csrftoken="));
  return cookie ? decodeURIComponent(cookie.split("=")[1]) : null;
}

function describeFieldError(field: string, value: unknown): string {
  const message = Array.isArray(value)
    ? value.map(String).join(" ")
    : typeof value === "string"
      ? value
      : "is invalid";
  return `${field}: ${message}`;
}

function isAuthEndpoint(path: string): boolean {
  return AUTH_ENDPOINTS.some((endpoint) => path.startsWith(endpoint));
}

async function performRefresh(): Promise<SessionPayload | null> {
  // Same-origin BFF route forwards the httpOnly refresh cookie to the backend
  // and copies rotated Set-Cookie headers back to the browser response.
  const response = await fetch("/api/auth/session", {
    method: "POST",
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  // Cross-origin dev fallback: when frontend/backend are on different origins
  // the refresh cookie isn't sent to the Next.js origin, so the BFF can't see it.
  // Fall back to direct backend refresh (browser sends cookie to backend origin).
  if (response.status === 401) {
    const headers = new Headers();
    const csrf = getCsrfToken();
    if (csrf) headers.set("X-CSRFToken", csrf);
    const direct = await fetch(`${API_BASE}/auth/refresh/`, {
      method: "POST",
      headers,
      credentials: "include",
      cache: "no-store",
    });
    if (direct.status === 401 || direct.status === 403) {
      accessToken = null;
      return null;
    }
    if (!direct.ok) {
      throw new Error(`Session refresh failed (${direct.status})`);
    }
    const body = (await direct.json()) as Partial<SessionPayload>;
    if (typeof body.accessToken !== "string" || !body.accessToken || !body.user) {
      accessToken = null;
      return null;
    }
    accessToken = body.accessToken;
    return { accessToken: body.accessToken, user: body.user as SessionUser };
  }

  if (response.status === 403) {
    accessToken = null;
    return null;
  }
  if (!response.ok) {
    throw new Error(`Session refresh failed (${response.status})`);
  }
  const body = (await response.json()) as Partial<SessionPayload>;
  if (typeof body.accessToken !== "string" || !body.accessToken || !body.user) {
    accessToken = null;
    return null;
  }
  accessToken = body.accessToken;
  return { accessToken: body.accessToken, user: body.user as SessionUser };
}

export function refreshSession(): Promise<SessionPayload | null> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function refreshAccessToken(): Promise<boolean> {
  return (await refreshSession()) !== null;
}

async function send(url: string, options: RequestInit): Promise<Response> {
  return fetch(url, options);
}

function getLocaleHeader(): string | null {
  if (typeof document === "undefined") return null;
  const lang = document.documentElement.lang;
  return lang === "ar" || lang === "en" ? lang : null;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const token = getCsrfToken();
    if (token) headers.set("X-CSRFToken", token);
  }
  if (accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  const locale = getLocaleHeader();
  if (locale && !headers.has("Accept-Language")) {
    headers.set("Accept-Language", locale);
  }

  const request: RequestInit = {
    ...options,
    method,
    headers,
    credentials: "include",
  };

  let response = await send(`${API_BASE}${path}`, request);

  if (response.status === 401 && !isAuthEndpoint(path)) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      headers.set("Authorization", `Bearer ${accessToken}`);
      response = await send(`${API_BASE}${path}`, request);
    }
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const detail =
      typeof body.detail === "string" ? body.detail : undefined;
    const field = Object.entries(body).find(([key]) => key !== "detail");
    const fieldMessage = field ? describeFieldError(field[0], field[1]) : undefined;
    throw new Error(detail ?? fieldMessage ?? `Request failed with ${response.status}`);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}
