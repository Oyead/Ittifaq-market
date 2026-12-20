import type { Metadata } from "next";
import {getTranslations} from "next-intl/server";

import {FavoritesContent} from "@/components/favorites/favorites-content";
export async function generateMetadata({params}: {params: Promise<{locale: string}>}): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale, namespace: "MetadataPages"});
  return {
    title: t("Favorites.title"),
    description: t("Favorites.description"),
  };
}

export default function FavoritesPage() {
  return <FavoritesContent />;
}

export const instant = false;
