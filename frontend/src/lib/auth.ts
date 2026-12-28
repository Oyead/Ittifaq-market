import {
  apiFetch,
  refreshSession,
  setAccessToken,
  type SessionUser,
} from "./api";

export type CurrentUser = SessionUser;

export type OtpRequestResult = {
  detail: string;
  ttl: number;
  dev_code?: string;
};

type AuthResponse = {
  accessToken: string;
  user: CurrentUser;
};

function acceptAuthResponse(response: AuthResponse): CurrentUser {
  setAccessToken(response.accessToken);
  return response.user;
}

export function sanitizeNextPath(value?: string | string[] | null): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string") return undefined;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return undefined;
  }
  if (raw.includes("\\") || /[\u0000-\u001f]/.test(raw)) return undefined;
  return raw;
}

export async function register(input: {
  user_name: string;
  user_email: string;
  phone: string;
  password: string;
}): Promise<CurrentUser> {
  const response = await apiFetch<AuthResponse>("/auth/register/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  return acceptAuthResponse(response);
}

export function requestOtp(): Promise<OtpRequestResult> {
  return apiFetch<OtpRequestResult>("/auth/otp/request/", {
    method: "POST",
  });
}

export function verifyOtp(code: string): Promise<CurrentUser> {
  return apiFetch<CurrentUser>("/auth/otp/verify/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
}

export async function setPassword(password: string): Promise<CurrentUser> {
  const response = await apiFetch<AuthResponse>("/auth/password/set/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  return acceptAuthResponse(response);
}

export async function loginWithPassword(
  identifier: string,
  password: string,
): Promise<CurrentUser> {
  const response = await apiFetch<AuthResponse>("/auth/password/login/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier, password }),
  });
  return acceptAuthResponse(response);
}

export function requestPasswordReset(email: string): Promise<{ detail: string }> {
  return apiFetch("/auth/password/reset/request/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export function confirmPasswordReset(
  token: string,
  password: string,
): Promise<{ detail: string }> {
  return apiFetch("/auth/password/reset/confirm/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });
}

export function getCurrentUser(): Promise<CurrentUser> {
  return apiFetch<CurrentUser>("/auth/me/");
}

export async function bootstrapSession(): Promise<CurrentUser | null> {
  const session = await refreshSession();
  return session?.user ?? null;
}

export async function logout(): Promise<void> {
  try {
    await apiFetch<void>("/auth/logout/", { method: "POST" });
  } finally {
    setAccessToken(null);
  }
}
