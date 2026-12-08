import { cn } from "@/lib/utils";

/** The little flower sprig that sits over "na" in the Tuana.store logo. Draws itself in. */
export function Sprig({ className, delay = 0, animate = true }: { className?: string; delay?: number; animate?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 30"
      aria-hidden="true"
      className={cn(animate && "anim-draw", "fill-none stroke-current", className)}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ "--len": 100, "--d": `${delay}ms` } as React.CSSProperties}
    >
      <path pathLength={100} d="M12 30C11 22 14 16 13 9" />
      <path pathLength={100} d="M12.2 22C8 21 5 18 4.5 14c4 .5 6.5 3.5 7.7 8z" />
      <path pathLength={100} d="M12.8 17c3.2-1 6.2-4 6.7-7.5-3.5.5-6 3.5-6.7 7.5z" />
      <path pathLength={100} d="M13 9c-3-.5-4-4-3-7 1.2 1.5 2.2 2 3 .8.8 1.2 1.8 1.7 3 .2 1 3 0 6.5-3 6z" />
    </svg>
  );
}

/**
 * Text recreation of the Tuana.store wordmark (rounded lowercase "tuana",
 * a flower sprig, ".store" tucked underneath). Sized by font-size, coloured
 * by text colour, so it stays crisp at any size.
 */
export function Wordmark({ className, store = true, animate = true }: { className?: string; store?: boolean; animate?: boolean }) {
  return (
    <span className={cn("relative inline-flex flex-col items-end font-display font-semibold leading-[0.85]", className)}>
      <Sprig className="absolute -top-[0.5em] right-[0.42em] h-[0.62em] w-auto" delay={400} animate={animate} />
      <span className="tracking-[-0.035em]">tuana</span>
      {store && <span className="mt-[0.06em] text-[0.3em] font-medium tracking-[0.02em]">.store</span>}
    </span>
  );
}

/** The round blush-pink badge from Instagram / TikTok. */
export function LogoBadge({ className, label = "Tuana.store" }: { className?: string; label?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cn("inline-flex aspect-square items-center justify-center rounded-full bg-brand text-white", className)}
    >
      <Wordmark className="translate-y-[0.12em]" />
    </span>
  );
}
