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
      viewBox="0 0 32 48"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M16 2v5M11 7h10M9 12h14l2 17H7l2-17Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
      <path
        d="M9.5 12c1.4 2.2 1.4 14.8 0 17M22.5 12c-1.4 2.2-1.4 14.8 0 17M16 9v23M13 34h6l1 5h-8l1-5ZM12 43h8"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.2"
      />
      <path
        d="M13.5 17c1.6-1.4 3.4-1.4 5 0 1.5 1.3 1.5 3.7 0 5-1.6 1.4-3.4 1.4-5 0-1.5-1.3-1.5-3.7 0-5Z"
        fill="currentColor"
        opacity=".35"
      />
    </svg>
  );
}

export function MashrabiyaOverlay({
  id,
  className = "",
}: IconProps & { id: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          height="72"
          id={id}
          patternUnits="userSpaceOnUse"
          width="72"
        >
          <path
            d="M36 0 72 36 36 72 0 36Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M36 11 61 36 36 61 11 36Z"
            fill="none"
            opacity=".65"
            stroke="currentColor"
            strokeWidth=".8"
          />
          <circle
            cx="36"
            cy="36"
            fill="none"
            r="7"
            stroke="currentColor"
            strokeWidth="1"
          />
          <path
            d="M36 0v11M36 61v11M0 36h11M61 36h11"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect fill={`url(#${id})`} height="100%" width="100%" />
    </svg>
  );
}

export function OrnateDivider({ className = "" }: IconProps) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-3 text-gold ${className}`}
    >
      <span className="h-px flex-1 bg-linear-to-r from-transparent via-gold/70 to-gold/70" />
      <svg fill="none" height="20" viewBox="0 0 84 20" width="84">
        <path
          d="M2 10h22M60 10h22M42 2l7 8-7 8-7-8 7-8Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.2"
        />
        <circle cx="42" cy="10" fill="currentColor" r="2.2" />
        <path
          d="M29 10h4M51 10h4"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.2"
        />
      </svg>
      <span className="h-px flex-1 bg-linear-to-r from-gold/70 via-gold/70 to-transparent" />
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
