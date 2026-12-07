/* Cursor-driven hanging goods: each item is a spring-damped pendulum.
   The cursor leans them toward it, kicks them when swept across, and brightens the ones it is near.
   Tap or click near a lantern to swing it. Returns a cleanup function. */
type MarketItem = {
  el: SVGGElement;
  ax: number;
  halo: SVGCircleElement | null;
  flame: SVGEllipseElement | null;
  body: SVGGElement | null;
  haloR: number;
  flameRy: number;
  angle: number;
  vel: number;
  lean: number;
  near: number;
  nearS: number;
  period: number;
  phase: number;
};

export function initLanterns(svg: SVGSVGElement) {
  if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return function () {};
  }
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const items: MarketItem[] = Array.from(svg.querySelectorAll<SVGGElement>(".ms-sway")).map((el, i) => {
    const halo = el.querySelector<SVGCircleElement>(".ms-halo-c");
    const flame = el.querySelector<SVGEllipseElement>(".ms-flame");
    return {
      el,
      ax: parseFloat(el.getAttribute("data-ax") || "200") || 200,
      halo,
      flame,
      body: el.querySelector<SVGGElement>(".ms-body"),
      haloR: halo ? parseFloat(halo.getAttribute("r") || "0") : 0,
      flameRy: flame ? parseFloat(flame.getAttribute("ry") || "0") : 0,
      angle: 0,
      vel: 0,
      lean: 0,
      near: 0,
      nearS: 0,
      period: 5 + i * 0.9,
      phase: i * 1.7,
    };
  });
  let lastX = 0, lastT = 0, vx = 0, visible = true, raf = 0, prev = 0;

  function onMove(e: PointerEvent) {
    const now = e.timeStamp || performance.now();
    const inst = lastT ? (e.clientX - lastX) / Math.max(now - lastT, 1) : 0;
    vx = vx * 0.6 + inst * 0.4;
    lastX = e.clientX; lastT = now;
    const r = svg.getBoundingClientRect();
    const reach = r.width * 0.22;
    const focus = Math.max(0, 1 - Math.abs(e.clientX - (r.left + r.width / 2)) / (r.width * 1.6));
    items.forEach((it) => {
      const target = it.body ?? it.flame;
      if (!target) return;
      const b = target.getBoundingClientRect();
      const d = Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2));
      const near = Math.max(0, 1 - d / reach);
      const ax = r.left + (it.ax / 400) * r.width;
      it.lean = clamp(((e.clientX - ax) / r.width) * 30, -8, 8) * focus;
      it.near = near;
      if (near > 0) it.vel = clamp(it.vel + clamp(vx * 10, -25, 25) * near, -150, 150);
    });
  }
  function onDown(e: PointerEvent) {
    const r = svg.getBoundingClientRect();
    const reach = r.width * 0.3;
    items.forEach((it) => {
      const target = it.body ?? it.flame;
      if (!target) return;
      const b = target.getBoundingClientRect();
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const near = Math.max(0, 1 - Math.hypot(e.clientX - cx, e.clientY - cy) / reach);
      if (near > 0) it.vel = clamp(it.vel + (cx >= e.clientX ? 1 : -1) * 90 * near, -150, 150);
    });
  }
  function onLeave() {
    items.forEach((it) => { it.lean = 0; it.near = 0; });
    vx = 0; lastT = 0;
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    if (!visible) { prev = 0; return; }
    const dt = prev ? Math.min((now - prev) / 1000, 1 / 30) : 1 / 60;
    prev = now;
    const t = now / 1000;
    items.forEach((it) => {
      const target = 3.5 * Math.sin((t * 6.2832) / it.period + it.phase) + it.lean;
      const acc = -28 * (it.angle - target) - 3.2 * it.vel;
      it.vel += acc * dt;
      it.angle = clamp(it.angle + it.vel * dt, -24, 24);
      it.el.style.transform = "rotate(" + (-it.angle).toFixed(2) + "deg)";
      it.nearS += (it.near - it.nearS) * 0.12;
      if (it.halo) it.halo.setAttribute("r", (it.haloR * (1 + it.nearS * 0.42)).toFixed(1));
      if (it.flame) it.flame.setAttribute("ry", (it.flameRy * (1 + it.nearS * 0.3)).toFixed(1));
    });
  }
  let io: IntersectionObserver | null = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; });
    io.observe(svg);
  }
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  document.documentElement.addEventListener("mouseleave", onLeave);
  raf = requestAnimationFrame(frame);
  return function () {
    cancelAnimationFrame(raf);
    if (io) io.disconnect();
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    document.documentElement.removeEventListener("mouseleave", onLeave);
  };
}
