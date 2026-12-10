import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MockCheckoutScreen } from "@/components/mock-checkout-screen";
import { MarketShell, PageIntro } from "@/components/market-shell";
import { Breadcrumbs } from "@/components/ui";

export const metadata: Metadata = {
  title: "Mock checkout",
  description: "Simulate a local payment result for testing.",
};

type MockCheckoutPageProps = {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ payment?: string; listing?: string }>;
};

export default async function MockCheckoutPage({
  params,
  searchParams,
}: MockCheckoutPageProps) {
  const { orderId } = await params;
  const query = await searchParams;
  const order = Number(orderId);
  const payment = Number(query.payment);

  if (!Number.isFinite(order) || !Number.isFinite(payment)) notFound();

  return (
    <MarketShell>
      <PageIntro
        compact
        description="This is a local mock payment screen. No real provider is called. Use it to test order, payment, and webhook state transitions end to end."
        eyebrow="Mock payment"
        title="Simulate the payment."
      >
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Checkout", href: "/checkout" },
            { label: "Mock payment" },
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
