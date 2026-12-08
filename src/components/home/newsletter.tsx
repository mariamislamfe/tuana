import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/ui/reveal";
import { Sparkle } from "@/components/ui/sparkle";
import { Bow, RisingHearts } from "@/components/brand/ornaments";
import { InstagramIcon, TikTokIcon } from "@/components/brand/social-icons";
import type { SiteContent } from "@/lib/content/types";

/**
 * "Join the girls": points to Instagram and TikTok, where new drops are
 * posted first. (There's no email list behind it, so it doesn't ask for one.)
 */
export function Newsletter({ newsletter, brand }: { newsletter: SiteContent["home"]["newsletter"]; brand: SiteContent["brand"] }) {
  if (!brand.instagram && !brand.tiktok) return null;

  return (
    <section className="relative overflow-hidden border-t border-line bg-ink">
      <RisingHearts count={12} className="text-brand/45" />
      <Sparkle className="absolute left-[10%] top-10 h-6 w-6 text-brand/60" />
      <Sparkle className="absolute bottom-12 right-[12%] h-8 w-8 text-brand/50" delay={1200} />
      <Reveal className="relative mx-auto max-w-[1440px] px-4 py-16 text-center sm:px-6 sm:py-20 lg:px-10">
        <Bow className="mx-auto mb-3 h-12 w-16 text-brand" fill="color-mix(in srgb, var(--color-brand) 25%, transparent)" />
        <p className="font-script text-[24px] font-bold leading-none text-brand">{newsletter.eyebrow}</p>
        <h2 className="mx-auto mt-3 max-w-lg font-display text-4xl font-semibold text-paper sm:text-5xl">{newsletter.heading}</h2>
        <p className="mx-auto mt-3 max-w-sm text-[14.5px] text-paper/70">{newsletter.body}</p>
        <div className="mx-auto mt-7 flex max-w-md flex-col justify-center gap-2.5 sm:flex-row">
          {brand.instagram && (
            <Button asChild variant="accent" className="btn-sheen">
              <a href={brand.instagram} target="_blank" rel="noopener noreferrer">
                <InstagramIcon className="h-4 w-4" /> {newsletter.buttonLabel || "Follow on Instagram"}
              </a>
            </Button>
          )}
          {brand.tiktok && (
            <Button asChild variant="outline" className="border-paper/30 bg-transparent text-paper hover:bg-paper/10 hover:text-paper">
              <a href={brand.tiktok} target="_blank" rel="noopener noreferrer">
                <TikTokIcon className="h-4 w-4" /> Follow on TikTok
              </a>
            </Button>
          )}
        </div>
      </Reveal>
    </section>
  );
}
