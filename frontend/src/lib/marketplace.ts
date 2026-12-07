import type { MarketGlyphName } from "@/components/ornaments";
import { connection } from "next/server";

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
  name: string;
  shop: string;
  location: string;
  joined: string;
  rating: string;
  reviewCount: number;
  sales: number;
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

const API_BASE =
  process.env.API_BASE ??
  process.env.NEXT_PUBLIC_API_BASE ??
  "http://localhost:8000/api/v1";

type ApiListing = {
  listing_id: number;
  title: string;
  slug: string | null;
  price: string;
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

function formatPrice(value: string): string {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "EGP —";
  return `EGP ${amount.toLocaleString("en-US", {
    maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  })}`;
}

function formatPosted(value: string, now: number): string {
  const posted = new Date(value);
  if (Number.isNaN(posted.getTime())) return "Recently";

  const minutes = Math.max(0, Math.round((now - posted.getTime()) / 60000));
  if (minutes < 60) return minutes <= 1 ? "Just now" : `${minutes} minutes ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;

  const days = Math.round(hours / 24);
  if (days < 7) return days === 1 ? "1 day ago" : `${days} days ago`;

  return new Intl.DateTimeFormat("en-AE", {
    day: "numeric",
    month: "short",
  }).format(posted);
}

function mapListing(record: ApiListing, now: number): Listing | null {
  const priceValue = Number(record.price);
  if (!Number.isFinite(priceValue)) return null;

  const sellerId = record.seller_slug || slugify(record.seller?.user_name ?? "");
  const id = record.slug || String(record.listing_id);

  return {
    id,
    listingId: record.listing_id,
    title: record.title || record.category_name,
    category: record.category_name,
    categorySlug: record.category_slug || slugify(record.category_name),
    price: formatPrice(record.price),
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
    posted: formatPosted(record.created_at, now),
    createdAt: record.created_at,
    negotiable: record.negotiable ?? false,
    delivery: record.delivery || "",
    views: record.views ?? 0,
    saved: record.saved ?? 0,
    images: record.images ?? [],
    specs: record.specs ?? [],
    includes: record.includes ?? [],
  };
}

async function fetchListings(query = ""): Promise<ApiListing[]> {
  try {
    const response = await fetch(`${API_BASE}/listings/${query}`, {
      cache: "no-store",
    });
    if (response.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const retry = await fetch(`${API_BASE}/listings/${query}`, { cache: "no-store" });
      if (!retry.ok) return [];
      const body = (await retry.json()) as ListingPage;
      return body.results ?? [];
    }
    if (!response.ok) return [];
    const body = (await response.json()) as ListingPage;
    return body.results ?? [];
  } catch {
    return [];
  }
}

async function fetchAllListings(): Promise<Listing[]> {
  const records = await fetchListings("?page_size=100");
  const now = Date.now();
  return records
    .map((record) => mapListing(record, now))
    .filter((listing): listing is Listing => listing !== null);
}

export async function getAllListings(): Promise<Listing[]> {
  return fetchAllListings();
}

export async function getListings(): Promise<Listing[]> {
  await connection();

  const records = await fetchListings("?page_size=100");
  const now = Date.now();
  return records
    .map((record) => mapListing(record, now))
    .filter((listing): listing is Listing => listing !== null);
}

async function fetchCategories(): Promise<ApiCategory[]> {
  try {
    const response = await fetch(`${API_BASE}/categories/?page_size=100`, {
      cache: "no-store",
    });
    if (response.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const retry = await fetch(`${API_BASE}/categories/?page_size=100`, { cache: "no-store" });
      if (!retry.ok) return [];
      const body = (await retry.json()) as CategoryPage;
      return body.results ?? [];
    }
    if (!response.ok) return [];
    const body = (await response.json()) as CategoryPage;
    return body.results ?? [];
  } catch {
    return [];
  }
}

export async function getCategories(): Promise<Category[]> {
  await connection();

  const records = await fetchCategories();
  const bySlug = new Map(
    records.map((record) => [slugify(record.name), record]),
  );
  return categoryDefinitions.map((category) => {
    const record = bySlug.get(category.slug);
    return {
      ...category,
      id: record?.id,
      count: record?.listing_count ?? 0,
    };
  });
}

export async function getListing(id: string): Promise<Listing | undefined> {
  const response = await fetch(
    `${API_BASE}/listings/?slug=${encodeURIComponent(id)}`,
    { cache: "no-store" },
  );
  if (!response.ok) return undefined;
  const body = (await response.json()) as ListingPage;
  const record = body.results?.[0];
  if (!record) return undefined;
  return mapListing(record, Date.now()) ?? undefined;
}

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

export const conversations = [
  {
    id: "layla-lantern",
    sellerId: "layla-al-nuaimi",
    listingId: "brass-lantern",
    unread: 2,
    time: "10:24",
    last: "I can hold it until Thursday if you would like to see it in daylight.",
    messages: [
      { from: "seller", text: "Good morning! The lantern is still available.", time: "09:58" },
      { from: "buyer", text: "Lovely. Is the glass original?", time: "10:04" },
      { from: "seller", text: "It is — the cup and frame are original. I can send a close-up.", time: "10:18" },
      { from: "seller", text: "I can hold it until Thursday if you would like to see it in daylight.", time: "10:24" },
    ],
  },
  {
    id: "sara-abaya",
    sellerId: "sara-mansour",
    listingId: "embroidered-linen-abaya",
    unread: 0,
    time: "Yesterday",
    last: "The measurements are in the listing, and I can adjust the cuffs.",
    messages: [
      { from: "buyer", text: "Would the abaya fit someone 168 cm tall?", time: "16:20" },
      { from: "seller", text: "Yes — the length is 138 cm. It falls just above the ankle.", time: "16:42" },
      { from: "seller", text: "The measurements are in the listing, and I can adjust the cuffs.", time: "16:44" },
    ],
  },
  {
    id: "omar-lamp",
    sellerId: "omar-haddad",
    listingId: "mid-century-lamp",
    unread: 0,
    time: "Tuesday",
    last: "The rewiring receipt is in the box, so you have the full record.",
    messages: [
      { from: "buyer", text: "Is the lamp switch original?", time: "11:10" },
      { from: "seller", text: "The switch is new, but I kept the original in the box.", time: "11:36" },
      { from: "seller", text: "The rewiring receipt is in the box, so you have the full record.", time: "11:38" },
    ],
  },
  {
    id: "khalid-camera",
    sellerId: "khalid-rahman",
    listingId: "vintage-film-camera",
    unread: 1,
    time: "Monday",
    last: "The shutter test sheet is attached. Happy to answer anything else.",
    messages: [
      { from: "buyer", text: "Can you share the shutter test?", time: "18:02" },
      { from: "seller", text: "Of course. The sheet is attached to the listing.", time: "18:20" },
      { from: "seller", text: "The shutter test sheet is attached. Happy to answer anything else.", time: "18:21" },
    ],
  },
  {
    id: "layla-rug",
    sellerId: "layla-al-nuaimi",
    listingId: "handwoven-rug",
    unread: 0,
    time: "Last week",
    last: "The rug is 180 by 260 cm, and the colours are warm in daylight.",
    messages: [
      { from: "buyer", text: "What are the exact dimensions?", time: "13:15" },
      { from: "seller", text: "The rug is 180 by 260 cm, and the colours are warm in daylight.", time: "13:40" },
    ],
  },
];

export const notifications = [
  {
    id: "n1",
    title: "Your camera is on the way",
    body: "Omar's Workshop handed your parcel to the courier. Tracking is available in Orders.",
    time: "12 minutes ago",
    tone: "teal",
    unread: true,
    href: "/orders",
  },
  {
    id: "n2",
    title: "Layla replied to you",
    body: "She can hold the brass lantern until Thursday.",
    time: "1 hour ago",
    tone: "clay",
    unread: true,
    href: "/messages/layla-lantern",
  },
  {
    id: "n3",
    title: "Price dropped on a saved find",
    body: "The mid-century desk lamp is now EGP 310, down from EGP 350.",
    time: "3 hours ago",
    tone: "gold",
    unread: true,
    href: "/listing/mid-century-lamp",
  },
  {
    id: "n4",
    title: "Leave a review for your tagine",
    body: "Tell other buyers how the glazed ceramic tagine arrived.",
    time: "Yesterday",
    tone: "ruby",
    unread: false,
    href: "/account/reviews",
  },
  {
    id: "n5",
    title: "Your listing is live",
    body: "Hand-cut brass lantern is now visible in Home & Living.",
    time: "2 days ago",
    tone: "gold",
    unread: false,
    href: "/listing/brass-lantern",
  },
  {
    id: "n6",
    title: "A new safety tip for sellers",
    body: "Keep conversations and payments inside Ittifaq so every deal stays protected.",
    time: "3 days ago",
    tone: "teal",
    unread: false,
    href: "/trust-safety",
  },
];

export const reviews = [
  {
    id: "r1",
    listingId: "brass-lantern",
    listingTitle: "Hand-cut brass lantern",
    sellerId: "layla-al-nuaimi",
    from: "Noor A.",
    rating: 5,
    date: "Nov 2026",
    body: "Packed beautifully and exactly as described. The lantern throws the loveliest pattern on the wall.",
    reply: "Thank you, Noor. I'm so glad it found a good corner.",
  },
  {
    id: "r2",
    listingId: "embroidered-linen-abaya",
    listingTitle: "Embroidered linen abaya",
    sellerId: "sara-mansour",
    from: "Hind M.",
    rating: 5,
    date: "Oct 2026",
    body: "The fabric is even softer in person. Sara answered every question and the alterations were perfect.",
    reply: "It was a pleasure. Enjoy the cooler evenings!",
  },
  {
    id: "r3",
    listingId: "vintage-film-camera",
    listingTitle: "Vintage film camera",
    sellerId: "khalid-rahman",
    from: "Yousef K.",
    rating: 4,
    date: "Oct 2026",
    body: "Camera works well and the lens is clean. Shipping took an extra day, but the packing was excellent.",
    reply: "Thanks for the patience — the courier had a delay that week.",
  },
  {
    id: "r4",
    listingId: "ceramic-tagine",
    listingTitle: "Glazed ceramic tagine",
    sellerId: "layla-al-nuaimi",
    from: "Mariam S.",
    rating: 5,
    date: "Sep 2026",
    body: "A beautiful piece and a very honest listing about the small chip. Dinner tasted better in it.",
    reply: "That is the best compliment. Thank you, Mariam.",
  },
  {
    id: "r5",
    listingId: "mid-century-lamp",
    listingTitle: "Mid-century desk lamp",
    sellerId: "omar-haddad",
    from: "Faisal R.",
    rating: 5,
    date: "Sep 2026",
    body: "Omar rewired it properly and included the original switch. Warm light, solid base, no surprises.",
    reply: "Glad the lamp is useful. The original switch is a nice little detail.",
  },
  {
    id: "r6",
    listingId: "linen-shirt",
    listingTitle: "Oversized linen shirt",
    sellerId: "sara-mansour",
    from: "Reem H.",
    rating: 5,
    date: "Aug 2026",
    body: "Exactly the relaxed fit I wanted. The colour is a soft cream, not yellow at all.",
    reply: "Cream linen is hard to photograph — thank you for the kind note.",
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
      "You can pause or close your stall from Account settings. Existing orders and conversations stay available until they are complete, so buyers are never left without a record.",
  },
  {
    question: "How are featured finds chosen?",
    answer:
      "We look for clear photos, honest descriptions, verified sellers, and a little character. Featured spots are not paid placements; they are chosen by the community team.",
  },
];

export function getSeller(id: string) {
  return sellers.find((seller) => seller.id === id);
}

export async function getSellerListings(sellerId: string) {
  const allListings = await getListings();
  return allListings.filter((listing) => listing.sellerId === sellerId);
}

export function getCategory(slug: string) {
  return categories.find((category) => category.slug === slug);
}

export function getConversation(id: string) {
  return conversations.find((conversation) => conversation.id === id);
}
