"use client";

import {Link} from "@/i18n/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

type IntentPrefetchLinkProps = {
  children: ReactNode;
  className?: string;
  href: string;
  hoverDelay?: number;
};

export function IntentPrefetchLink({
  children,
  className,
  href,
  hoverDelay = 120,
}: IntentPrefetchLinkProps) {
  const [prefetch, setPrefetch] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const cancel = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const schedule = () => {
    if (prefetch || timerRef.current) return;

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setPrefetch(true);
    }, hoverDelay);
  };

  return (
    <Link
      className={className}
      href={href}
      onBlur={cancel}
      onFocus={() => setPrefetch(true)}
      onMouseEnter={schedule}
      onMouseLeave={cancel}
      onTouchStart={() => setPrefetch(true)}
      prefetch={prefetch}
    >
      {children}
    </Link>
  );
}
