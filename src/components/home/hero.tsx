import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Sparkle } from "@/components/ui/sparkle";
import { Bow, Heart } from "@/components/brand/ornaments";
import { Wordmark } from "@/components/brand/logo";
import type { SiteContent } from "@/lib/content/types";
import { formatCurrency } from "@/lib/utils";

export interface HeroItem {
  slug: string;
  title: string;
  image: string;
  price: number;
}

/**
 * Where each product sits above the open box: offsets in card widths /
 * heights from the box, and a tilt. The centre card stands highest.
 */
const FAN = [
  { x: "-150%", y: "-66%", r: "-14deg" },
  { x: "-76%", y: "-104%", r: "-6deg" },
  { x: "0%", y: "-120%", r: "2deg" },
  { x: "76%", y: "-102%", r: "7deg" },
  { x: "150%", y: "-64%", r: "14deg" },
];

const v = (vars: Record<string, string | number>) => vars as React.CSSProperties;

/**
 * Every Tuana order leaves the store in a pink box with a bow, so the hero is
 * that box, already open, with the featured products standing up out of it.
 * On load the products pop out once, then they drift gently. A "box of the
 * week" card links straight to a box. Styles: `.hb-*` in globals.css.
 */
export function Hero({
  hero,
  items,
  spotlight,
  categories,
}: {
  hero: SiteContent["home"]["hero"];
  items: HeroItem[];
  spotlight?: HeroItem;
  categories: { slug: string; name: string }[];
}) {
  const cards = items.slice(0, FAN.length);

  return (
    <section className="relative overflow-hidden bg-paper">
      {/* Soft pink wall */}
      <div aria-hidden className="anim-blob absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-brand/30 blur-3xl" />
      <div aria-hidden className="anim-blob absolute -bottom-52 -left-40 h-[480px] w-[480px] rounded-full bg-accent-soft blur-3xl [animation-delay:-7s]" />

      <div className="relative mx-auto grid w-full max-w-[1320px] items-center gap-4 px-4 pb-10 pt-8 sm:px-6 lg:min-h-[min(calc(100svh-100px),780px)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-0 lg:px-10 lg:py-10">
        {/* Copy */}
        <div className="relative z-10 max-w-xl">
          {hero.eyebrow && (
            <p className="anim-rise font-script text-[22px] font-bold leading-none text-accent sm:text-[26px]" style={v({ "--d": "100ms" })}>
              {hero.eyebrow}
            </p>
          )}
          <h1
            className="anim-rise mt-2 text-balance font-display text-[44px] font-semibold leading-[0.95] tracking-[-0.025em] text-ink min-[400px]:text-[50px] sm:text-6xl lg:text-[80px]"
            style={v({ "--d": "200ms" })}
          >
            {hero.headline}
          </h1>
          <p className="anim-rise mt-4 max-w-md text-[15px] leading-relaxed text-ink-2 sm:mt-5 sm:text-[17px]" style={v({ "--d": "350ms" })}>
            {hero.subtext}
          </p>
          <div className="anim-rise mt-6 flex flex-wrap items-center gap-3 sm:mt-7" style={v({ "--d": "500ms" })}>
            <Button asChild size="lg" variant="accent" className="btn-sheen">
              <Link href={hero.primaryCta.href}>{hero.primaryCta.label}</Link>
            </Button>
            {hero.secondaryCta.label && (
              <Button asChild size="lg" variant="outline" className="border-ink/25 bg-white/60">
                <Link href={hero.secondaryCta.href}>{hero.secondaryCta.label}</Link>
              </Button>
            )}
          </div>

          {categories.length > 0 && (
            <nav aria-label="Shop by category" className="anim-rise mt-6 flex flex-wrap items-center gap-2" style={v({ "--d": "600ms" })}>
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/category/${c.slug}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-accent/25 bg-white/70 px-4 text-[14px] font-semibold text-ink-2 transition-colors hover:border-accent hover:text-accent"
                >
                  {c.name}
                </Link>
              ))}
            </nav>
          )}

          {hero.proof && (
            <p className="anim-rise mt-5 flex items-center gap-2 text-[14px] font-semibold text-ink-2" style={v({ "--d": "700ms" })}>
              <Heart className="h-4 w-4 text-accent" /> {hero.proof}
            </p>
          )}
        </div>

        {/* The open box */}
        <div className="relative flex justify-center lg:justify-start">
          <div className="hb-stage relative aspect-[1.05] w-[min(94vw,460px)] lg:w-[min(54vw,76svh,680px)]">
            {/* Round pink platform and floor shadow */}
            <div aria-hidden className="absolute bottom-[2%] left-1/2 h-[86%] w-[86%] -translate-x-1/2 rounded-full bg-gradient-to-b from-brand/10 via-brand/35 to-brand/60" />
            <div aria-hidden className="absolute bottom-[3%] left-1/2 h-[6%] w-[64%] -translate-x-1/2 rounded-[50%] bg-accent/25 blur-md" />

            {/* Inside of the box and the light coming out of it */}
            <div aria-hidden className="absolute bottom-[38.5%] left-[24%] z-[1] h-[7%] w-[52%] rounded-t-[10px] bg-gradient-to-b from-[#d9607f] to-[#ec8aa4]" />
            <div aria-hidden className="hb-glow absolute bottom-[34%] left-1/2 z-[2] h-[36%] w-[64%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#fff7d6,rgba(255,247,214,0))]" />

            {/* Products standing up out of the box */}
            {cards.map((item, i) => (
              <Link
                key={item.slug}
                href={`/product/${item.slug}`}
                className="hb-card group absolute bottom-[14%] left-1/2 z-[3] w-[23%] origin-bottom outline-none"
                style={v({ "--i": i, "--x": FAN[i].x, "--y": FAN[i].y, "--r": FAN[i].r })}
                aria-label={`${item.title}, ${formatCurrency(item.price)}`}
              >
                <span className="hb-bob block">
                  <span className="relative block rounded-[12%/10%] bg-white p-[6%] pb-[5%] shadow-[0_14px_30px_-12px_rgba(174,53,89,0.5)] ring-accent transition-[translate] duration-300 group-hover:-translate-y-2 group-focus-visible:ring-2">
                    <span className="relative block aspect-[4/5] overflow-hidden rounded-[9%/7%] bg-surface">
                      <Image src={item.image} alt="" fill sizes="(min-width: 1024px) 160px, 22vw" className="object-cover" priority={i === 2} />
                    </span>
                    <span className="block truncate pt-[6%] text-center font-script text-[clamp(12px,1.4vw,19px)] font-bold leading-none text-ink">
                      {item.title}
                    </span>
                    <span dir="ltr" className="block pt-[3%] text-center text-[clamp(10px,0.95vw,13px)] font-bold leading-none text-accent">
                      {formatCurrency(item.price)}
                    </span>
                  </span>
                </span>
              </Link>
            ))}

            {/* Front of the box */}
            <div className="absolute bottom-[6%] left-[24%] z-[4] h-[33%] w-[52%] overflow-hidden rounded-b-[16px] rounded-t-[6px] bg-gradient-to-b from-[#f8abbd] to-[#f394ad] shadow-[inset_0_-10px_24px_rgba(209,77,114,0.25),0_18px_40px_-18px_rgba(174,53,89,0.55)]">
              <div aria-hidden className="absolute inset-y-0 left-1/2 w-[14%] -translate-x-1/2 bg-accent shadow-[inset_2px_0_0_rgba(255,255,255,0.25)]" />
              <span className="absolute left-1/2 top-1/2 flex aspect-square w-[34%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[clamp(14px,2vw,26px)] text-brand-deep shadow-md">
                <Wordmark className="translate-y-[0.12em]" animate={false} />
              </span>
            </div>

            {/* The bow, still tied on the front of the box */}
            <div aria-hidden className="absolute bottom-[24.5%] left-1/2 z-[5] w-[28%] -translate-x-1/2">
              <Bow className="w-full text-accent-strong drop-shadow-sm" fill="var(--color-accent)" delay={600} />
            </div>

            {/* Sparkles */}
            <Sparkle className="anim-twinkle absolute bottom-[56%] left-[9%] z-[2] h-[5%] w-[5%] text-brand-deep" style={v({ "--d": "0ms" })} />
            <Sparkle className="anim-twinkle absolute bottom-[90%] left-[30%] z-[2] h-[4%] w-[4%] text-accent" style={v({ "--d": "1200ms" })} />
            <Sparkle className="anim-twinkle absolute bottom-[60%] right-[6%] z-[2] h-[4.5%] w-[4.5%] text-brand-deep" style={v({ "--d": "2200ms" })} />

            {/* The store's wall sign, as a sticker */}
            <span className="anim-pop absolute right-[1%] top-[3%] z-[7] flex aspect-square w-[19%] rotate-12 items-center justify-center rounded-full bg-ink text-center font-script text-[clamp(14px,1.8vw,24px)] font-bold leading-[0.95] text-white shadow-lg" style={v({ "--d": "1100ms" })}>
              you look
              <br />
              WOW!
            </span>

            {/* Box of the week */}
            {spotlight && (
              <Link
                href={`/product/${spotlight.slug}`}
                className="anim-pop group absolute bottom-[1%] left-0 z-[8] hidden w-[min(42%,250px)] items-center gap-3 rounded-2xl bg-white/95 p-2.5 pe-4 shadow-[0_16px_40px_-16px_rgba(174,53,89,0.45)] backdrop-blur sm:flex lg:-left-[4%]"
                style={v({ "--d": "1300ms" })}
              >
                <span className="relative block aspect-square w-14 shrink-0 overflow-hidden rounded-xl bg-surface">
                  <Image src={spotlight.image} alt="" fill sizes="56px" className="object-cover" />
                </span>
                <span className="min-w-0">
                  <span className="block font-script text-[15px] font-bold leading-none text-accent">Box of the week</span>
                  <span className="mt-1 block truncate text-[13.5px] font-semibold text-ink group-hover:text-accent">{spotlight.title}</span>
                  <span dir="ltr" className="block text-[13px] font-bold text-ink-2">{formatCurrency(spotlight.price)}</span>
                </span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
