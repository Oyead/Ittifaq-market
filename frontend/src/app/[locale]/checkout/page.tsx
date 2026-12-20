import type { Metadata } from "next";
import {getLocale, getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";
import {notFound} from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { formatPrice } from "@/lib/format";
import { getListings } from "@/lib/marketplace";
import { PageIntro, MarketShell } from "@/components/market-shell";
import { Breadcrumbs, Medallion, PriceTag } from "@/components/ui";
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
  const item =
    (params.listing ? allListings.find((listing) => listing.id === params.listing) : undefined) ??
    allListings[0];
  if (!item) notFound();
  const delivery = 35;
  const total = item.priceValue + delivery;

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
        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <CheckoutForm listingId={item.listingId} total={total} />

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-border bg-cream/85 p-6 shadow-soft">
              <h2 className="font-display text-3xl text-ink">{t("inThisOrder")}</h2>
              <div className="mt-5 flex gap-4">
                <Medallion className="h-24 w-20" glyph={item.glyph} patternId="checkout-item" tone={item.tone} />
                <div className="min-w-0">
                  <Link className="font-display text-2xl leading-tight text-ink transition hover:text-brand" href={`/listing/${item.id}`}>
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-ink-soft">{item.category} · {item.condition}</p>
                  <PriceTag className="mt-2">{item.price}</PriceTag>
                </div>
              </div>
              <dl className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">{t("item")}</dt>
                  <dd className="font-semibold text-ink">{item.price}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">{t("delivery")}</dt>
                  <dd className="font-semibold text-ink">{formatPrice(delivery, locale)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-soft">{t("buyerProtection")}</dt>
                  <dd className="font-semibold text-success">{t("included")}</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-border pt-3 text-base">
                  <dt className="font-bold text-ink">{t("total")}</dt>
                  <dd className="font-display text-2xl text-brand">{formatPrice(total, locale)}</dd>
                </div>
              </dl>
            </div>
            <p className="mt-4 px-2 text-xs leading-6 text-ink-soft">
              {t("needHelpBefore")} <Link className="font-bold text-brand" href="/messages">{t("messageSeller")}</Link> {t("orVisit")}
              <Link className="font-bold text-brand" href="/help">{t("help")}</Link>.
            </p>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
