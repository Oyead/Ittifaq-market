"use client";

import { useState } from "react";

export function LanguageToggle() {
  const [language, setLanguage] = useState<"en" | "ar">("en");

  function toggleLanguage() {
    const next = language === "en" ? "ar" : "en";
    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    setLanguage(next);
  }

  return (
    <button
      aria-label={`Switch to ${language === "en" ? "Arabic" : "English"}`}
      className="grid h-10 min-w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-line px-2 text-xs font-bold text-ink-soft transition hover:border-charcoal/30 hover:bg-mist hover:text-charcoal"
      onClick={toggleLanguage}
      title={language === "en" ? "العربية" : "English"}
      type="button"
    >
      {language === "en" ? "ع" : "EN"}
    </button>
  );
}
