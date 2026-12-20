"use client";

import { useTranslations } from "next-intl";

type LoadingScreenProps = {
  message?: string;
  compact?: boolean;
};

export function LoadingScreen({
  message,
  compact = false,
}: LoadingScreenProps) {
  const t = useTranslations("Ui.Loading");
  const resolvedMessage = message ?? t("settingStall");
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={`market-loading flex w-full items-center justify-center px-6 ${
        compact ? "py-16" : "min-h-[68vh] py-20"
      }`}
      role="status"
    >
      <div className="relative w-full max-w-md text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center">
          <div className="relative grid h-20 w-20 place-items-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-[1.6rem] border border-line bg-cream shadow-soft"
            />
            <span
              aria-hidden="true"
              className="absolute -inset-2 rounded-[2rem] border border-teal/20"
            />
            <span
              aria-hidden="true"
              className="market-loading-ring absolute -inset-2 rounded-[2rem]"
              style={{
                background:
                  "conic-gradient(from 180deg, transparent 0%, transparent 55%, var(--color-teal) 78%, var(--color-copper) 100%)",
                mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
                WebkitMask:
                  "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
                padding: "1px",
                WebkitMaskComposite: "xor",
                maskComposite: "exclude",
              }}
            />
            <span className="relative grid h-12 w-12 place-items-center overflow-hidden rounded-2xl bg-cream shadow-sm">
              <img
                alt=""
                aria-hidden="true"
                className="h-9 w-9 object-contain"
                height={36}
                src="/favicon-96x96.png"
                width={36}
              />
            </span>
          </div>
        </div>

        <p className="mt-8 text-[0.68rem] font-bold uppercase tracking-[0.22em] text-copper-deep">
          Ittifaq
        </p>
        <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-charcoal sm:text-4xl">
          {resolvedMessage}
        </h2>
        <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-ink-soft">
          {t("goodThings")}
        </p>

        <div aria-hidden="true" className="mx-auto mt-7 flex w-28 items-center justify-center gap-2">
          <span className="market-loading-dot h-1.5 w-1.5 rounded-sm bg-teal" />
          <span className="market-loading-dot market-loading-dot-delay-1 h-1.5 w-1.5 rounded-sm bg-copper" />
          <span className="market-loading-dot market-loading-dot-delay-2 h-1.5 w-1.5 rounded-sm bg-teal" />
        </div>
      </div>
    </div>
  );
}
