import { apiFetch } from "./api";

export type MyListing = {
  listing_id: number;
  slug: string | null;
  title: string;
  price: string;
  category_name: string;
  note: string;
  glyph: string;
  tone: string;
  status: string;
  views: number;
  saved: number;
};

type ListingPage = { results?: MyListing[] };

export async function getMyListings(): Promise<MyListing[]> {
  const response = await apiFetch<ListingPage | MyListing[]>(
    "/listings/?mine=1&page_size=100",
  );
  const items = Array.isArray(response) ? response : (response.results ?? []);
  return items;
}
