import type { Metadata } from "next";
import {getLocale, getTranslations} from "next-intl/server";
import {Link} from "@/i18n/navigation";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { Badge, Breadcrumbs, EmptyState, Medallion, PriceTag, ProgressSteps } from "@/components/ui";
import { getListings, getSeller, orders } from "@/lib/marketplace";
export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Orders.title"),
    description: t("Orders.description"),
  };
}

const statusTone = {
  teal: "teal",
  gold: "gold",
  clay: "clay",
} as const;

type OrdersPageProps = {
  searchParams: Promise<{ status?: string }>;
};

function matchesStatus(status: string, filter: string) {
  if (filter === "active") return status !== "Delivered" && status !== "Cancelled";
  if (filter === "completed") return status === "Delivered";
  if (filter === "cancelled") return status === "Cancelled";
  return true;
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const locale = await getLocale();
  const t = await getTranslations("Ui.Orders");
  const tCommon = await getTranslations("Common");
  const tUiCommon = await getTranslations("Ui.Common");
  const statusLabel = (status: string) => {
    if (status === "In transit") return tUiCommon("statusInTransit");
    if (status === "Delivered") return tUiCommon("statusDelivered");
    if (status === "Processing") return tUiCommon("statusProcessing");
    if (status === "Cancelled") return tUiCommon("statusCancelled");
    return status;
  };
  const tabs = [
    { label: t("tabsAll"), value: "all" },
    { label: t("tabsActive"), value: "active" },
    { label: t("tabsCompleted"), value: "completed" },
    { label: t("tabsCancelled"), value: "cancelled" },
  ] as const;
  const params = await searchParams;
  const activeFilter = tabs.some((tab) => tab.value === params.status) ? (params.status as string) : "all";
  const activeLabel = tabs.find((tab) => tab.value === activeFilter)?.label ?? "";
  const allListings = await getListings(locale);
  const listingById = new Map(allListings.map((listing) => [listing.id, listing]));
  const visibleOrders = orders
    .filter((order) => matchesStatus(order.status, activeFilter))
    .map((order) => {
      const listing = listingById.get(order.listingId);
      return listing ? { order, listing, seller: getSeller(order.sellerId, locale) } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/help">
            {t("helpAction")}
          </Link>
        }
        description={t("pageDescription")}
        eyebrow={t("pageEyebrow")}
        title={t("pageTitle")}
      >
        <Breadcrumbs items={[{ label: tCommon("home"), href: "/" }, { label: tCommon("orders") }]} />
      </PageIntro>

      <div className="page-measure pb-16 pt-6">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = activeFilter === tab.value;
            return (
              <Link
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "border-gold/70 bg-gold/20 text-ink"
                    : "border-border bg-cream/60 text-ink-soft hover:border-gold/50 hover:text-ink"
                }`}
                href={tab.value === "all" ? "/orders" : `/orders?status=${tab.value}`}
                key={tab.value}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>

        <div className="mt-8 space-y-5">
          {visibleOrders.length === 0 ? (
            <EmptyState
              action={
                <Link className="btn-primary" href="/browse">
                  {tCommon("browseMarket")}
                </Link>
              }
              body={t("emptyPurchaseBody")}
              title={activeFilter === "all" ? t("emptyTitleAll") : t("emptyTitleStatus", { status: activeLabel.toLowerCase() })}
            />
          ) : null}
          {visibleOrders.map(({ order, listing, seller }) => {

            return (
              <article className="rounded-2xl border border-border bg-cream/85 p-5 shadow-soft sm:p-6" key={order.id}>
                <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-ink-soft">{t("order", { id: order.id })}</p>
                    <span className="text-xs text-ink-soft/50">·</span>
                    <p className="text-xs text-ink-soft">{order.date}</p>
                    <Badge tone={statusTone[order.statusTone as keyof typeof statusTone]}>{statusLabel(order.status)}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-ghost border border-border !px-4 !py-2 text-sm" type="button">
                      {t("viewReceipt")}
                    </button>
                    <Link className="btn-secondary !px-4 !py-2 text-sm" href={`/messages?order=${order.id}`}>
                      {t("messageSeller")}
                    </Link>
                  </div>
                </div>

                <div className="mt-5 grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
                  <div className="flex gap-4">
                    <Medallion className="h-24 w-20" glyph={listing.glyph} patternId={`order-${order.id}`} tone={listing.tone} />
                    <div className="min-w-0">
                      <Link className="font-display text-2xl leading-tight text-ink transition hover:text-brand" href={`/listing/${listing.id}`}>
                        {listing.title}
                      </Link>
                      <p className="mt-1 text-sm text-ink-soft">
                        {seller?.shop ?? tUiCommon("verifiedSeller")} · {listing.condition}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-success">{order.tracking}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 md:flex-col md:items-end">
                    <PriceTag>{order.total}</PriceTag>
                    <span className="text-xs text-ink-soft">{t("paidWithMada")}</span>
                  </div>
                </div>

                <div className="mt-6">
                  <ProgressSteps active={order.activeStep} steps={order.steps} />
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div className="flex gap-2">
                    <Link className="text-sm font-bold text-brand rounded-xl border px-4 py-2" href={`/listing/${listing.id}`}>
                      {t("buyAgain")}
                    </Link>
                    <Link className="text-sm font-bold text-brand rounded-xl border px-4 py-2" href="/account/reviews">
                      {t("leaveReview")}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </MarketShell>
  );
}

export const instant = false;
