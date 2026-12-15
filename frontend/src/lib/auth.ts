import {
  apiFetch,
  refreshAccessToken,
  setAccessToken,
} from "./api";

export type CurrentUser = {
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
  const refreshed = await refreshAccessToken();
  if (!refreshed) return null;
  try {
    return await getCurrentUser();
  } catch {
    setAccessToken(null);
    return null;
  }
}

export async function logout(): Promise<void> {
  try {
    await apiFetch<void>("/auth/logout/", { method: "POST" });
  } finally {
    setAccessToken(null);
  }
}
