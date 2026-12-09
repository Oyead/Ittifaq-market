import type { ReactNode } from "react";

import { Check } from "./icons";

export function FilterCheckbox({
  children,
  defaultChecked = false,
  interactive = true,
  name,
  value,
}: {
  children: ReactNode;
  defaultChecked?: boolean;
  interactive?: boolean;
  name?: string;
  value?: string;
}) {
  return (
    <label
      className={`mt-2 flex items-center gap-4 text-sm text-ink-soft ${
        interactive ? "cursor-pointer" : "cursor-default"
      }`}
    >
      <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
        <input
          className="peer m-0 box-border h-7 w-7 shrink-0 appearance-none rounded-[4px] border border-brand/40 bg-cream p-0 transition checked:border-brand checked:bg-brand"
          defaultChecked={defaultChecked}
          name={name}
          type="checkbox"
          value={value}
        />
        <Check className="pointer-events-none absolute h-4 w-4 text-cream opacity-0 transition peer-checked:opacity-100" />
      </span>
      <span className="m-0 flex min-h-7 items-center p-0 leading-7">{children}</span>
    </label>
  );
}
