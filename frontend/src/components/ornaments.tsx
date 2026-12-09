import type { ReactNode } from "react";

type IconProps = {
  className?: string;
};

export function LanternIcon({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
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

export function MarketGlyph({
  name,
  className,
}: IconProps & { name: MarketGlyphName }) {
  const paths: Record<MarketGlyphName, ReactNode> = {
    home: (
      <>
        <path d="M4 13 14 5l10 8v10H4V13Z" />
        <path d="M10 23v-7h8v7M8 14h12" />
      </>
    ),
    device: (
      <>
        <rect height="14" rx="2" width="18" x="5" y="7" />
        <path d="M10 21h8M14 7V4M9 12h10M9 16h6" />
      </>
    ),
    fashion: (
      <>
        <path d="M9 7h10l3 4-3 2v10H9V13l-3-2 3-4Z" />
        <path d="M11 7c0-2 1.4-3 3-3s3 1 3 3" />
      </>
    ),
    vehicle: (
      <>
        <path d="M4 16h20M6 16l2-6h12l2 6M7 16v4M21 16v4" />
        <circle cx="9" cy="18" r="2" />
        <circle cx="19" cy="18" r="2" />
      </>
    ),
    service: (
      <>
        <path d="m14 4 3 6 6 .8-4.5 4.4 1 6.3-5.5-3-5.5 3 1-6.3L5 10.8 11 10l3-6Z" />
        <path d="M14 11v6" />
      </>
    ),
    collectible: (
      <>
        <path d="m14 4 7 5-2.5 9h-9L7 9l7-5Z" />
        <path d="m9.5 18 1 4h7l1-4M11 11h6M14 8v6" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 28 28"
      xmlns="http://www.w3.org/2000/svg"
    >
      {paths[name]}
    </svg>
  );
}
