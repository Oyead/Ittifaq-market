import { headers } from "next/headers";

import { apiFetch } from "./api";

export type ApiReview = {
  review_id: number;
  order_id: number;
  listing_id: number;
  listing_slug: string | null;
  listing_title: string;
  seller_id: number;
  seller_name: string;
  buyer_id: number;
  buyer_name: string;
  rating: number;
  body: string;
  reply: string;
  reply_at: string | null;
  created_at: string;
};

export type ReviewSummary = {
  seller_id: number;
  count: number;
  average: string;
  positive_ratio: number;
};

type ReviewPage = {
  results?: ApiReview[];
};

async function backendUrl(path: string): Promise<string> {
  let base = "";
  if (process.env.VERCEL || process.env.VERCEL_URL) {
    const requestHeaders = await headers();
    const host =
      requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
    const proto = requestHeaders.get("x-forwarded-proto") || "https";
    if (host) base = `${proto}://${host}`;
    else if (process.env.VERCEL_URL) base = `https://${process.env.VERCEL_URL}`;
  }
  if (!base) {
    base =
      process.env.API_BASE ||
      process.env.BACKEND_URL ||
      process.env.NEXT_PUBLIC_API_BASE ||
      "";
  }
  const normalized = base.replace(/\/+$/, "");
  const withApi = normalized.endsWith("/api/v1")
    ? normalized
    : `${normalized}/api/v1`;
  return `${withApi}${path}`;
}

async function publicGet<T>(
  path: string,
  options: { cache?: RequestCache } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (typeof window === "undefined" && process.env.INTERNAL_API_KEY) {
    headers["X-Ittifaq-Internal-Key"] = process.env.INTERNAL_API_KEY;
  }
  const response = await fetch(await backendUrl(path), {
    headers,
    credentials: "include",
    ...(options.cache
      ? { cache: options.cache }
      : { next: { revalidate: 60 } }),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const detail = typeof body.detail === "string" ? body.detail : undefined;
    throw new Error(detail ?? `Request failed with ${response.status}`);
  }
  return (await response.json()) as T;
}

function unwrap(response: ReviewPage | ApiReview[]): ApiReview[] {
  return Array.isArray(response) ? response : (response.results ?? []);
}

export async function getReceivedReviews(limit = 50): Promise<ApiReview[]> {
  const response = await apiFetch<ReviewPage | ApiReview[]>(
    `/reviews/?direction=received&page_size=${limit}`,
  );
  return unwrap(response);
}

export async function getLeftReviews(limit = 50): Promise<ApiReview[]> {
  const response = await apiFetch<ReviewPage | ApiReview[]>(
    `/reviews/?direction=left&page_size=${limit}`,
  );
  return unwrap(response);
}

export async function getSellerReviews(
  sellerId: number,
  limit = 50,
): Promise<ApiReview[]> {
  const response = await publicGet<ReviewPage | ApiReview[]>(
    `/reviews/?seller=${sellerId}&page_size=${limit}`,
    { cache: "no-store" },
  );
  return unwrap(response);
}

export async function getListingReviews(
  listingId: number,
  limit = 50,
): Promise<ApiReview[]> {
  const response = await publicGet<ReviewPage | ApiReview[]>(
    `/reviews/?listing=${listingId}&page_size=${limit}`,
    { cache: "no-store" },
  );
  return unwrap(response);
}

export async function getReviewSummary(
  sellerId?: number,
): Promise<ReviewSummary> {
  const query = sellerId ? `?seller=${sellerId}` : "";
  if (sellerId) {
    return publicGet<ReviewSummary>(`/reviews/summary/${query}`, {
      cache: "no-store",
    });
  }
  return apiFetch<ReviewSummary>(`/reviews/summary/${query}`);
}

export function createReview(input: {
  order: number;
  rating: number;
  body: string;
}): Promise<ApiReview> {
  return apiFetch<ApiReview>("/reviews/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export function replyToReview(
  reviewId: number,
  reply: string,
): Promise<ApiReview> {
  return apiFetch<ApiReview>(`/reviews/${reviewId}/reply/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reply }),
  });
}

export function formatReviewDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function reviewerInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?";
}
