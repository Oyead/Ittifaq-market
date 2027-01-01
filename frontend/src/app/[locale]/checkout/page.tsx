import type { Metadata } from "next";
import {getLocale, getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { CheckoutContent } from "@/components/checkout-content";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Breadcrumbs } from "@/components/ui";
import { getListings } from "@/lib/marketplace";
import type { CheckoutListing } from "@/lib/cart";
export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Checkout.title"),
    description: t("Checkout.description"),
  };
}

type CheckoutPageProps = {
  searchParams: Promise<{ listing?: string }>;
};

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const locale = await getLocale();
  const t = await getTranslations("Ui.Checkout");
  const params = await searchParams;
  const allListings = await getListings(locale);
  const listings: CheckoutListing[] = allListings.map((listing) => ({
    id: listing.id,
    listingId: listing.listingId,
    title: listing.title,
    category: listing.category,
    priceValue: listing.priceValue,
    location: listing.location,
    condition: listing.condition,
    glyph: listing.glyph,
    tone: listing.tone,
    sellerId: listing.sellerId,
  }));

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/cart">
            {t("backToCart")}
          </Link>
        }
        compact
        description={t("description")}
        eyebrow={t("eyebrow")}
        title={t("title")}
      >
        <Breadcrumbs
          items={[
            { label: t("home"), href: "/" },
            { label: t("cart"), href: "/cart" },
            { label: t("checkout") },
          ]}
        />
      </PageIntro>

      <div className="page-measure pb-16">
        <CheckoutContent directListing={params.listing} listings={listings} />
      </div>
    </MarketShell>
  );
}

export const instant = false;
