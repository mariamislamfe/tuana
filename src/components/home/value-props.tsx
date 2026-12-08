import { Truck, MessageCircleHeart, Gift, Sparkles } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

const ICONS = [Truck, MessageCircleHeart, Gift, Sparkles];

export function ValueProps({ items }: { items: { title: string; body: string }[] }) {
  if (items.length === 0) return null;
  return (
    <section className="border-b border-line">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 divide-y divide-line sm:grid-flow-col sm:auto-cols-fr sm:divide-y-0 sm:divide-x">
        {items.map((p, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <Reveal key={p.title + i} delay={i * 120} className="hover-wiggle flex items-center gap-3.5 px-6 py-6 sm:justify-center sm:px-4">
              <span className="wiggle-target flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface text-accent">
                <Icon className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <div>
                <p className="text-[14px] font-bold text-ink">{p.title}</p>
                <p className="text-[13px] text-ink-3">{p.body}</p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
