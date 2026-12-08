import { MapPin } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";
import { Bow, Heart } from "@/components/brand/ornaments";
import { InstagramIcon, TikTokIcon, WhatsAppIcon, localPhone, socialHandle, whatsappHref } from "@/components/brand/social-icons";
import type { SiteContent } from "@/lib/content/types";

/**
 * The store's wall sign ("TUANA 🎀 you look WOW!") writes itself in,
 * next to the ways to reach the shop.
 */
export function VisitStore({ brand }: { brand: SiteContent["brand"] }) {
  const cards = [
    brand.whatsapp && {
      href: whatsappHref(brand.whatsapp, "Hi Tuana! 🎀"),
      icon: WhatsAppIcon,
      title: "Order on WhatsApp",
      body: localPhone(brand.whatsapp),
      ltr: true,
    },
    brand.address && {
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Tuana store ${brand.address}`)}`,
      icon: MapPin,
      title: "Visit the store",
      body: brand.address,
      ltr: false,
    },
    brand.instagram && { href: brand.instagram, icon: InstagramIcon, title: "Instagram", body: socialHandle(brand.instagram), ltr: true },
    brand.tiktok && { href: brand.tiktok, icon: TikTokIcon, title: "TikTok", body: socialHandle(brand.tiktok), ltr: true },
  ].filter(Boolean) as { href: string; icon: React.ComponentType<{ className?: string }>; title: string; body: string; ltr: boolean }[];

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 sm:py-20 lg:px-10">
      <div className="relative overflow-hidden rounded-[32px] bg-brand px-6 py-12 sm:px-12 sm:py-16">
        <div className="relative grid items-center gap-10 lg:grid-cols-2">
          <Reveal className="text-center lg:text-start">
            <p className="font-display text-[44px] font-semibold uppercase leading-none tracking-[0.18em] text-ink sm:text-6xl">Tuana</p>
            <Bow className="mx-auto my-2 h-14 w-20 text-ink lg:mx-0 lg:ms-14" fill="none" delay={200} />
            <p className="write-in font-script text-[64px] font-bold leading-[0.9] text-ink sm:text-[88px]" style={{ "--d": "500ms" } as React.CSSProperties}>
              you look <span className="whitespace-nowrap">WOW!</span>
            </p>
            <Heart className="anim-bob mx-auto mt-3 h-7 w-7 text-white lg:mx-0 lg:ms-40" />
          </Reveal>

          <div className="grid gap-3 sm:grid-cols-2">
            {cards.map((c, i) => (
              <Reveal key={c.title} delay={150 + i * 100}>
                <a
                  href={c.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover-wiggle group flex h-full items-center gap-3.5 rounded-2xl bg-white/85 p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-md"
                >
                  <span className="wiggle-target flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                    <c.icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[14px] font-bold text-ink">{c.title}</span>
                    <span className="block truncate text-[13.5px] text-ink-2" dir={c.ltr ? "ltr" : "auto"}>
                      {c.body}
                    </span>
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
