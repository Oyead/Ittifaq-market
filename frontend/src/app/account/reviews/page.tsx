import type { Metadata } from "next";
import Link from "next/link";

import { AccountReviewsContent } from "@/components/account/account-reviews-content";
import { MarketShell, PageIntro } from "@/components/market-shell";
import { Breadcrumbs } from "@/components/ui";

export const metadata: Metadata = {
  title: "Your reviews",
  description: "The reputation of your stall, written by real buyers.",
};

export default function AccountReviewsPage() {
  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/account">
            Back to account
          </Link>
        }
        description="Reviews can only be left after a completed order. Reply to buyers, celebrate the good finds, and keep your stall's reputation honest."
        eyebrow="Reputation"
        title="Your reviews."
      >
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Account", href: "/account" },
            { label: "Reviews" },
          ]}
        />
      </PageIntro>
      <AccountReviewsContent />
    </MarketShell>
  );
}

export const instant = false;
