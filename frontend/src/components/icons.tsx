import {
  ArrowRight as LucideArrowRight,
  BadgeCheck as LucideBadgeCheck,
  Camera as LucideCamera,
  Check as LucideCheck,
  ChevronDown as LucideChevronDown,
  LockKeyhole as LucideLockKeyhole,
  Plus as LucidePlus,
  Ruler as LucideRuler,
  ShieldCheck as LucideShieldCheck,
  SlidersHorizontal as LucideSlidersHorizontal,
  Sparkles as LucideSparkles,
  Star as LucideStar,
  Store as LucideStore,
  Tag as LucideTag,
  WifiOff as LucideWifiOff,
} from "lucide-react";

import { Heart as AssetHeart, MessagesCircle } from "./asset-icons";

type IconProps = {
  className?: string;
};

const iconStyle = { width: "1em", height: "1em" } as const;

function iconClassName(className?: string) {
  return className ? `shrink-0 ${className}` : "shrink-0";
}

export function ArrowRight({ className }: IconProps) {
  return <LucideArrowRight aria-hidden="true" className={iconClassName(`rtl:-scale-x-100 ${className ?? ""}`)} strokeWidth={1.5} style={iconStyle} />;
}

export function BadgeCheck({ className }: IconProps) {
  return <LucideBadgeCheck aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function Camera({ className }: IconProps) {
  return <LucideCamera aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function Check({ className }: IconProps) {
  return <LucideCheck aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function ChevronDown({ className }: IconProps) {
  return <LucideChevronDown aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function Heart({ className }: IconProps) {
  return <AssetHeart className={className} />;
}

export function LockKeyhole({ className }: IconProps) {
  return <LucideLockKeyhole aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function MessageCircle({ className }: IconProps) {
  return <MessagesCircle className={className} />;
}

export function Plus({ className }: IconProps) {
  return <LucidePlus aria-hidden="true" className={iconClassName(className)} strokeWidth={1.8} style={iconStyle} />;
}

export function Ruler({ className }: IconProps) {
  return <LucideRuler aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function ShieldCheck({ className }: IconProps) {
  return <LucideShieldCheck aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function SlidersHorizontal({ className }: IconProps) {
  return <LucideSlidersHorizontal aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function Sparkles({ className }: IconProps) {
  return <LucideSparkles aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function Star({ className }: IconProps) {
  return <LucideStar aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function Store({ className }: IconProps) {
  return <LucideStore aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function Tag({ className }: IconProps) {
  return <LucideTag aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}

export function WifiOff({ className }: IconProps) {
  return <LucideWifiOff aria-hidden="true" className={iconClassName(className)} strokeWidth={1.5} style={iconStyle} />;
}
