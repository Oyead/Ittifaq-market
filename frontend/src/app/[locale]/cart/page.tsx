import type { Metadata } from "next";
import {getLocale, getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { CartContent } from "@/components/cart-content";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Breadcrumbs } from "@/components/ui";
import {getListings} from "@/lib/marketplace";
import type { CartListing } from "@/lib/cart";
export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Cart.title"),
    description: t("Cart.description"),
  };
}

type CartPageProps = {
  searchParams: Promise<{ add?: string }>;
};

export default async function CartPage({ searchParams }: CartPageProps) {
  const locale = await getLocale();
  const t = await getTranslations("Ui.Cart");
  const params = await searchParams;
  const allListings = await getListings(locale);
  const listings: CartListing[] = allListings.map((listing) => ({
    id: listing.id,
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
          <Link className="btn-secondary" href="/browse">
            {t("keepBrowsing")}
          </Link>
        }
        description={t("description")}
        eyebrow={t("eyebrow")}
        title={t("title")}
      >
        <Breadcrumbs items={[{ label: t("home"), href: "/" }, { label: t("cart") }]} />
      </PageIntro>

      <div className="page-measure pb-16">
        <CartContent addId={params.add} listings={listings} />
      </div>
    </MarketShell>
  );
}

export const instant = false;
