"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type LazyListingImageProps = {
  alt: string;
  src: string;
  className?: string;
};

export function LazyListingImage({ alt, src, className }: LazyListingImageProps) {
  const [visible, setVisible] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="absolute inset-0" ref={containerRef}>
      {visible && !failed ? (
        <Image
          alt={alt}
          className={`${className ?? ""} ${loaded ? "opacity-100" : "opacity-0"}`}
          fill
          loading="lazy"
          onError={() => setFailed(true)}
          onLoad={() => setLoaded(true)}
          sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw"
          src={src}
        />
      ) : null}
    </div>
  );
}
