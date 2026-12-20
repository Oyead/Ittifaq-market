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

let accessToken: string | null = null;
let refreshPromise: Promise<boolean> | null = null;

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

async function performRefresh(): Promise<boolean> {
  const headers = new Headers();
  const csrf = getCsrfToken();
  if (csrf) headers.set("X-CSRFToken", csrf);

  try {
    const response = await fetch(`${API_BASE}/auth/refresh/`, {
      method: "POST",
      headers,
      credentials: "include",
    });
    if (!response.ok) {
      accessToken = null;
      return false;
    }
    const body = (await response.json()) as { accessToken?: string };
    if (!body.accessToken) {
      accessToken = null;
      return false;
    }
    accessToken = body.accessToken;
    return true;
  } catch {
    accessToken = null;
    return false;
  }
}

export function refreshAccessToken(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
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
