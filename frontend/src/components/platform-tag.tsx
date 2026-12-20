"use client";

import { useTranslations } from "next-intl";

type PlatformTagProps = {
  source: "Vinted" | "Mercari" | "Etsy";
  className?: string;
};

const sourceClass: Record<PlatformTagProps["source"], string> = {
  Vinted: "before:bg-[#09B1BA]",
  Mercari: "before:bg-[#E5484D]",
  Etsy: "before:bg-[#F1641E]",
};

export function PlatformTag({ source, className = "" }: PlatformTagProps) {
  const t = useTranslations("Ui.PlatformTag");
  return (
    <span
      className={`platform-tag inline-flex items-center gap-1.5 rounded-xl border border-[#E3C24D] bg-[#F8DE7E] px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.12em] text-charcoal shadow-sm before:h-1.5 before:w-1.5 before:rounded-sm before:content-[''] ${sourceClass[source]} ${className}`}
      title={t("borrowedFrom", { source })}
    >
      {source}
    </span>
  );
}
