"use client";

import type { InputHTMLAttributes } from "react";

type IntegerInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "inputMode" | "pattern" | "type"
>;

export function IntegerInput({ className, ...props }: IntegerInputProps) {
  return (
    <input
      {...props}
      className={className}
      inputMode="numeric"
      pattern="[0-9]*"
      type="text"
      onInput={(event) => {
        const input = event.currentTarget;
        const wholeNumber = input.value.replace(/\D+/g, "");
        if (input.value !== wholeNumber) {
          input.value = wholeNumber;
        }
      }}
    />
  );
}
