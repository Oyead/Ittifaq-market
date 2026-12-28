"use client";

import {Link, useRouter} from "@/i18n/navigation";
import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";

import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import { MarketSelect } from "@/components/market-select";
import { SellPhotoPicker } from "@/components/sell-photo-picker";
import { TrustStrip } from "@/components/ui";
import { createListing } from "@/lib/listings";
import {
  clearQuickSellDraft,
  readQuickSellDraft,
  saveQuickSellDraft,
} from "@/lib/quick-sell-draft";
import type { Category } from "@/lib/marketplace";

const CONDITION_OPTIONS = [
  { label: "Like new", value: "Like new", api: "used" as const },
  { label: "Excellent", value: "Excellent", api: "used" as const },
  { label: "Good", value: "Good", api: "used" as const },
  { label: "For parts", value: "For parts", api: "used" as const },
  { label: "Brand new", value: "Brand new", api: "new" as const },
] as const;

const DELIVERY_OPTIONS = [
  "Pickup only",
  "Pickup or local delivery",
  "Courier across Egypt",
] as const;

const OFFER_OPTIONS = [
  { label: "No, fixed price", value: "No, fixed price", negotiable: false },
  { label: "Yes, quietly", value: "Yes, quietly", negotiable: true },
  { label: "Yes, actively", value: "Yes, actively", negotiable: true },
] as const;

const conditionKeys: Record<string, string> = {
  "Like new": "likeNew",
  Excellent: "excellent",
  Good: "good",
  "For parts": "forParts",
  "Brand new": "brandNew",
};

const deliveryKeys: Record<string, string> = {
  "Pickup only": "pickupOnly",
  "Pickup or local delivery": "pickupOrLocal",
  "Courier across Egypt": "courier",
};

const offerKeys: Record<string, string> = {
  "No, fixed price": "fixed",
  "Yes, quietly": "quietly",
  "Yes, actively": "actively",
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

type SellFormProps = {
  categories: Category[];
  defaultTitle?: string;
  defaultPrice?: string;
  defaultCategory?: string;
};

function resolveInitialCategory(categories: Category[], slug: string): string {
  return categories.some((category) => category.slug === slug)
    ? slug
    : (categories[0]?.slug ?? "");
}

export function SellForm({
  categories,
  defaultTitle = "",
  defaultPrice = "",
  defaultCategory,
}: SellFormProps) {
  const router = useRouter();
  const t = useTranslations("Ui.SellForm");
  const tHeader = useTranslations("Ui.Header");
  const tSeller = useTranslations("Ui.Seller");
  const { user, ready } = useAuth();
  const [draft] = useState(readQuickSellDraft);

  const [title, setTitle] = useState(() =>
    defaultTitle || (draft?.title ? draft.title.slice(0, 140) : ""),
  );
  const [categorySlug, setCategorySlug] = useState(() => {
    if (defaultCategory) return resolveInitialCategory(categories, defaultCategory);
    if (draft?.category) return resolveInitialCategory(categories, draft.category);
    return categories[0]?.slug ?? "";
  });
  const [condition, setCondition] = useState("Excellent");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [delivery, setDelivery] = useState("Pickup or local delivery");
  const [price, setPrice] = useState(() =>
    defaultPrice || (draft?.price ? draft.price.replace(/[^\d.]/g, "").slice(0, 12) : ""),
  );
  const [offers, setOffers] = useState("Yes, quietly");
  const [agreed, setAgreed] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!title && !price) {
      clearQuickSellDraft();
      return;
    }
    saveQuickSellDraft({ title, category: categorySlug, price });
  }, [title, categorySlug, price]);

  const categoryOptions = useMemo(
    () => categories.map((c) => ({ label: c.name, value: c.slug })),
    [categories],
  );
  const conditionOptions = CONDITION_OPTIONS.map((option) => ({
    label: t(conditionKeys[option.value]),
    value: option.value,
  }));
  const deliveryOptions = DELIVERY_OPTIONS.map((value) => ({
    label: t(deliveryKeys[value]),
    value,
  }));
  const offerOptions = OFFER_OPTIONS.map((option) => ({
    label: t(offerKeys[option.value]),
    value: option.value,
  }));

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!ready) return;
    if (!user) {
      router.push("/login?next=%2Fsell");
      return;
    }
    if (!title.trim()) {
      setError(t("titleRequired"));
      return;
    }
    const priceValue = Number(price);
    if (!Number.isFinite(priceValue) || priceValue < 0 || price === "") {
      setError(t("priceInvalid"));
      return;
    }
    if (photos.length === 0) {
      setError(t("photoRequired"));
      return;
    }
    if (!agreed) {
      setError(t("standardsRequired"));
      return;
    }

    const selectedCategory = categories.find((c) => c.slug === categorySlug) ?? categories[0];
    if (!selectedCategory?.id) {
      setError(t("categoriesUnavailable"));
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
      clearQuickSellDraft();
      const destination = created.slug || slug;
      if (created.status && created.status !== "active") {
        setError(t("needsReview"));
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
      const message = err instanceof Error ? err.message : t("publishError");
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
            <h2 className="font-display text-3xl text-ink">{t("photoHeading")}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              {t("photoBody")}
            </p>
            <SellPhotoPicker onChange={setPhotos} photos={photos} />
            <p className="mt-3 text-xs text-ink-soft/80">
              {t("photoHint")}
            </p>
          </section>

          <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
            <h2 className="font-display text-3xl text-ink">{t("listingBasics")}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{t("listingBasicsBody")}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="field-label">{t("titleLabel")}</span>
                <input
                  className="input-market"
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("titlePlaceholder")}
                  required
                  value={title}
                />
              </label>
              <div className="block">
                <span className="field-label">{t("category")}</span>
                <MarketSelect
                  name="category"
                  onValueChange={setCategorySlug}
                  options={categoryOptions}
                  value={categorySlug}
                />
              </div>
              <div className="block">
                <span className="field-label">{t("condition")}</span>
                <MarketSelect
                  defaultValue={condition}
                  name="condition"
                  onValueChange={setCondition}
                  options={conditionOptions}
                />
              </div>
              <label className="block sm:col-span-2">
                <span className="field-label">{t("descriptionLabel")}</span>
                <textarea
                  className="input-market min-h-32 resize-y"
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t("descriptionPlaceholderDetailed")}
                  value={description}
                />
              </label>
              <label className="block">
                <span className="field-label">{t("location")}</span>
                <input
                  className="input-market"
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={t("locationPlaceholder")}
                  value={location}
                />
              </label>
              <div className="block">
                <span className="field-label">{t("delivery")}</span>
                <MarketSelect
                  defaultValue={delivery}
                  name="delivery"
                  onValueChange={setDelivery}
                  options={deliveryOptions}
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
            <h2 className="font-display text-3xl text-ink">{t("priceHeading")}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_1fr]">
              <label className="block">
                <span className="field-label">{t("priceLabel")}</span>
                <input
                  className="input-market"
                  min="0"
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={t("pricePlaceholder")}
                  required
                  step="1"
                  type="number"
                  value={price}
                />
              </label>
              <div className="block">
                <span className="field-label">{t("offersLabel")}</span>
                <MarketSelect
                  defaultValue={offers}
                  name="offers"
                  onValueChange={setOffers}
                  options={offerOptions}
                />
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-gold/25 bg-gold/10 p-4 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">{t("pricingNoteTitle")}</p>
              <p className="mt-1">{t("pricingNoteBody")}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
            <h2 className="font-display text-3xl text-ink">{t("publishHeading")}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">{t("publishBody")}</p>
            <label className="mt-4 flex items-start gap-3 text-sm leading-6 text-ink-soft">
              <input
                checked={agreed}
                className="mt-1 accent-brand"
                onChange={(e) => setAgreed(e.target.checked)}
                type="checkbox"
              />
              <span>{t("standardsText")}</span>
            </label>

            {error ? (
              <p className="mt-4 rounded-xl border border-ruby/20 bg-error/5 px-4 py-3 text-sm text-ruby">
                {error}
              </p>
            ) : null}

            {!ready ? null : !user ? (
              <p className="mt-4 text-sm text-ink-soft">
                <Link className="font-bold text-brand underline decoration-brand/30" href="/login?next=%2Fsell">
                  {t("signIn")}
                </Link>{" "}
                {t("signInSuffix")}
              </p>
            ) : null}

            <button
              className="btn-primary mt-5 w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              disabled={submitting}
              type="submit"
            >
              {submitting ? t("publishing") : t("publishMine")}
            </button>
          </section>
        </form>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-gold/35 bg-brand p-6 text-parchment shadow-card">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{t("whySellHere")}</p>
            <h2 className="mt-2 font-display text-3xl leading-tight text-cream">{t("whySellBody")}</h2>
            <p className="mt-3 text-sm leading-7 text-cream/75">{t("sellGuide")}</p>
            <div className="mt-5">
              <TrustStrip items={[t("trustVerifiedBuyers"), t("trustPayouts"), t("trustChats")]} tone="dark" />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-cream/80 p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{t("photoChecklist")}</p>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-ink-soft">
              {[
                t("checklistWhole"),
                t("checklistTexture"),
                t("checklistFlaws"),
                t("checklistIncluded"),
              ].map((item) => (
                <li className="flex gap-2" key={item}>
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-xl bg-gold" />
                  {item}
                </li>
              ))}
            </ul>
            <Link className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand" href="/help">
              {t("readFullGuide")} <ArrowRight />
            </Link>
          </div>

          <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
            <p className="font-bold text-ink">{t("needHand")}</p>
            <p className="mt-1">{t("needHandBody")}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
