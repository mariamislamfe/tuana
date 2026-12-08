import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { Bow, Heart } from "@/components/brand/ornaments";
import type { SiteContent } from "@/lib/content/types";
import { ScrollScene } from "@/components/ui/scroll-scene";

export function EditorialBanner({ editorial }: { editorial: SiteContent["home"]["editorial"] }) {
  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
      {/* A photo card tied with a bow, a pink card behind it; they fan apart as the section scrolls by. */}
      <ScrollScene className="ed-scene grid grid-cols-1 items-center gap-10 overflow-hidden rounded-[32px] bg-surface p-5 sm:p-8 lg:grid-cols-2 lg:gap-4 lg:p-12">
        <Reveal className="relative order-2 mx-auto w-full max-w-[400px] px-6 pb-4 pt-10 lg:order-1" scale>
          <div aria-hidden className="ed-back absolute inset-x-6 bottom-4 top-10 rounded-[24px] bg-brand shadow-md">
            <span className="absolute bottom-5 right-5 font-script text-[28px] font-bold leading-none text-white/90">tuana box</span>
          </div>
          <div className="ed-front relative aspect-[4/5] overflow-hidden rounded-[24px] bg-white p-2.5 shadow-[0_24px_50px_-24px_rgba(174,53,89,0.55)]">
            <div className="relative h-full w-full overflow-hidden rounded-[16px] bg-surface">
              {editorial.image && (
                <div className="ed-img absolute inset-0">
                  <Image src={editorial.image} alt={editorial.heading} fill sizes="(min-width: 1024px) 380px, 86vw" className="object-cover" />
                </div>
              )}
            </div>
            {/* Ribbon across the card */}
            <div aria-hidden className="absolute inset-y-0 left-[18%] w-[9%] bg-accent/85 shadow-[inset_2px_0_0_rgba(255,255,255,0.3)]" />
          </div>
          <Bow className="ed-bow absolute left-[calc(18%+0.75rem)] top-3 w-24 text-accent-strong" fill="var(--color-accent)" sway={false} delay={300} />
          <Heart className="anim-bob absolute -right-1 bottom-12 h-7 w-7 text-brand-deep" />
        </Reveal>
        <Reveal className="order-1 flex flex-col justify-center px-1 pt-4 sm:px-6 lg:order-2" delay={150}>
          <p className="font-script text-[22px] font-bold leading-none text-accent">{editorial.eyebrow}</p>
          <h2 className="mt-3 font-display text-4xl font-semibold leading-[1.05] text-ink sm:text-5xl">{editorial.heading}</h2>
          <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-ink-2">{editorial.body}</p>
          <Button asChild variant="accent" className="btn-sheen mt-7 w-fit">
            <Link href={editorial.button.href}>{editorial.button.label}</Link>
          </Button>
        </Reveal>
      </ScrollScene>
    </section>
  );
}
