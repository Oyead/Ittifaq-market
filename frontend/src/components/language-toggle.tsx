"use client";

import {useLocale, useTranslations} from "next-intl";
import {usePathname, useRouter} from "@/i18n/navigation";

export function LanguageToggle() {
  const locale = useLocale();
  const t = useTranslations("Common");
  const router = useRouter();
  const pathname = usePathname();

  function toggleLanguage() {
    const next = locale === "en" ? "ar" : "en";
    router.replace(pathname, {locale: next});
  }

  return (
    <button
      aria-label={locale === "en" ? t("switchToArabic") : t("switchToEnglish")}
      className="grid h-10 min-w-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-line px-2 text-xs font-bold text-ink-soft transition hover:border-charcoal/30 hover:bg-mist hover:text-charcoal"
      onClick={toggleLanguage}
      title={locale === "en" ? "العربية" : "English"}
      type="button"
    >
      {locale === "en" ? "ع" : "EN"}
    </button>
  );
}
