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
