import type { Listing } from "./marketplace";

export type CategoryFilterOption = {
  value: string;
  keywords: string[];
};

export type CategoryFilterGroup = {
  key: string;
  label: string;
  options: CategoryFilterOption[];
};

export type CategoryFilterDefinition = {
  slug: string;
  label: string;
  groups: CategoryFilterGroup[];
};

export const categoryFilterDefinitions: CategoryFilterDefinition[] = [
  {
    slug: "home-living",
    label: "Home & Living",
    groups: [
      {
        key: "material",
        label: "Material",
        options: [
          { value: "Brass", keywords: ["brass"] },
          { value: "Ceramic", keywords: ["ceramic", "clay", "stoneware"] },
          { value: "Wool", keywords: ["wool"] },
          { value: "Cotton", keywords: ["cotton"] },
          { value: "Wood", keywords: ["wood", "walnut", "teak"] },
        ],
      },
      {
        key: "room",
        label: "Room",
        options: [
          {
            value: "Living room",
            keywords: ["living room", "sofa", "rug", "cushion"],
          },
          { value: "Bedroom", keywords: ["bedroom", "bedside", "lamp"] },
          { value: "Kitchen", keywords: ["kitchen", "tagine", "dining", "serve"] },
          { value: "Outdoor", keywords: ["outdoor", "balcony", "garden"] },
        ],
      },
      {
        key: "style",
        label: "Style",
        options: [
          {
            value: "Handmade",
            keywords: ["handmade", "hand-", "handwoven", "hand-cut", "hand-thrown"],
          },
          {
            value: "Vintage",
            keywords: ["vintage", "mid-century", "antique", "1970s"],
          },
          { value: "Minimal", keywords: ["minimal", "simple", "clean"] },
          { value: "Bold", keywords: ["bold", "stripe", "saffron", "teal"] },
        ],
      },
    ],
  },
  {
    slug: "fashion",
    label: "Fashion",
    groups: [
      {
        key: "type",
        label: "Type",
        options: [
          { value: "Abayas", keywords: ["abaya"] },
          { value: "Shirts", keywords: ["shirt"] },
          { value: "Dresses", keywords: ["dress", "kaftan"] },
          { value: "Bags", keywords: ["handbag", "tote", "clutch", "purse"] },
          {
            value: "Accessories",
            keywords: ["scarf", "jewel", "watch", "belt", "accessory"],
          },
        ],
      },
      {
        key: "fabric",
        label: "Fabric",
        options: [
          { value: "Linen", keywords: ["linen"] },
          { value: "Cotton", keywords: ["cotton"] },
          { value: "Silk", keywords: ["silk"] },
          { value: "Wool", keywords: ["wool"] },
          { value: "Leather", keywords: ["leather", "suede"] },
        ],
      },
      {
        key: "fit",
        label: "Fit",
        options: [
          { value: "Relaxed", keywords: ["relaxed", "loose"] },
          { value: "Oversized", keywords: ["oversized"] },
          { value: "Tailored", keywords: ["tailored", "fitted", "slim"] },
        ],
      },
    ],
  },
  {
    slug: "devices",
    label: "Devices",
    groups: [
      {
        key: "type",
        label: "Type",
        options: [
          {
            value: "Phones",
            keywords: ["phone", "iphone", "android", "smartphone"],
          },
          { value: "Cameras", keywords: ["camera", "lens", "35mm", "dslr"] },
          { value: "Laptops", keywords: ["laptop", "macbook", "notebook"] },
          {
            value: "Audio",
            keywords: ["audio", "headphone", "speaker", "cassette", "record player"],
          },
          {
            value: "Gaming",
            keywords: ["console", "playstation", "xbox", "nintendo"],
          },
        ],
      },
      {
        key: "brand",
        label: "Brand",
        options: [
          { value: "Apple", keywords: ["apple", "iphone", "macbook", "ipad"] },
          { value: "Samsung", keywords: ["samsung", "galaxy"] },
          { value: "Sony", keywords: ["sony"] },
          { value: "Canon", keywords: ["canon"] },
          {
            value: "Other",
            keywords: ["nikon", "fujifilm", "panasonic", "lg", "google"],
          },
        ],
      },
      {
        key: "state",
        label: "State",
        options: [
          { value: "Tested", keywords: ["tested", "serviced", "working"] },
          { value: "Sealed", keywords: ["sealed", "unopened", "brand new"] },
          { value: "For parts", keywords: ["for parts", "faulty", "repair"] },
        ],
      },
    ],
  },
  {
    slug: "vehicles",
    label: "Vehicles",
    groups: [
      {
        key: "type",
        label: "Type",
        options: [
          { value: "Cars", keywords: ["car", "sedan", "suv", "hatchback"] },
          {
            value: "Motorcycles",
            keywords: ["motorcycle", "scooter", "moped"],
          },
          { value: "Bicycles", keywords: ["bicycle", "cycle", "bike"] },
          { value: "Parts", keywords: ["tyre", "wheel", "brake", "spare part"] },
        ],
      },
      {
        key: "fuel",
        label: "Fuel",
        options: [
          { value: "Petrol", keywords: ["petrol", "gasoline"] },
          { value: "Diesel", keywords: ["diesel"] },
          { value: "Electric", keywords: ["electric", " ev "] },
          { value: "Hybrid", keywords: ["hybrid"] },
        ],
      },
      {
        key: "transmission",
        label: "Transmission",
        options: [
          { value: "Automatic", keywords: ["automatic", "auto"] },
          { value: "Manual", keywords: ["manual", "stick shift"] },
        ],
      },
    ],
  },
  {
    slug: "collectibles",
    label: "Collectibles",
    groups: [
      {
        key: "type",
        label: "Type",
        options: [
          {
            value: "Music",
            keywords: ["record", "vinyl", "cassette", "instrument", "oud", "guitar"],
          },
          { value: "Books", keywords: ["book", "manuscript", "magazine", "comic"] },
          {
            value: "Decor",
            keywords: ["dallah", "vase", "lantern", "figurine", "decor", "candle"],
          },
          { value: "Cameras", keywords: ["camera", "lens", "film"] },
          { value: "Coins", keywords: ["coin", "banknote", "stamp"] },
        ],
      },
      {
        key: "era",
        label: "Era",
        options: [
          {
            value: "Antique",
            keywords: ["antique", "1800s", "1900s", "ottoman"],
          },
          {
            value: "Mid-century",
            keywords: ["mid-century", "1950s", "1960s", "1970s"],
          },
          { value: "Retro", keywords: ["retro", "1980s", "1990s", "vintage"] },
          { value: "Modern", keywords: ["modern", "contemporary", "2000s"] },
        ],
      },
      {
        key: "origin",
        label: "Origin",
        options: [
          { value: "Egypt", keywords: ["egypt", "cairo"] },
          { value: "Saudi Arabia", keywords: ["saudi", "riyadh", "jeddah"] },
          {
            value: "UAE",
            keywords: ["uae", "dubai", "abu dhabi", "sharjah"],
          },
          { value: "Levant", keywords: ["lebanon", "syria", "jordan", "palestine"] },
        ],
      },
    ],
  },
  {
    slug: "services",
    label: "Services",
    groups: [
      {
        key: "service",
        label: "Service",
        options: [
          {
            value: "Repairs",
            keywords: ["repair", "fix", "maintenance", "handyman"],
          },
          { value: "Tutoring", keywords: ["tutor", "lesson", "teacher", "course"] },
          { value: "Catering", keywords: ["catering", "food", "chef", "baking"] },
          {
            value: "Photography",
            keywords: ["photography", "videography", "photo shoot"],
          },
          { value: "Beauty", keywords: ["hair", "makeup", "beauty", "salon"] },
        ],
      },
      {
        key: "mode",
        label: "Mode",
        options: [
          { value: "On-site", keywords: ["on-site", "home visit", "in person"] },
          { value: "Remote", keywords: ["remote", "online", "virtual"] },
          { value: "Delivery", keywords: ["delivery", "courier", "drop-off"] },
        ],
      },
    ],
  },
];

export function categoryFilterName(categorySlug: string, filterKey: string) {
  return `${categorySlug}.${filterKey}`;
}

function listingText(listing: Listing) {
  return [
    listing.title,
    listing.category,
    listing.note,
    listing.description,
    ...listing.specs.map((spec) => `${spec.label} ${spec.value}`),
  ]
    .join(" ")
    .toLowerCase();
}

export function matchesCategoryFilterOption(
  listing: Listing,
  option: CategoryFilterOption,
) {
  const text = listingText(listing);
  return option.keywords.some((keyword) => text.includes(keyword));
}
