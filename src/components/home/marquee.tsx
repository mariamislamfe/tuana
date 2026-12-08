import { Heart } from "@/components/brand/ornaments";
import { ScrollScene } from "@/components/ui/scroll-scene";

/**
 * A pink ribbon across the page: it ticks along on its own, and scrolling
 * tilts it and pulls it sideways (see .ribbon-scene in globals.css).
 * The list is doubled so the -50% loop is seamless.
 */
export function Marquee({ items }: { items: { text: string }[] }) {
  const clean = items.filter((i) => i.text.trim());
  if (clean.length === 0) return null;
  const loop = [...clean, ...clean, ...clean, ...clean];

  return (
    <ScrollScene className="ribbon-scene overflow-x-clip py-6 sm:py-8">
      <div className="rb-tilt marquee bg-brand py-3.5 shadow-[0_10px_30px_-14px_rgba(174,53,89,0.45)]" aria-label="Highlights">
      <div className="rb-shift">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center" aria-hidden={copy === 1}>
            {loop.map((item, i) => (
              <span key={`${copy}-${i}`} className="flex items-center whitespace-nowrap font-display text-[19px] font-medium lowercase text-ink">
                {item.text}
                <Heart className="anim-bob mx-7 h-3.5 w-3.5 text-white" style={{ "--d": `${(i % 5) * 400}ms`, "--t": "3s" } as React.CSSProperties} />
              </span>
            ))}
          </div>
        ))}
      </div>
      </div>
      </div>
    </ScrollScene>
  );
}
