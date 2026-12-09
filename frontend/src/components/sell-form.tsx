"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import { MarketSelect } from "@/components/market-select";
import { SellPhotoPicker } from "@/components/sell-photo-picker";
import { TrustStrip } from "@/components/ui";
import { createListing } from "@/lib/listings";
import type { Category } from "@/lib/marketplace";

const CONDITION_OPTIONS = [
  { label: "Like new", value: "Like new", api: "used" as const },
  { label: "Excellent", value: "Excellent", api: "used" as const },
  { label: "Good", value: "Good", api: "used" as const },
  { label: "For parts", value: "For parts", api: "used" as const },
  { label: "Brand new", value: "Brand new", api: "new" as const },
];

const DELIVERY_OPTIONS = [
  "Pickup only",
  "Pickup or local delivery",
  "Courier across Egypt",
];

const OFFER_OPTIONS = [
  { label: "No, fixed price", value: "No, fixed price", negotiable: false },
  { label: "Yes, quietly", value: "Yes, quietly", negotiable: true },
  { label: "Yes, actively", value: "Yes, actively", negotiable: true },
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function SellForm({
  categories,
  defaultTitle = "",
  defaultPrice = "",
  defaultCategory,
}: {
  categories: Category[];
  defaultTitle?: string;
  defaultPrice?: string;
  defaultCategory?: string;
}) {
  const router = useRouter();
  const { user, ready } = useAuth();

  const [title, setTitle] = useState(defaultTitle);
  const [categorySlug, setCategorySlug] = useState(
    categories.some((category) => category.slug === defaultCategory)
      ? (defaultCategory as string)
      : (categories[0]?.slug ?? ""),
  );
  const [condition, setCondition] = useState("Excellent");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [delivery, setDelivery] = useState("Pickup or local delivery");
  const [price, setPrice] = useState(defaultPrice);
  const [offers, setOffers] = useState("Yes, quietly");
  const [agreed, setAgreed] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ label: c.name, value: c.slug })),
    [categories],
  );

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!ready) return;
    if (!user) {
      router.push("/login?next=/sell");
      return;
    }
    if (!title.trim()) {
      setError("Please add a listing title.");
      return;
    }
    const priceValue = Number(price);
    if (!Number.isFinite(priceValue) || priceValue < 0 || price === "") {
      setError("Please enter a valid price.");
      return;
    }
    if (photos.length === 0) {
      setError("Please add at least one photo of your item.");
      return;
    }
    if (!agreed) {
      setError("Please confirm the seller standards before publishing.");
      return;
    }

    const selectedCategory = categories.find((c) => c.slug === categorySlug) ?? categories[0];
    if (!selectedCategory?.id) {
      setError("Categories are not available right now. Please try again.");
      return;
    }

    const conditionMeta = CONDITION_OPTIONS.find((c) => c.value === condition) ?? CONDITION_OPTIONS[1];
    const offerMeta = OFFER_OPTIONS.find((o) => o.value === offers) ?? OFFER_OPTIONS[1];
    const slug = `${slugify(title) || "listing"}-${Date.now().toString(36)}`;

    setSubmitting(true);
    try {
      const created = await createListing({
        title: title.trim(),
        price: String(priceValue),
        category: selectedCategory.id,
        description: description.trim(),
        note: description.trim().slice(0, 140),
        condition: conditionMeta.api,
        condition_label: conditionMeta.value,
        location: location.trim(),
        delivery,
        negotiable: offerMeta.negotiable,
        status: "active",
        slug,
        images: photos,
      });
      const destination = created.slug || slug;
      if (created.status && created.status !== "active") {
        setError("Your listing was saved, but it needs review before it can go live.");
        return;
      }
      setTitle("");
      setCategorySlug(categories[0]?.slug ?? "");
      setCondition("Excellent");
      setDescription("");
      setLocation("");
      setDelivery("Pickup or local delivery");
      setPrice("");
      setOffers("Yes, quietly");
      setAgreed(false);
      setPhotos([]);
      router.push(`/listing/${encodeURIComponent(destination)}`);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not publish your listing.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <form className="space-y-5" onSubmit={onSubmit}>
          <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
            <h2 className="font-display text-3xl text-ink">Show it in daylight</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Four clear photos are enough: the whole piece, a close-up, any marks, and what is included.
            </p>
            <SellPhotoPicker onChange={setPhotos} photos={photos} />
            <p className="mt-3 text-xs text-ink-soft/80">
              Add at least one clear photo — buyers see these on your listing.
            </p>
          </section>

          <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
            <h2 className="font-display text-3xl text-ink">Tell the truth, warmly</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="field-label">Listing title</span>
                <input
                  className="input-market"
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Hand-cut brass lantern"
                  required
                  value={title}
                />
              </label>
              <div className="block">
                <span className="field-label">Category</span>
                <MarketSelect
                  defaultValue={categorySlug}
                  name="category"
                  onValueChange={setCategorySlug}
                  options={categoryOptions}
                />
              </div>
              <div className="block">
                <span className="field-label">Condition</span>
                <MarketSelect
                  defaultValue={condition}
                  name="condition"
                  onValueChange={setCondition}
                  options={CONDITION_OPTIONS.map((c) => c.value)}
                />
              </div>
              <label className="block sm:col-span-2">
                <span className="field-label">Description</span>
                <textarea
                  className="input-market min-h-32 resize-y"
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is it, how does it feel, and what should a buyer know?"
                  value={description}
                />
              </label>
              <label className="block">
                <span className="field-label">Location</span>
                <input
                  className="input-market"
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Area, city"
                  value={location}
                />
              </label>
              <div className="block">
                <span className="field-label">Delivery</span>
                <MarketSelect
                  defaultValue={delivery}
                  name="delivery"
                  onValueChange={setDelivery}
                  options={DELIVERY_OPTIONS}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
            <h2 className="font-display text-3xl text-ink">Set a fair price</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr]">
              <label className="block">
                <span className="field-label">Price (EGP)</span>
                <input
                  className="input-market"
                  min="0"
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="240"
                  required
                  step="1"
                  type="number"
                  value={price}
                />
              </label>
              <div className="block">
                <span className="field-label">Open to offers?</span>
                <MarketSelect
                  defaultValue={offers}
                  name="offers"
                  onValueChange={setOffers}
                  options={OFFER_OPTIONS.map((o) => o.value)}
                />
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-gold/25 bg-gold/10 p-4 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">A small pricing note</p>
              <p className="mt-1">
                Look at three similar finds, then price for the story and condition — not just the category. Buyers trust a
                seller who explains the number.
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
            <h2 className="font-display text-3xl text-ink">Open the stall</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Your phone number must be verified before the listing goes live. You can pause the listing at any time.
            </p>
            <label className="mt-4 flex items-start gap-3 text-sm leading-6 text-ink-soft">
              <input
                checked={agreed}
                className="mt-1 accent-brand"
                onChange={(e) => setAgreed(e.target.checked)}
                type="checkbox"
              />
              <span>I have described the item honestly and agree to the seller standards.</span>
            </label>

            {error ? (
              <p className="mt-4 rounded-xl border border-ruby/20 bg-error/5 px-4 py-3 text-sm text-ruby">
                {error}
              </p>
            ) : null}

            {!ready ? null : !user ? (
              <p className="mt-4 text-sm text-ink-soft">
                <Link className="font-bold text-brand underline decoration-brand/30" href="/login?next=/sell">
                  Sign in
                </Link>{" "}
                to publish your listing.
              </p>
            ) : null}

            <button
              className="btn-primary mt-5 w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              disabled={submitting}
              type="submit"
            >
              {submitting ? "Publishing..." : "Publish my listing"}
            </button>
          </section>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-gold/35 bg-brand p-6 text-parchment shadow-card">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Why sell here</p>
            <h2 className="mt-2 font-display text-3xl leading-tight text-cream">A stall with a reputation.</h2>
            <p className="mt-3 text-sm leading-7 text-cream/75">
              Buyers come for the story. Phone verification, clear payment records, and saved conversations help your stall
              earn trust.
            </p>
            <div className="mt-5">
              <TrustStrip items={["Verified buyers", "Secure payouts", "Saved chats"]} tone="dark" />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-cream/80 p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">Photo checklist</p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-ink-soft">
              {["The whole item", "A close-up of texture", "Every mark or flaw", "What comes with it"].map((item) => (
                <li className="flex gap-2" key={item}>
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                  {item}
                </li>
              ))}
            </ul>
            <Link className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand" href="/help">
              Read the full guide <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
            <p className="font-bold text-ink">Need a hand?</p>
            <p className="mt-1">Message the community team from Help. We usually reply the same day.</p>
          </div>
        </aside>
      </div>
    </>
  );
}
