import { redirect } from "next/navigation";

type SearchPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const query = params.q?.trim();
  redirect(query ? `/browse?q=${encodeURIComponent(query)}` : "/browse");
}

export const instant = false;
