import type { Metadata } from "next";

import { FavoritesContent } from "@/components/favorites/favorites-content";

export const metadata: Metadata = {
  title: "Saved finds",
  description: "The pieces you have tucked away for another look.",
};

export default function FavoritesPage() {
  return <FavoritesContent />;
}

export const instant = false;
