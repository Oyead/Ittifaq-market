"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import "./market-scene.css";
import { initLanterns } from "./market-interaction";

export default function MarketScene({ framed = true }: { framed?: boolean }) {
  const t = useTranslations("Ui.Common");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    return initLanterns(svg as SVGSVGElement);
  }, []);

  return (
    <div className="ms-wrap" ref={ref} data-framed={framed}>
      <svg className="ms-svg" viewBox="0 0 400 520" role="img" aria-label={t("marketSceneAlt")}>
      <defs>
      <linearGradient id="ms-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#7A1F2B"/>
      <stop offset="1" stopColor="#3F0E17"/>
      </linearGradient>
      <radialGradient id="ms-orb">
      <stop offset="0" stopColor="#F3C96A" stopOpacity=".75"/>
      <stop offset=".55" stopColor="#E6B34A" stopOpacity=".2"/>
      <stop offset="1" stopColor="#E6B34A" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id="ms-halo">
      <stop offset="0" stopColor="#FFD983" stopOpacity=".45"/>
      <stop offset="1" stopColor="#FFD983" stopOpacity="0"/>
      </radialGradient>
      <radialGradient id="ms-sun">
      <stop offset="0" stopColor="#FFF0C2"/>
      <stop offset="1" stopColor="#E6B34A"/>
      </radialGradient>
      <linearGradient id="ms-brass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#B5853A"/>
      <stop offset=".5" stopColor="#F0C56A"/>
      <stop offset="1" stopColor="#B5853A"/>
      </linearGradient>
      <linearGradient id="ms-cer" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#E8DCC8"/>
      <stop offset=".45" stopColor="#FFFFFF"/>
      <stop offset="1" stopColor="#D9C9AE"/>
      </linearGradient>
      <clipPath id="ms-clip">
      <path d="M24 520V200A176 176 0 0 1 376 200V520Z"/>
      </clipPath>
      <pattern id="ms-lat" width="40" height="40" patternUnits="userSpaceOnUse">
      <g fill="none" stroke="#E6B34A" strokeWidth=".8">
      <rect x="10" y="10" width="20" height="20"/>
      <rect x="10" y="10" width="20" height="20" transform="rotate(45 20 20)"/>
      </g>
      </pattern>
      </defs>
      <path className="ms-frame" d="M10 520V200A190 190 0 0 1 390 200V520Z" fill="#6A1824" stroke="#E6B34A" strokeOpacity=".3"/>
      <g clipPath="url(#ms-clip)">
      <rect width="400" height="520" fill="url(#ms-sky)"/>
      <rect width="400" height="520" fill="url(#ms-lat)" opacity=".07"/>
      <circle className="ms-orb" cx="200" cy="440" r="230" fill="url(#ms-orb)"/>
      <g className="ms-rays" fill="#F3C96A" opacity=".1">
      <polygon points="200,440 579,407 579,473"/>
      <polygon points="200,440 544,601 511,658"/>
      <polygon points="200,440 418,751 361,784"/>
      <polygon points="200,440 233,819 167,819"/>
      <polygon points="200,440 39,784 -18,751"/>
      <polygon points="200,440 -111,658 -144,601"/>
      <polygon points="200,440 -179,473 -179,407"/>
      <polygon points="200,440 -144,279 -111,222"/>
      <polygon points="200,440 -18,129 39,96"/>
      <polygon points="200,440 167,61 233,61"/>
      <polygon points="200,440 361,96 418,129"/>
      <polygon points="200,440 511,222 544,279"/>
      </g>
      <circle cx="200" cy="440" r="64" fill="url(#ms-sun)"/>
      <g transform="translate(72 96)">
      <path className="ms-star s1" d="M0-5 L1.2-1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2-1.2 Z" fill="#F3C96A"/>
      </g>
      <g transform="translate(150 56)">
      <path className="ms-star s2" d="M0-4 L1.0-1.0 L4 0 L1.0 1.0 L0 4 L-1.0 1.0 L-4 0 L-1.0-1.0 Z" fill="#F3C96A"/>
      </g>
      <g transform="translate(330 120)">
      <path className="ms-star s3" d="M0-5 L1.2-1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2-1.2 Z" fill="#F3C96A"/>
      </g>
      <g transform="translate(50 250)">
      <path className="ms-star s4" d="M0-4 L1.0-1.0 L4 0 L1.0 1.0 L0 4 L-1.0 1.0 L-4 0 L-1.0-1.0 Z" fill="#F3C96A"/>
      </g>
      <g transform="translate(250 48)">
      <path className="ms-star s5" d="M0-3 L0.7-0.7 L3 0 L0.7 0.7 L0 3 L-0.7 0.7 L-3 0 L-0.7-0.7 Z" fill="#F3C96A"/>
      </g>
      <polygon points="20,470 95,408 170,470" fill="#35101A"/>
      <polygon points="232,470 280,430 328,470" fill="#35101A"/>
      <g transform="translate(100 0)">
      <g className="ms-sway a" data-ax="100">
      <line x1="0" y1="0" x2="0" y2="180" stroke="#E6B34A" strokeOpacity=".7" strokeWidth="1.2"/>
      <g transform="translate(0 180)">
      <circle className="ms-halo-c" cx="0" cy="34" r="50" fill="url(#ms-halo)"/>
      <g className="ms-body">
      <rect x="-8" y="-2" width="16" height="5" rx="2" fill="url(#ms-brass)"/>
      <path d="M-6 3H6L8 12Q22 24 20 42Q18 58 8 64H-8Q-18 58 -20 42Q-22 24 -8 12Z" fill="url(#ms-cer)"/>
      <path d="M-20 38H20M-19.5 48H19.5" fill="none" stroke="#7A1F2B" strokeWidth="2"/>
      <path d="M-15 43L-10 38L-5 43L0 38L5 43L10 38L15 43" fill="none" stroke="#C99A4B" strokeWidth="1.2"/>
      </g>
      <ellipse className="ms-flame f1" cx="-9" cy="34" rx="2.6" ry="11" fill="#fff" opacity=".55"/>
      </g>
      </g>
      </g>
      <g transform="translate(200 0)">
      <g className="ms-sway b" data-ax="200">
      <line x1="0" y1="0" x2="0" y2="95" stroke="#E6B34A" strokeOpacity=".7" strokeWidth="1.2"/>
      <g transform="translate(0 95)">
      <circle className="ms-halo-c" cx="0" cy="34" r="50" fill="url(#ms-halo)"/>
      <g className="ms-body">
      <circle cx="0" cy="3" r="3" fill="url(#ms-brass)"/>
      <path d="M-10 22Q-8 8 0 7Q8 8 10 22Z" fill="url(#ms-brass)"/>
      <path d="M-17 22H17Q20 50 12 62H-12Q-20 50 -17 22Z" fill="url(#ms-brass)"/>
      <path d="M15 34Q30 32 36 16L40 18Q38 42 14 50Z" fill="url(#ms-brass)"/>
      <path d="M-16 30Q-34 32 -30 48Q-27 56 -14 54" fill="none" stroke="#B5853A" strokeWidth="3.5"/>
      <path d="M-18 34H18M-17 48H15" fill="none" stroke="#7A4A12" strokeWidth="1.2" strokeOpacity=".7"/>
      </g>
      <ellipse className="ms-flame f2" cx="-8" cy="40" rx="2.6" ry="9" fill="#FFF3C9" opacity=".7"/>
      </g>
      </g>
      </g>
      <g transform="translate(298 0)">
      <g className="ms-sway c" data-ax="298">
      <line x1="0" y1="0" x2="0" y2="215" stroke="#E6B34A" strokeOpacity=".7" strokeWidth="1.2"/>
      <g transform="translate(0 215)">
      <circle className="ms-halo-c" cx="0" cy="34" r="50" fill="url(#ms-halo)"/>
      <g className="ms-body">
      <path d="M-14 14Q0 -8 14 14" fill="none" stroke="#C99A4B" strokeWidth="3"/>
      <path d="M-20 14H20L15 48Q0 54 -15 48Z" fill="#B5853A"/>
      <path d="M-18 24H18M-17 34H17M-15.5 44H15.5M-10 14L-8 50M0 14V52M10 14L8 50" fill="none" stroke="#7A4A12" strokeWidth="1" strokeOpacity=".65"/>
      <rect x="-22" y="12" width="44" height="5" rx="2" fill="#D9A650"/>
      </g>
      <ellipse className="ms-flame f3" cx="-11" cy="30" rx="2.4" ry="8" fill="#FFF3C9" opacity=".6"/>
      </g>
      </g>
      </g>
      <g transform="translate(150 0) scale(.75)">
      <g className="ms-sway d" data-ax="150">
      <line x1="0" y1="0" x2="0" y2="330" stroke="#E6B34A" strokeOpacity=".7" strokeWidth="1.6"/>
      <g transform="translate(0 330)">
      <circle className="ms-halo-c" cx="0" cy="34" r="50" fill="url(#ms-halo)"/>
      <g className="ms-body">
      <path d="M-15 14L-8 6H15V54H-15Z" fill="#E6B34A" stroke="#B5853A" strokeWidth="1.2"/>
      <circle cx="0" cy="16" r="3" fill="#6A1824"/>
      <text x="0" y="40" textAnchor="middle" fontSize="10" fontWeight="700" fill="#5A1420">{t("egpShort")}</text>
      <path d="M-9 46H9" stroke="#5A1420" strokeWidth="1.4" strokeOpacity=".6"/>
      </g>
      <ellipse className="ms-flame f4" cx="-9" cy="30" rx="2.4" ry="9" fill="#fff" opacity=".5"/>
      </g>
      </g>
      </g>
      <g fill="#F3C96A">
      <circle className="ms-spark p1" cx="90" cy="450" r="1.6"/>
      <circle className="ms-spark p2" cx="140" cy="455" r="1.2"/>
      <circle className="ms-spark p3" cx="205" cy="448" r="1.8"/>
      <circle className="ms-spark p4" cx="262" cy="456" r="1.3"/>
      <circle className="ms-spark p5" cx="318" cy="450" r="1.6"/>
      <circle className="ms-spark p6" cx="350" cy="458" r="1.1"/>
      </g>
      <path d="M0 520V472Q100 456 200 468T400 462V520Z" fill="#2A0910"/>
      <g fill="none" stroke="#2A0910" strokeWidth="3.5" strokeLinecap="round">
      <path d="M352 470Q356 440 348 412"/>
      <path d="M348 412Q328 398 312 406"/>
      <path d="M348 412Q368 398 386 410"/>
      <path d="M348 412Q338 392 322 384"/>
      <path d="M348 412Q358 392 374 386"/>
      <path d="M348 412Q348 396 350 380"/>
      </g>
      </g>
      <path d="M24 520V200A176 176 0 0 1 376 200V520Z" fill="none" stroke="#E6B34A" strokeOpacity=".7" strokeWidth="1.5"/>
      </svg>
    </div>
  );
}
