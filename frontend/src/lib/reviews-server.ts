import { connection } from "next/server";

import { serverApiUrl } from "./server-api";
import type { ApiReview, ReviewSummary } from "./reviews";

type ReviewPage = {
  results?: ApiReview[];
};

async function serverGet<T>(path: string): Promise<T | null> {
  await connection();

  try {
    const requestHeaders: Record<string, string> = {};
    if (process.env.INTERNAL_API_KEY) {
      requestHeaders["X-Ittifaq-Internal-Key"] = process.env.INTERNAL_API_KEY;
    }

    const response = await fetch(await serverApiUrl(path), {
      headers: requestHeaders,
      cache: "no-store",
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
  } catch (error) {
    console.error(`[reviews] ${path} failed`, error);
    return null;
  }
}

function unwrap(response: ReviewPage | ApiReview[] | null): ApiReview[] {
  if (!response) return [];
  return Array.isArray(response) ? response : (response.results ?? []);
}

export async function getSellerReviews(
  sellerId: number,
  limit = 50,
): Promise<ApiReview[]> {
  return unwrap(
    await serverGet<ReviewPage | ApiReview[]>(
      `/reviews/?seller=${sellerId}&page_size=${limit}`,
    ),
  );
}

export async function getListingReviews(
  listingId: number,
  limit = 50,
): Promise<ApiReview[]> {
  return unwrap(
    await serverGet<ReviewPage | ApiReview[]>(
      `/reviews/?listing=${listingId}&page_size=${limit}`,
    ),
  );
}

export async function getReviewSummary(
  sellerId?: number,
): Promise<ReviewSummary | null> {
  const query = sellerId ? `?seller=${sellerId}` : "";
  return serverGet<ReviewSummary>(`/reviews/summary/${query}`);
}
