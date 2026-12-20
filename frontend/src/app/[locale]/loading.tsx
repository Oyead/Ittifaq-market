import { MarketShell } from "@/components/market-shell";
import { LoadingScreen } from "@/components/loading-screen";

export default function Loading() {
  return (
    <MarketShell>
      <LoadingScreen />
    </MarketShell>
  );
}
