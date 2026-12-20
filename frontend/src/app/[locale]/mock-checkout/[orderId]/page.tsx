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
  searchParams: Promise<{ payment?: string; listing?: string }>;
};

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
          orderId={order}
          paymentId={payment}
        />
      </div>
    </MarketShell>
  );
}

export const instant = false;
