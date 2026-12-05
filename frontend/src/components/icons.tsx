import {
  ArrowRight as LucideArrowRight,
  Check as LucideCheck,
  Star as LucideStar,
} from "lucide-react";

type IconProps = {
  className?: string;
};

function iconClassName(className?: string) {
  return className ? `shrink-0 ${className}` : "shrink-0";
}

export function ArrowRightSvg({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={iconClassName(className)}
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M5 12h14M13 6l6 6-6 6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function ArrowRight({ className }: IconProps) {
  if (process.env.NEXT_PUBLIC_USE_SVG_ICONS === "true") {
    return <ArrowRightSvg className={className} />;
  }

  return (
    <LucideArrowRight
      aria-hidden="true"
      className={iconClassName(className)}
      strokeWidth={1.5}
    />
  );
}

export function CheckSvg({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={iconClassName(className)}
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M20 6 9 17l-5-5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function Check({ className }: IconProps) {
  if (process.env.NEXT_PUBLIC_USE_SVG_ICONS === "true") {
    return <CheckSvg className={className} />;
  }

  return (
    <LucideCheck
      aria-hidden="true"
      className={iconClassName(className)}
      strokeWidth={1.5}
    />
  );
}

export function StarSvg({ className }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      className={iconClassName(className)}
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function Star({ className }: IconProps) {
  if (process.env.NEXT_PUBLIC_USE_SVG_ICONS === "true") {
    return <StarSvg className={className} />;
  }

  return (
    <LucideStar
      aria-hidden="true"
      className={iconClassName(className)}
      strokeWidth={1.5}
    />
  );
}
