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
      className="grid h-10 min-w-10 shrink-0 place-items-center rounded-full border border-gold/30 px-2 text-xs font-bold text-sandstone transition hover:border-gold/70 hover:bg-white/5 hover:text-gold cursor-pointer"
      onClick={toggleLanguage}
      title={language === "en" ? "العربية" : "English"}
      type="button"
    >
      {language === "en" ? "ع" : "EN"}
    </button>
  );
}
