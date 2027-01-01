import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";
import { notFound } from "next/navigation";

import { MockCheckoutScreen } from "@/components/mock-checkout-screen";
import {MarketShell, PageIntro} from "@/components/market-shell";
import { Breadcrumbs } from "@/components/ui";
export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Orderid.title"),
    description: t("Orderid.description"),
  };
}

type MockCheckoutPageProps = {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ payment?: string; listing?: string; orders?: string }>;
};

type OrderPaymentPair = { orderId: number; paymentId: number };

function parsePairs(raw: string | undefined, fallback: OrderPaymentPair): OrderPaymentPair[] {
  if (!raw) return [fallback];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [fallback];
    const pairs = parsed
      .filter((item): item is OrderPaymentPair =>
        typeof item === "object" &&
        item !== null &&
        Number.isFinite(Number((item as OrderPaymentPair).orderId)) &&
        Number.isFinite(Number((item as OrderPaymentPair).paymentId)),
      )
      .map((item) => ({
        orderId: Number(item.orderId),
        paymentId: Number(item.paymentId),
      }));
    return pairs.length > 0 ? pairs : [fallback];
  } catch {
    return [fallback];
  }
}

export default async function MockCheckoutPage({
  params,
  searchParams,
}: MockCheckoutPageProps) {
  const t = await getTranslations("Ui.MockCheckout");
  const { orderId } = await params;
  const query = await searchParams;
  const order = Number(orderId);
  const payment = Number(query.payment);

  if (!Number.isFinite(order) || !Number.isFinite(payment)) notFound();
  const pairs = parsePairs(query.orders, { orderId: order, paymentId: payment });

  return (
    <MarketShell>
      <PageIntro
        compact
        description={t("description")}
        eyebrow={t("eyebrow")}
        title={t("title")}
      >
        <Breadcrumbs
          items={[
            { label: t("home"), href: "/" },
            { label: t("checkout"), href: "/checkout" },
            { label: t("mockPayment") },
          ]}
        />
      </PageIntro>
      <div className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 lg:px-10">
        <MockCheckoutScreen
          listingId={query.listing}
          pairs={pairs}
        />
      </div>
    </MarketShell>
  );
}

export const instant = false;
