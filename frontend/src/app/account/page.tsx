import type { Metadata } from "next";

import { AccountContent } from "@/components/account/account-content";
import { MarketShell } from "@/components/market-shell";
import { getListings } from "@/lib/marketplace";

export const metadata: Metadata = {
  title: "Your account",
  description: "Your stall, orders, saved finds, and reputation in one place.",
};

export default async function AccountPage() {
  const allListings = await getListings();

  return (
    <MarketShell>
      <AccountContent listings={allListings} />
    </MarketShell>
  );
}

export const instant = false;
