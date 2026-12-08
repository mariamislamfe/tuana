import { cn } from "@/lib/utils";

/** A sheer ribbon bow — the brand's signature motif. Outline draws in, then it sways. */
export function Bow({
  className,
  delay = 0,
  sway = true,
  fill = "var(--color-accent-soft)",
}: {
  className?: string;
  delay?: number;
  sway?: boolean;
  fill?: string;
}) {
  return (
    <svg
      viewBox="0 0 120 92"
      aria-hidden="true"
      className={cn("stroke-current", sway && "anim-sway", className)}
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g className="anim-draw" style={{ "--len": 100, "--d": `${delay}ms` } as React.CSSProperties} fill={fill}>
        <path pathLength={100} d="M60 38C46 17 16 8 11 27c-4 16 28 20 49 11z" />
        <path pathLength={100} d="M60 38c14-21 44-30 49-11 4 16-28 20-49 11z" />
        <path pathLength={100} fill="none" d="M56 43c-6 15-13 28-23 44" />
        <path pathLength={100} fill="none" d="M64 43c6 15 13 28 23 44" />
        <path pathLength={100} fill="none" d="M30 26c8 1 16 5 24 10M90 26c-8 1-16 5-24 10" strokeWidth={1.4} opacity={0.7} />
        <ellipse pathLength={100} cx="60" cy="39" rx="7" ry="8" />
      </g>
    </svg>
  );
}

const HEART = "M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.1c2.2-.2 4 .9 5.6 3 1.6-2.1 3.4-3.2 5.6-3 3.7.4 5.5 4.3 4 7.7C19.5 16.4 12 21 12 21z";

export function Heart({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("fill-current", className)} style={style}>
      <path d={HEART} />
    </svg>
  );
}

/** Hearts that drift up from the bottom of their (relative, overflow-hidden) parent. */
export function RisingHearts({ count = 10, className }: { count?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {Array.from({ length: count }, (_, i) => {
        const left = (i * 97) % 100;
        const size = 10 + ((i * 7) % 14);
        return (
          <Heart
            key={i}
            className="heart-rise"
            style={
              {
                left: `${left}%`,
                width: size,
                height: size,
                "--d": `${(i * 1300) % 9000}ms`,
                "--t": `${8 + (i % 4) * 1.5}s`,
                "--x": `${i % 2 ? 24 : -24}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
