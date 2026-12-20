"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import "./lantern-scene.css";
import { initLanterns } from "./lantern-interaction";

export default function LanternScene({ framed = true }: { framed?: boolean }) {
  const t = useTranslations("Ui.Common");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    return initLanterns(svg as SVGSVGElement);
  }, []);

  return (
    <div className="ls-wrap" ref={ref} data-framed={framed}>
      <svg className="ls-svg" viewBox="0 0 400 520" role="img" aria-label={t("lanternSceneAlt")}>
      <defs>
      <linearGradient id="ls-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7A1F2B"/><stop offset="1" stopColor="#3F0E17"/></linearGradient>
      <radialGradient id="ls-orb"><stop offset="0" stopColor="#F3C96A" stopOpacity=".7"/><stop offset=".6" stopColor="#E6B34A" stopOpacity=".16"/><stop offset="1" stopColor="#E6B34A" stopOpacity="0"/></radialGradient>
      <radialGradient id="ls-halo"><stop offset="0" stopColor="#FFD983" stopOpacity=".6"/><stop offset="1" stopColor="#FFD983" stopOpacity="0"/></radialGradient>
      <linearGradient id="ls-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#B5853A"/><stop offset=".5" stopColor="#F0C56A"/><stop offset="1" stopColor="#B5853A"/></linearGradient>
      <clipPath id="ls-clip"><path d="M24 520V200A176 176 0 0 1 376 200V520Z"/></clipPath>
      </defs>
      <path className="ls-frame" d="M10 520V200A190 190 0 0 1 390 200V520Z" fill="#5A1420" />
      <g clipPath="url(#ls-clip)">
      <rect width="400" height="520" fill="url(#ls-sky)"/>
      <circle className="ls-orb" cx="200" cy="190" r="175" fill="url(#ls-orb)"/>
      <circle cx="292" cy="112" r="52" fill="url(#ls-halo)" opacity=".6"/>
      <path d="M300 84A28 28 0 1 0 300 140A40 40 0 0 1 300 84Z" fill="#F3C96A"/>
      <g transform="translate(70 96)"><path className="ls-star s1" d="M0-5L1.2-1.2L5 0L1.2 1.2L0 5L-1.2 1.2L-5 0L-1.2-1.2Z" fill="#F3C96A"/></g>
      <g transform="translate(150 52)"><path className="ls-star s2" d="M0-4L1-1L4 0L1 1L0 4L-1 1L-4 0L-1-1Z" fill="#F3C96A"/></g>
      <g transform="translate(345 190)"><path className="ls-star s3" d="M0-5L1.2-1.2L5 0L1.2 1.2L0 5L-1.2 1.2L-5 0L-1.2-1.2Z" fill="#F3C96A"/></g>
      <g transform="translate(48 250)"><path className="ls-star s4" d="M0-4L1-1L4 0L1 1L0 4L-1 1L-4 0L-1-1Z" fill="#F3C96A"/></g>
      <g transform="translate(232 40)"><path className="ls-star s5" d="M0-3L.8-.8L3 0L.8 .8L0 3L-.8 .8L-3 0L-.8-.8Z" fill="#F3C96A"/></g>
      <g transform="translate(105 0)"><g className="ls-sway a" data-ax="105"><line x1="0" y1="0" x2="0" y2="196" stroke="#E6B34A" strokeOpacity=".55" strokeWidth="1.2"/><g transform="translate(0 196)"><circle className="ls-halo-c" cy="38" r="52" fill="url(#ls-halo)"/><path d="M-7 0H7L13 12H-13Z" fill="url(#ls-brass)"/><path d="M-13 12Q-22 34 -13 56H13Q22 34 13 12Z" fill="url(#ls-brass)"/><ellipse className="ls-flame f1" cy="34" rx="8" ry="16" fill="#FFE7A6"/><path d="M-13 12Q-22 34 -13 56M13 12Q22 34 13 56M0 12V56" fill="none" stroke="#7A4A12" strokeWidth="1.1" strokeOpacity=".55"/><path d="M-10 56H10L5 66H-5Z" fill="#B5853A"/></g></g></g>
      <g transform="translate(200 0)"><g className="ls-sway b" data-ax="200"><line x1="0" y1="0" x2="0" y2="118" stroke="#E6B34A" strokeOpacity=".55" strokeWidth="1.2"/><g transform="translate(0 118)"><circle className="ls-halo-c" cy="38" r="52" fill="url(#ls-halo)"/><path d="M-7 0H7L13 12H-13Z" fill="url(#ls-brass)"/><path d="M-13 12Q-22 34 -13 56H13Q22 34 13 12Z" fill="url(#ls-brass)"/><ellipse className="ls-flame f2" cy="34" rx="8" ry="16" fill="#FFE7A6"/><path d="M-13 12Q-22 34 -13 56M13 12Q22 34 13 56M0 12V56" fill="none" stroke="#7A4A12" strokeWidth="1.1" strokeOpacity=".55"/><path d="M-10 56H10L5 66H-5Z" fill="#B5853A"/></g></g></g>
      <g transform="translate(295 0)"><g className="ls-sway c" data-ax="295"><line x1="0" y1="0" x2="0" y2="236" stroke="#E6B34A" strokeOpacity=".55" strokeWidth="1.2"/><g transform="translate(0 236)"><circle className="ls-halo-c" cy="38" r="52" fill="url(#ls-halo)"/><path d="M-7 0H7L13 12H-13Z" fill="url(#ls-brass)"/><path d="M-13 12Q-22 34 -13 56H13Q22 34 13 12Z" fill="url(#ls-brass)"/><ellipse className="ls-flame f3" cy="34" rx="8" ry="16" fill="#FFE7A6"/><path d="M-13 12Q-22 34 -13 56M13 12Q22 34 13 56M0 12V56" fill="none" stroke="#7A4A12" strokeWidth="1.1" strokeOpacity=".55"/><path d="M-10 56H10L5 66H-5Z" fill="#B5853A"/></g></g></g>
      <g transform="translate(152 0) scale(.7)"><g className="ls-sway d" data-ax="152"><line x1="0" y1="0" x2="0" y2="380" stroke="#E6B34A" strokeOpacity=".5" strokeWidth="1.6"/><g transform="translate(0 380)"><circle className="ls-halo-c" cy="38" r="52" fill="url(#ls-halo)"/><path d="M-7 0H7L13 12H-13Z" fill="url(#ls-brass)"/><path d="M-13 12Q-22 34 -13 56H13Q22 34 13 12Z" fill="url(#ls-brass)"/><ellipse className="ls-flame f4" cy="34" rx="8" ry="16" fill="#FFE7A6"/><path d="M-13 12Q-22 34 -13 56M13 12Q22 34 13 56M0 12V56" fill="none" stroke="#7A4A12" strokeWidth="1.2" strokeOpacity=".5"/><path d="M-10 56H10L5 66H-5Z" fill="#B5853A"/></g></g></g>
      <g fill="#F3C96A"><circle className="ls-spark p1" cx="90" cy="450" r="1.6"/><circle className="ls-spark p2" cx="140" cy="455" r="1.2"/><circle className="ls-spark p3" cx="205" cy="448" r="1.8"/><circle className="ls-spark p4" cx="262" cy="456" r="1.3"/><circle className="ls-spark p5" cx="318" cy="450" r="1.6"/><circle className="ls-spark p6" cx="350" cy="458" r="1.1"/></g>
      <path d="M0 520V478H30V462Q48 438 66 462V478H100V430L104 418L108 430V478H150V466Q172 436 194 466V478H236V470H270V420L275 404L280 420V470H310V460Q330 436 350 460V478H400V520Z" fill="#2A0910"/>
      <g fill="#F3C96A"><rect className="ls-win w1" x="44" y="468" width="3" height="5"/><rect className="ls-win w2" x="168" y="470" width="3" height="5"/><rect className="ls-win w3" x="288" y="478" width="3" height="5"/><rect className="ls-win w4" x="326" y="468" width="3" height="5"/></g>
      </g>
      </svg>
    </div>
  );
}
