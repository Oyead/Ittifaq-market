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

type SellPageProps = {
  searchParams: Promise<{
    title?: string | string[];
    category?: string | string[];
    price?: string | string[];
  }>;
};

function first(value?: string | string[]) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function SellPage({ searchParams }: SellPageProps) {
  const [categories, params] = await Promise.all([getCategories(), searchParams]);
  const defaultTitle = first(params.title).slice(0, 140);
  const defaultCategory = first(params.category);
  const defaultPrice = first(params.price).replace(/[^\d.]/g, "").slice(0, 12);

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
        <SellForm
          categories={categories}
          defaultCategory={defaultCategory}
          defaultPrice={defaultPrice}
          defaultTitle={defaultTitle}
        />
      </div>
    </MarketShell>
  );
}

