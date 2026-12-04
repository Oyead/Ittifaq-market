import type { ReactNode } from "react";

export function FilterCheckbox({
  children,
  defaultChecked = false,
  interactive = true,
}: {
  children: ReactNode;
  defaultChecked?: boolean;
  interactive?: boolean;
}) {
  return (
    <label
      className={`mt-2 flex items-center gap-4 text-sm text-ink-soft ${
        interactive ? "cursor-pointer" : "cursor-default"
      }`}
    >
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
        <input
          className="peer m-0 box-border h-7 w-7 shrink-0 appearance-none rounded-[4px] border border-terracotta/45 bg-cream p-0 transition checked:border-terracotta checked:bg-terracotta"
          defaultChecked={defaultChecked}
          type="checkbox"
        />
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute h-4 w-4 text-cream opacity-0 transition peer-checked:opacity-100"
          fill="none"
          viewBox="0 0 12 12"
        >
          <path d="m2.5 6.2 2.2 2.2 4.8-4.8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      </span>
      <span className="m-0 flex min-h-7 items-center p-0 leading-7">{children}</span>
    </label>
  );
}
