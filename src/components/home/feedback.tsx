import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { ScrollScene } from "@/components/ui/scroll-scene";
import { Heart } from "@/components/brand/ornaments";
import type { SiteContent } from "@/lib/content/types";

/** Alternating tilts so the cards look pinned up by hand. */
const TILT = ["-2.5deg", "1.5deg", "-1deg", "2.5deg", "-1.8deg", "1deg"];

/**
 * Customer feedback from the dashboard: DM screenshots and/or typed quotes,
 * shown as tilted cards in a row that drifts sideways as you scroll (swipe on
 * phones). Hidden until the shop adds at least one real item.
 */
export function Feedback({ feedback }: { feedback: SiteContent["home"]["feedback"] }) {
  const items = feedback.items.filter((i) => i.image || i.text.trim());
  if (!feedback.enabled || items.length === 0) return null;

  return (
    <section className="overflow-hidden py-16 sm:py-20">
      <Reveal className="mx-auto mb-10 max-w-2xl px-4 text-center">
        {feedback.eyebrow && <p className="font-script text-[22px] font-bold leading-none text-accent">{feedback.eyebrow}</p>}
        <h2 className="mt-2 font-display text-4xl font-semibold text-ink sm:text-5xl">{feedback.heading}</h2>
        {feedback.body && <p className="mx-auto mt-3 max-w-md text-[15.5px] leading-relaxed text-ink-2">{feedback.body}</p>}
      </Reveal>

      <ScrollScene className="fb-scene">
        <div className="no-scrollbar overflow-x-auto px-4 pb-6 pt-3 [scroll-snap-type:x_mandatory] sm:px-6">
          <ul className="fb-track mx-auto flex w-max gap-4 sm:gap-6">
            {items.map((item, i) => (
              <li key={i} className="w-[min(72vw,250px)] shrink-0 [scroll-snap-align:center]" style={{ rotate: TILT[i % TILT.length] }}>
                <figure className="h-full rounded-[22px] bg-white p-2 shadow-[0_18px_40px_-22px_rgba(174,53,89,0.5)]">
                  {item.image ? (
                    <div className="relative aspect-[9/14] overflow-hidden rounded-[16px] bg-surface">
                      <Image src={item.image} alt={item.text || `Feedback from ${item.name || "a customer"}`} fill sizes="250px" className="object-cover object-top" />
                    </div>
                  ) : (
                    <blockquote className="flex aspect-[9/14] flex-col justify-center rounded-[16px] bg-surface p-5">
                      <p className="rounded-[18px] rounded-bl-[6px] bg-brand px-4 py-3 text-[15px] leading-relaxed text-ink">{item.text}</p>
                    </blockquote>
                  )}
                  {(item.name || (item.image && item.text)) && (
                    <figcaption className="flex items-start gap-2 px-2 pb-1 pt-3">
                      <Heart className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <span className="min-w-0 text-[13.5px] leading-snug text-ink-2">
                        {item.image && item.text && <span className="line-clamp-2">{item.text}</span>}
                        {item.name && <span className="block font-semibold text-ink">{item.name}</span>}
                      </span>
                    </figcaption>
                  )}
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </ScrollScene>

      {feedback.button.label && feedback.button.href && (
        <div className="mt-4 text-center">
          <Link
            href={feedback.button.href}
            target={feedback.button.href.startsWith("http") ? "_blank" : undefined}
            rel={feedback.button.href.startsWith("http") ? "noopener noreferrer" : undefined}
            className="inline-flex min-h-11 items-center rounded-full border border-accent/30 bg-white px-5 text-[14px] font-semibold text-ink-2 transition-colors hover:border-accent hover:text-accent"
          >
            {feedback.button.label}
          </Link>
        </div>
      )}
    </section>
  );
}
