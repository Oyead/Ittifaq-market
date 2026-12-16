import type { ReactNode } from "react";

type AssetIconProps = {
  className?: string;
};

function AssetIcon({
  className,
  children,
}: AssetIconProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className={className ? `shrink-0 ${className}` : "shrink-0"}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      style={{ width: "1em", height: "1em" }}
    >
      {children}
    </svg>
  );
}

export function Bell(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <path d="M10.268 21a2 2 0 0 0 3.464 0" />
      <path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
    </AssetIcon>
  );
}

export function CarFront(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <path d="m21 8-2 2-1.5-3.7A2 2 0 0 0 15.646 5H8.4a2 2 0 0 0-1.903 1.257L5 10 3 8" />
      <path d="M7 14h.01" />
      <path d="M17 14h.01" />
      <rect height="8" width="18" x="3" y="10" rx="2" />
      <path d="M5 18v2" />
      <path d="M19 18v2" />
    </AssetIcon>
  );
}

export function Heart(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />
    </AssetIcon>
  );
}

export function House(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" />
      <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </AssetIcon>
  );
}

export function LayoutGrid(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <rect height="7" width="7" x="3" y="3" rx="1" />
      <rect height="7" width="7" x="14" y="3" rx="1" />
      <rect height="7" width="7" x="14" y="14" rx="1" />
      <rect height="7" width="7" x="3" y="14" rx="1" />
    </AssetIcon>
  );
}

export function MessagesCircle(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <path d="M19.95 10.05a7 7 0 0 1 1.412 7.872 1 1 0 0 0-.058.787l.675 2.089a1 1 0 0 1-1.236 1.168l-2.155-.631a1 1 0 0 0-.745.06 7 7 0 0 1-7.793-1.445" />
      <path d="M2.696 12.708a1 1 0 0 0-.058-.785 7 7 0 1 1 3.518 3.473 1 1 0 0 0-.744-.061l-2.155.63a1 1 0 0 1-1.236-1.167z" />
    </AssetIcon>
  );
}

export function Plug(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <path d="M12 22v-5" />
      <path d="M15 8V2" />
      <path d="M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z" />
      <path d="M9 8V2" />
    </AssetIcon>
  );
}

export function Shirt(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23" />
    </AssetIcon>
  );
}

export function ShoppingCart(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18" />
      <path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25" />
      <circle cx="18" cy="20" r="2" />
      <circle cx="8" cy="20" r="2" />
    </AssetIcon>
  );
}

export function Toolbox(props: AssetIconProps) {
  return (
    <AssetIcon {...props}>
      <path d="M16 12v4" />
      <path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      <path d="M17 6a2 2 0 0 1 1.414.586l3 3A2 2 0 0 1 22 11v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 .586-1.414l3-3A2 2 0 0 1 7 6z" />
      <path d="M2 14h20" />
      <path d="M8 12v4" />
    </AssetIcon>
  );
}
