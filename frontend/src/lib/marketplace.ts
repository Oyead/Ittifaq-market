import type { MarketGlyphName } from "@/components/ornaments";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { cache } from "react";

import { serverApiHeaders, serverApiUrl, serverApiUrls } from "./server-api";

export type MarketTone = "clay" | "teal" | "gold" | "ruby";

export type Category = {
  id?: number;
  slug: string;
  name: string;
  count: number;
  blurb: string;
  glyph: MarketGlyphName;
  tone: MarketTone;
  gradient: string;
};

export type Seller = {
  id: string;
  userId?: number;
  name: string;
  shop: string;
  location: string;
  joined: string;
  joinedAt?: string;
  rating: string;
  reviewCount: number;
  sales: number;
  activeListings?: number;
  responseTime: string;
  bio: string;
  glyph: MarketGlyphName;
  tone: MarketTone;
  verified: boolean;
  badges: string[];
};

export type Listing = {
  id: string;
  listingId: number;
  title: string;
  category: string;
  categorySlug: string;
  price: string;
  priceValue: number;
  location: string;
  note: string;
  description: string;
  glyph: MarketGlyphName;
  tone: MarketTone;
  badge?: string;
  sellerId: string;
  sellerUserId: number | null;
  condition: string;
  posted: string;
  createdAt: string;
  negotiable: boolean;
  delivery: string;
  views: number;
  saved: number;
  images: string[];
  specs: { label: string; value: string }[];
  includes: string[];
};

const categoryDefinitions: Omit<Category, "count">[] = [
  {
    slug: "home-living",
    name: "Home & Living",
    blurb: "Hand-thrown ceramics, woven textiles, and lamps that turn a room golden.",
    glyph: "home",
    tone: "clay",
    gradient: "from-brand/8 via-cream to-sand",
  },
  {
    slug: "devices",
    name: "Devices",
    blurb: "Tested phones, cameras, and small electronics from trusted sellers.",
    glyph: "device",
    tone: "teal",
    gradient: "from-success/10 via-cream to-sand",
  },
  {
    slug: "fashion",
    name: "Fashion",
    blurb: "Tailored pieces, vintage abayas, and accessories with a story.",
    glyph: "fashion",
    tone: "gold",
    gradient: "from-gold/15 via-cream to-sand",
  },
  {
    slug: "vehicles",
    name: "Vehicles",
    blurb: "Family cars, weekend rides, and well-kept daily drivers.",
    glyph: "vehicle",
    tone: "ruby",
    gradient: "from-brand/6 via-cream to-sand",
  },
  {
    slug: "services",
    name: "Services",
    blurb: "Repairs, tutoring, catering, and local craftspeople near you.",
    glyph: "service",
    tone: "teal",
    gradient: "from-success/8 via-cream to-sand",
  },
  {
    slug: "collectibles",
    name: "Collectibles",
    blurb: "Books, coins, records, and rare objects with a little history.",
    glyph: "collectible",
    tone: "ruby",
    gradient: "from-gold/10 via-cream to-sand",
  },
];

export const categories: Category[] = categoryDefinitions.map((category) => ({
  ...category,
  count: 0,
}));

export const sellers: Seller[] = [
  {
    id: "layla-al-nuaimi",
    name: "Layla Al Nuaimi",
    shop: "Layla's Finds",
    location: "Zamalek, Cairo",
    joined: "March 2021",
    rating: "4.9",
    reviewCount: 184,
    sales: 312,
    responseTime: "Usually replies within an hour",
    bio: "I collect quiet, useful objects with a little patina. Every piece is cleaned, photographed in daylight, and packed with care.",
    glyph: "home",
    tone: "clay",
    verified: true,
    badges: ["Phone verified", "Top seller", "Fast shipper"],
  },
  {
    id: "sara-mansour",
    name: "Sara Mansour",
    shop: "Sara Stitches",
    location: "Maadi, Cairo",
    joined: "August 2020",
    rating: "5.0",
    reviewCount: 76,
    sales: 210,
    responseTime: "Usually replies within two hours",
    bio: "Small-batch tailoring, vintage abayas, and hand-finished accessories. I mend and alter every piece before it leaves the studio.",
    glyph: "fashion",
    tone: "gold",
    verified: true,
    badges: ["Phone verified", "Made locally", "Repeat buyers"],
  },
  {
    id: "omar-haddad",
    name: "Omar Haddad",
    shop: "Omar's Workshop",
    location: "Dokki, Giza",
    joined: "January 2022",
    rating: "4.8",
    reviewCount: 96,
    sales: 140,
    responseTime: "Usually replies same day",
    bio: "I repair and restore small electronics. If I sell it, it has been tested, cleaned, and comes with an honest note about its condition.",
    glyph: "device",
    tone: "teal",
    verified: true,
    badges: ["Phone verified", "Tested devices", "12-month notes"],
  },
  {
    id: "khalid-rahman",
    name: "Khalid Rahman",
    shop: "Rahman Rare",
    location: "Smouha, Alexandria",
    joined: "November 2019",
    rating: "4.7",
    reviewCount: 58,
    sales: 88,
    responseTime: "Usually replies within a day",
    bio: "Records, books, cameras, and small curiosities. I like objects that carry a date and a story you can hold.",
    glyph: "collectible",
    tone: "ruby",
    verified: true,
    badges: ["Phone verified", "Collector", "Careful packer"],
  },
];

async function serverFetch(
  url: string,
  options: { cache?: RequestCache; acceptLanguage?: string } = {},
): Promise<Response> {
  const headers = await serverApiHeaders(
    options.acceptLanguage ? { "Accept-Language": options.acceptLanguage } : undefined,
  );
  return fetch(url, { headers, cache: "no-store" });
}

async function serverFetchApi(
  path: string,
  options: { cache?: RequestCache; acceptLanguage?: string } = {},
): Promise<Response | null> {
  const urls = await serverApiUrls(path);
  for (const url of urls) {
    try {
      const response = await serverFetch(url, options);
      if (response.ok) return response;
      if (response.status === 429) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        const retry = await serverFetch(url, options);
        if (retry.ok) return retry;
      }
    } catch {
      // try next base
    }
  }
  return null;
}

type ApiListing = {
  listing_id: number;
  title: string;
  slug: string | null;
  price: string;
  category?: number;
  category_name: string;
  category_slug: string;
  seller: {
    user_id: number;
    user_name: string;
    location: string | null;
  } | null;
  seller_slug: string;
  description: string | null;
  note: string;
  picture_url: string | null;
  images?: string[];
  glyph: string;
  tone: string;
  badge: string;
  condition_label: string;
  views: number;
  saved: number;
  negotiable: boolean;
  delivery: string;
  specs: { label: string; value: string }[];
  includes: string[];
  status: string;
  location: string | null;
  created_at: string;
};

type ListingPage = {
  results: ApiListing[];
};

type ApiSeller = {
  user_id: number;
  slug: string;
  name: string;
  shop: string;
  location: string | null;
  joined: string;
  joined_at: string;
  rating: string;
  review_count: number;
  sales: number;
  active_listings: number;
  bio: string;
  glyph: string;
  tone: string;
  verified: boolean;
  badges: string[];
};

type ApiCategory = {
  id: number;
  name: string;
  listing_count: number;
};

type CategoryPage = {
  results: ApiCategory[];
};

const marketTones = new Set<MarketTone>(["clay", "teal", "gold", "ruby"]);

function asTone(value: string): MarketTone {
  return marketTones.has(value as MarketTone) ? (value as MarketTone) : "clay";
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatPrice(value: string, locale = "en"): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return locale === "ar" ? "ج.م —" : "EGP —";
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

function formatPosted(value: string, now: number, locale = "en"): string {
  const posted = new Date(value);
  if (Number.isNaN(posted.getTime())) return locale === "ar" ? "منذ قليل" : "Recently";

  const minutes = Math.max(0, Math.round((now - posted.getTime()) / 60000));
  if (minutes < 60) {
    if (locale === "ar") return minutes <= 1 ? "الآن" : `منذ ${minutes} دقيقة`;
    return minutes <= 1 ? "Just now" : `${minutes} minutes ago`;
  }

  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    if (locale === "ar") return hours === 1 ? "منذ ساعة" : `منذ ${hours} ساعات`;
    return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  }

  const days = Math.round(hours / 24);
  if (days < 7) {
    if (locale === "ar") return days === 1 ? "منذ يوم" : `منذ ${days} أيام`;
    return days === 1 ? "1 day ago" : `${days} days ago`;
  }

  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    day: "numeric",
    month: "short",
  }).format(posted);
}

const CATEGORY_ID_TO_SLUG: Record<number, string> = {
  1: "home-living",
  2: "fashion",
  3: "collectibles",
  4: "devices",
  5: "vehicles",
  6: "services",
};

function mapListing(record: ApiListing, now: number, locale = "en"): Listing | null {
  const priceValue = Number(record.price);
  if (!Number.isFinite(priceValue)) return null;

  const sellerId = record.seller_slug || slugify(record.seller?.user_name ?? "");
  const id = record.slug || String(record.listing_id);
  const categorySlug =
    record.category_slug ||
    (typeof record.category === "number" ? CATEGORY_ID_TO_SLUG[record.category] : "") ||
    slugify(record.category_name);

  return {
    id,
    listingId: record.listing_id,
    title: record.title || record.category_name,
    category: record.category_name,
    categorySlug,
    price: formatPrice(record.price, locale),
    priceValue,
    location: record.location ?? record.seller?.location ?? "Egypt",
    note: record.note || "",
    description: record.description ?? "",
    glyph: (record.glyph as Listing["glyph"]) || "collectible",
    tone: asTone(record.tone),
    badge: record.badge || undefined,
    sellerId,
    sellerUserId: record.seller?.user_id ?? null,
    condition: record.condition_label || "Used",
    posted: formatPosted(record.created_at, now, locale),
    createdAt: record.created_at,
    negotiable: record.negotiable ?? false,
    delivery: record.delivery || "",
    views: record.views ?? 0,
    saved: record.saved ?? 0,
    images: record.images?.length
      ? record.images
      : record.picture_url
        ? [record.picture_url]
        : [],
    specs: record.specs ?? [],
    includes: record.includes ?? [],
  };
}

async function fetchListings(query = ""): Promise<ApiListing[]> {
  try {
    const response = await serverFetchApi(`/listings/${query}`);
    if (!response) return [];
    const body = (await response.json()) as ListingPage;
    return body.results ?? [];
  } catch {
    return [];
  }
}

async function fetchAllListings(locale = "en"): Promise<Listing[]> {
  const records = await fetchListings("?page_size=100");
  const now = Date.now();
  return records
    .map((record) => mapListing(record, now, locale))
    .filter((listing): listing is Listing => listing !== null);
}

export async function getAllListings(locale = "en"): Promise<Listing[]> {
  await connection();

  return fetchAllListings(locale);
}

export async function getListings(locale = "en"): Promise<Listing[]> {
  await connection();

  return fetchAllListings(locale);
}

async function fetchCategories(): Promise<ApiCategory[]> {
  try {
    const response =
      (await serverFetchApi("/categories/?page_size=100", { acceptLanguage: "en" })) ??
      (await serverFetchApi("/categories/?page_size=100"));
    if (!response) return [];
    const body = (await response.json()) as CategoryPage;
    return body.results ?? [];
  } catch {
    return [];
  }
}

export async function getCategories(locale = "en"): Promise<Category[]> {
  await connection();

  const [records, listings, tNames, tBlurbs] = await Promise.all([
    fetchCategories(),
    fetchAllListings(locale),
    getTranslations({ locale, namespace: "Ui.Header.categories" }),
    getTranslations({ locale, namespace: "Ui.CategoryBlurbs" }),
  ]);
  const bySlug = new Map(
    records.map((record) => [slugify(record.name), record]),
  );
  const countsFromListings = new Map<string, number>();
  for (const listing of listings) {
    countsFromListings.set(
      listing.categorySlug,
      (countsFromListings.get(listing.categorySlug) ?? 0) + 1,
    );
  }
  return categoryDefinitions.map((category) => {
    const record = bySlug.get(category.slug);
    const apiCount = record?.listing_count ?? 0;
    return {
      ...category,
      name: tNames(category.slug),
      blurb: tBlurbs(category.slug),
      id: record?.id,
      count: apiCount > 0 ? apiCount : (countsFromListings.get(category.slug) ?? 0),
    };
  });
}

export const getListing = cache(
  async (id: string, locale = "en"): Promise<Listing | undefined> => {
    await connection();

    try {
      const response = await serverFetchApi(`/listings/?slug=${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      if (!response) return undefined;
      const body = (await response.json()) as ListingPage;
      const record = body.results?.[0];
      if (!record) return undefined;
      return mapListing(record, Date.now(), locale) ?? undefined;
    } catch (error) {
      console.error(`[marketplace] listing ${id} failed`, error);
      return undefined;
    }
  },
);

export const orders = [
  {
    id: "ITQ-2048",
    date: "Nov 26, 2026",
    status: "In transit",
    statusTone: "teal",
    total: "EGP 740",
    sellerId: "khalid-rahman",
    listingId: "vintage-film-camera",
    tracking: "Courier picked up today at 09:40",
    steps: ["Order placed", "Payment confirmed", "Packed", "In transit", "Delivered"],
    activeStep: 3,
  },
  {
    id: "ITQ-2019",
    date: "Nov 18, 2026",
    status: "Delivered",
    statusTone: "gold",
    total: "EGP 240",
    sellerId: "layla-al-nuaimi",
    listingId: "brass-lantern",
    tracking: "Delivered to your door",
    steps: ["Order placed", "Payment confirmed", "Packed", "In transit", "Delivered"],
    activeStep: 4,
  },
  {
    id: "ITQ-1994",
    date: "Nov 07, 2026",
    status: "Processing",
    statusTone: "clay",
    total: "EGP 620",
    sellerId: "sara-mansour",
    listingId: "embroidered-linen-abaya",
    tracking: "Seller is preparing your order",
    steps: ["Order placed", "Payment confirmed", "Packed", "In transit", "Delivered"],
    activeStep: 1,
  },
  {
    id: "ITQ-1932",
    date: "Oct 22, 2026",
    status: "Delivered",
    statusTone: "gold",
    total: "EGP 185",
    sellerId: "layla-al-nuaimi",
    listingId: "ceramic-tagine",
    tracking: "Delivered and reviewed",
    steps: ["Order placed", "Payment confirmed", "Packed", "In transit", "Delivered"],
    activeStep: 4,
  },
];

export const faqs = [
  {
    question: "How does Ittifaq keep payments safe?",
    answer:
      "Payments run through regional providers and stay recorded in your order. We never ask you to share card details in chat. If something goes wrong, open the order and contact support with the payment record.",
  },
  {
    question: "When should I verify my phone number?",
    answer:
      "Buyers can browse before verifying, but sellers need a verified phone number before a listing goes live. Verification helps keep the marketplace human and reduces fake stalls.",
  },
  {
    question: "Can I meet a seller in person?",
    answer:
      "Yes. Choose pickup when you check out, then agree on a public place and a time in Messages. Keep the conversation inside Ittifaq so there is a record if you need help.",
  },
  {
    question: "What if an item is not as described?",
    answer:
      "Open the order and select “Report an issue” within 48 hours of delivery. Add photos and a short note. We will review the listing and payment record and help both sides find a fair resolution.",
  },
  {
    question: "How do I close my stall?",
    answer:
      "You can pause or close your stall from Settings. Existing orders and conversations stay available until they are complete, so buyers are never left without a record.",
  },
  {
    question: "How are featured finds chosen?",
    answer:
      "We look for clear photos, honest descriptions, verified sellers, and a little character. Featured spots are not paid placements; they are chosen by the community team.",
  },
];

export function getSeller(id: string, _locale = "en") {
  void _locale;
  return sellers.find((seller) => seller.id === id);
}

export const getSellerProfile = cache(
  async (id: string): Promise<Seller | undefined> => {
    await connection();

    try {
      const response = await serverFetchApi(`/sellers/${encodeURIComponent(id)}/`, {
        cache: "no-store",
      });
      if (!response) return undefined;

      const record = (await response.json()) as ApiSeller;
      return {
        id: record.slug,
        userId: record.user_id,
        name: record.name,
        shop: record.shop,
        location: record.location ?? "Location not set",
        joined: record.joined,
        joinedAt: record.joined_at,
        rating: record.rating,
        reviewCount: record.review_count,
        sales: record.sales,
        activeListings: record.active_listings,
        responseTime: "",
        bio: record.bio,
        glyph: (record.glyph as Seller["glyph"]) || "home",
        tone: asTone(record.tone),
        verified: record.verified,
        badges: record.badges,
      };
    } catch (error) {
      console.error(`[marketplace] seller ${id} failed`, error);
      return undefined;
    }
  },
);

export async function getSellerListings(sellerId: string, locale = "en") {
  const allListings = await getListings(locale);
  return allListings.filter((listing) => listing.sellerId === sellerId);
}

export function getCategory(slug: string) {
  return categories.find((category) => category.slug === slug);
}
