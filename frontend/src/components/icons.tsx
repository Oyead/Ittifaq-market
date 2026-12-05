import { ArrowRight as LucideArrowRight, Check as LucideCheck, Star as LucideStar } from "lucide-react";

type IconProps = {
  className?: string;
};

function iconClassName(className?: string) {
  return className ? `shrink-0 ${className}` : "shrink-0";
}

export function ArrowRight({ className }: IconProps) {
  return <LucideArrowRight aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} />;
}

export function Check({ className }: IconProps) {
  return <LucideCheck aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} />;
}

export function Star({ className }: IconProps) {
  return <LucideStar aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} />;
}
