"use client";

import { useEffect, useRef } from "react";

/**
 * Publishes how far a section has scrolled as the CSS variable `--p` (0 → 1)
 * on its element, so children animate with plain CSS `calc()` — transforms
 * and opacity only, no React re-renders, no animation library.
 *
 *  - mode "pin":  for a tall section with a sticky stage inside. 0 when its
 *                 top reaches the top of the screen, 1 when its end does.
 *  - mode "pass": for a normal section. 0 when it enters at the bottom of the
 *                 screen, 1 when it leaves at the top.
 *
 * Work happens only while the section is on screen. Under
 * prefers-reduced-motion `--p` is fixed (1 for pin = finished state, 0.5 for
 * pass = resting state) and nothing listens to scroll.
 */
export function ScrollScene({
  mode = "pass",
  smooth = 0.16,
  className,
  style,
  children,
  as: Tag = "div",
}: {
  mode?: "pin" | "pass";
  /** 0–1, how quickly the value catches up with the scroll position per frame (1 = instantly). */
  smooth?: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
  as?: "div" | "section";
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let target = 0;
    let current = -1;
    let raf = 0;
    let active = false;

    const write = (v: number) => el.style.setProperty("--p", v.toFixed(4));

    const measure = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = mode === "pin" ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / (vh + r.height);
      target = Math.min(1, Math.max(0, raw));
    };

    const tick = () => {
      raf = 0;
      current = current < 0 ? target : current + (target - current) * smooth;
      if (Math.abs(target - current) < 0.0005) current = target;
      write(current);
      if (current !== target) raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (!active) return;
      measure();
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const setup = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (reduce.matches) {
        active = false;
        write(mode === "pin" ? 1 : 0.5);
        el.dataset.still = "";
        return;
      }
      delete el.dataset.still;
      current = -1;
      measure();
      tick();
    };

    const io = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting && !reduce.matches;
      if (active) onScroll();
    });

    setup();
    io.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    reduce.addEventListener("change", setup);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      reduce.removeEventListener("change", setup);
    };
  }, [mode, smooth]);

  return (
    <Tag ref={ref as React.Ref<HTMLDivElement>} data-scene={mode} className={className} style={style}>
      {children}
    </Tag>
  );
}
