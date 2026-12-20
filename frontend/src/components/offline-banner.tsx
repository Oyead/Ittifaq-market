"use client";

import {Link} from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { WifiOff } from "@/components/icons";

export function OfflineBanner() {
  const t = useTranslations("Ui.Offline");
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      aria-live="polite"
      className="fixed inset-x-0 bottom-[4.75rem] z-50 px-4 md:bottom-4"
      role="status"
    >
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl border border-line bg-cream/95 px-4 py-3 text-sm text-charcoal shadow-card backdrop-blur">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mist text-teal-deep">
            <WifiOff className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{t("youreOffline")}</p>
            <p className="truncate text-xs text-ink-soft">{t("someThings")}</p>
          </div>
        </div>
        <Link
          className="shrink-0 rounded-xl bg-charcoal px-3 py-2 text-xs font-semibold text-white transition hover:bg-charcoal-deep"
          href="/offline"
        >
          {t("seeTips")}
        </Link>
      </div>
    </div>
  );
}
