import type { Metadata } from "next";
import {getLocale, getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";
import {notFound} from "next/navigation";
import { MarketShell, PageIntro } from "@/components/market-shell";
import { ArrowRight } from "@/components/icons";
import {
  Badge,
  Breadcrumbs,
  Medallion,
  PriceTag,
  ProgressSteps,
  StarRating,
  TrustStrip,
} from "@/components/ui";
import { getListings, getSeller, orders } from "@/lib/marketplace";

type OrderDetailProps = {
  params: Promise<{ id: string }>;
};

const toneMap = {
  teal: "teal",
  gold: "gold",
  clay: "clay",
} as const;

export async function generateMetadata({ params }: OrderDetailProps): Promise<Metadata> {
  const { id } = await params;
  const t = await getTranslations("Ui.OrderDetail");
  return { title: t("metaTitle", { id }) };
}

export default async function OrderDetailPage({ params }: OrderDetailProps) {
  const locale = await getLocale();
  const t = await getTranslations("Ui.OrderDetail");
  const tCommon = await getTranslations("Common");
  const tListing = await getTranslations("Ui.Listing");
  const tCart = await getTranslations("Ui.Cart");
  const tConfirmTrust = await getTranslations("Ui.Confirmation.trust");
  const tUiCommon = await getTranslations("Ui.Common");
  const statusLabel = (status: string) => {
    if (status === "In transit") return tUiCommon("statusInTransit");
    if (status === "Delivered") return tUiCommon("statusDelivered");
    if (status === "Processing") return tUiCommon("statusProcessing");
    if (status === "Cancelled") return tUiCommon("statusCancelled");
    return status;
  };
  const stepLabel = (step: string) => {
    if (step === "Order placed") return tUiCommon("stepOrderPlaced");
    if (step === "Payment confirmed") return tUiCommon("stepPaymentConfirmed");
    if (step === "Packed") return tUiCommon("stepPacked");
    if (step === "In transit") return tUiCommon("stepInTransit");
    if (step === "Delivered") return tUiCommon("stepDelivered");
    return step;
  };
  const { id } = await params;
  const order = orders.find((item) => item.id === id);

  if (!order) notFound();

  const allListings = await getListings(locale);
  const listing = allListings.find((item) => item.id === order.listingId);
  const seller = getSeller(order.sellerId, locale);
  if (!listing || !seller) notFound();

  return (
    <MarketShell>
      <PageIntro
        actions={
          <>
            <Link className="btn-secondary" href="/orders">
              {t("allOrders")}
            </Link>
            <Link className="btn-primary" href={`/messages?order=${order.id}`}>
              {t("messageSeller")}
            </Link>
          </>
        }
        compact
        description={t("description", { tracking: order.tracking, date: order.date })}
        eyebrow={t("eyebrow", { id: order.id })}
        title={statusLabel(order.status)}
      >
        <Breadcrumbs
          items={[
            { label: tCommon("home"), href: "/" },
            { label: tCommon("orders"), href: "/orders" },
            { label: order.id },
          ]}
        />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="space-y-5">
            <div className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Badge tone={toneMap[order.statusTone as keyof typeof toneMap]}>{statusLabel(order.status)}</Badge>
                <span className="text-xs text-ink-soft">{t("paidWithMada")}</span>
              </div>
              <div className="mt-5">
                <ProgressSteps active={order.activeStep} steps={order.steps.map(stepLabel)} />
              </div>
              <p className="mt-5 rounded-2xl border border-gold/20 bg-gold/10 p-4 text-sm leading-6 text-ink-soft">
                {t("statusNote", { tracking: order.tracking })}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{t("theFind")}</p>
              <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
                <Medallion className="h-28 w-24" glyph={listing.glyph} patternId={`order-detail-${order.id}`} tone={listing.tone} />
                <div className="min-w-0 flex-1">
                  <Link className="font-display text-3xl leading-tight text-ink transition hover:text-brand" href={`/listing/${listing.id}`}>
                    {listing.title}
                  </Link>
                  <p className="mt-1 text-sm text-ink-soft">{listing.category} · {listing.condition}</p>
                  <p className="mt-2 text-xs text-ink-soft">{listing.location}</p>
                </div>
                <PriceTag>{order.total}</PriceTag>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-cream/75 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{t("delivery")}</p>
                <p className="mt-3 text-sm leading-7 text-ink-soft">
                  {t("address1")}<br />
                  {t("address2")}<br />
                  {t("address3")}
                </p>
                <p className="mt-3 text-xs text-ink-soft">{t("courier")}</p>
              </div>
              <div className="rounded-2xl border border-border bg-cream/75 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{t("payment")}</p>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">{t("item")}</dt>
                    <dd className="font-semibold text-ink">{listing.price}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">{t("delivery")}</dt>
                    <dd className="font-semibold text-ink">{t("deliveryFee")}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-border pt-2">
                    <dt className="font-bold text-ink">{t("total")}</dt>
                    <dd className="font-bold text-brand">{order.total}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-border bg-cream/85 p-6 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">{t("soldBy")}</p>
              <div className="mt-3 flex items-center gap-3">
                <Medallion className="h-14 w-12" glyph={seller.glyph} patternId={`order-seller-${order.id}`} tone={seller.tone} />
                <div>
                  <h2 className="font-display text-2xl leading-tight text-ink">{seller.shop}</h2>
                  <StarRating rating={seller.rating} />
                </div>
              </div>
              <Link className="btn-secondary mt-4 w-full" href={`/seller/${seller.id}`}>
                {tListing("visitTheStall")}
              </Link>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">{t("issueTitle")}</p>
              <p className="mt-1">{t("issueBody")}</p>
              <Link className="mt-3 inline-flex items-center gap-1.5 font-bold text-brand" href="/help">
                {t("getHelp")} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="rounded-2xl border border-border bg-cream/70 p-5">
              <TrustStrip items={[tCart("buyerProtection"), t("savedReceipt"), tConfirmTrust("support")]} />
            </div>
          </aside>
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
