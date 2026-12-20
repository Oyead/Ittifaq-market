import type { MarketGlyphName } from "@/components/ornaments";

import { apiFetch } from "./api";
import { formatPrice } from "./format";
import type { MarketTone } from "./marketplace";

export type FavoriteListing = {
  id: string;
  listingId: number;
  title: string;
  category: string;
  price: string;
  location: string;
  note: string;
  glyph: MarketGlyphName;
  tone: MarketTone;
  badge?: string;
  images: string[];
};

type ApiFavoriteListing = {
  listing_id: number;
  title: string;
  slug: string | null;
  price: string;
  category_name: string;
  location: string | null;
  note: string;
  glyph: string;
  tone: string;
  badge: string;
  picture_url?: string | null;
  images?: string[];
};

type ListingPage = { results?: ApiFavoriteListing[] };

type FavoriteCount = { count: number };

const marketTones = new Set<MarketTone>(["clay", "teal", "gold", "ruby"]);

function asTone(value: string): MarketTone {
  return marketTones.has(value as MarketTone) ? (value as MarketTone) : "clay";
}

function mapFavorite(record: ApiFavoriteListing, locale: string): FavoriteListing {
  return {
    id: record.slug || String(record.listing_id),
    listingId: record.listing_id,
    title: record.title || record.category_name,
    category: record.category_name,
    price: formatPrice(record.price, locale),
    location: record.location ?? "Egypt",
    note: record.note || "",
    glyph: (record.glyph as MarketGlyphName) || "collectible",
    tone: asTone(record.tone),
    badge: record.badge || undefined,
    images: record.images?.length
      ? record.images
      : record.picture_url
        ? [record.picture_url]
        : [],
  };
}

export async function getFavoriteListings(locale = "en"): Promise<FavoriteListing[]> {
  const response = await apiFetch<ListingPage | ApiFavoriteListing[]>(
    "/listings/?favorites=1&page_size=100",
  );
  const items = Array.isArray(response) ? response : (response.results ?? []);
  return items.map((record) => mapFavorite(record, locale));
}

export async function getFavoriteCount(): Promise<number> {
  const response = await apiFetch<FavoriteCount>("/listings/favorites-count/");
  return response.count ?? 0;
}
