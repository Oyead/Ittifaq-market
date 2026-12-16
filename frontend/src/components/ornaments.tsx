import type { ComponentType } from "react";

import {
  CarFront,
  House,
  LayoutGrid,
  Plug,
  Shirt,
  Toolbox,
} from "./asset-icons";

type IconProps = {
  className?: string;
};

export function LanternIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className ? `shrink-0 ${className}` : "shrink-0"}
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "1em", height: "1em" }}
    >
      <path
        d="M4 9h16M6 9v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
      <path
        d="M9 9V6a3 3 0 0 1 6 0v3M12 13v3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export function MashrabiyaOverlay(props: IconProps & { id: string }) {
  void props;
  return null;
}

export function OrnateDivider({ className = "" }: IconProps) {
  return (
    <div aria-hidden="true" className={className}>
      <span className="block h-px w-full bg-current opacity-20" />
    </div>
  );
}

export type MarketGlyphName =
  | "home"
  | "device"
  | "fashion"
  | "vehicle"
  | "service"
  | "collectible";

const glyphIcons = {
  home: House,
  device: Plug,
  fashion: Shirt,
  vehicle: CarFront,
  service: Toolbox,
  collectible: LayoutGrid,
} satisfies Record<MarketGlyphName, ComponentType<IconProps>>;

export function MarketGlyph({
  name,
  className,
}: IconProps & { name: MarketGlyphName }) {
  const Icon = glyphIcons[name];
  return <Icon className={className} />;
}
