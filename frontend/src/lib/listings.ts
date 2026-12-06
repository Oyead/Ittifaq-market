import { apiFetch } from "./api";

export type CreateListingInput = {
  title: string;
  price: string;
  category: number;
  description: string;
  note: string;
  condition: "new" | "used" | "refurbished";
  condition_label: string;
  location: string;
  delivery: string;
  negotiable: boolean;
  status: "draft" | "active";
  slug: string;
  images: string[];
};

export type CreatedListing = {
  listing_id: number;
  slug: string | null;
  title: string;
  status?: string;
  moderation_status?: string;
};

export function createListing(input: CreateListingInput): Promise<CreatedListing> {
  return apiFetch<CreatedListing>("/listings/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}
