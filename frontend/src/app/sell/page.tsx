import type { Metadata } from "next";
import Link from "next/link";

import { PageIntro, MarketShell } from "@/components/market-shell";
import { SellForm } from "@/components/sell-form";
import { Breadcrumbs } from "@/components/ui";
import { getCategories } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Sell a find",
  description: "Open a stall and list something worth passing on.",
};

export const instant = false;

export default async function SellPage() {
  const categories = await getCategories();

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/help">
            Seller guide
          </Link>
        }
        compact
        description="A clear listing is a kind listing. Add honest photos, describe the little marks, and set a price you can stand behind."
        eyebrow="Open a stall"
        title="List a find."
      >
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Sell" }]} />
      </PageIntro>

      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10">
        <SellForm categories={categories} />
      </div>
    </MarketShell>
  );
}

