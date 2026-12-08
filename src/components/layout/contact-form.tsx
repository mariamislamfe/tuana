import { Clock, Mail, MapPin } from "lucide-react";
import { InstagramIcon, TikTokIcon, WhatsAppIcon, localPhone, socialHandle, whatsappHref } from "@/components/brand/social-icons";
import type { SiteContent } from "@/lib/content/types";

type Way = { href: string; icon: React.ComponentType<{ className?: string }>; title: string; body: string; ltr: boolean; external: boolean };

/**
 * Contact page: the real ways to reach the store. There is no web form, so
 * nothing a customer writes can get lost; every option opens an app the team
 * already answers.
 */
export function ContactForm({ contact, brand }: { contact: SiteContent["contact"]; brand: SiteContent["brand"] }) {
  const ways = [
    brand.whatsapp && {
      href: whatsappHref(brand.whatsapp, "Hi Tuana! 🎀"),
      icon: WhatsAppIcon,
      title: "WhatsApp",
      body: localPhone(brand.whatsapp),
      ltr: true,
      external: true,
    },
    brand.instagram && { href: brand.instagram, icon: InstagramIcon, title: "Instagram", body: socialHandle(brand.instagram), ltr: true, external: true },
    brand.tiktok && { href: brand.tiktok, icon: TikTokIcon, title: "TikTok", body: socialHandle(brand.tiktok), ltr: true, external: true },
    contact.email && { href: `mailto:${contact.email}`, icon: Mail, title: "Email", body: contact.email, ltr: true, external: false },
    brand.address && {
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Tuana store ${brand.address}`)}`,
      icon: MapPin,
      title: "Visit the store",
      body: brand.address,
      ltr: false,
      external: true,
    },
  ].filter(Boolean) as Way[];

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="anim-rise font-display text-4xl text-ink">{contact.heading}</h1>
      <p className="anim-rise mt-3 text-[14.5px] text-ink-2" style={{ "--d": "120ms" } as React.CSSProperties}>
        {contact.intro}
      </p>
      {contact.hours && (
        <p className="anim-rise mt-4 flex items-center gap-2 text-[13.5px] text-ink-2" style={{ "--d": "200ms" } as React.CSSProperties}>
          <Clock className="h-3.5 w-3.5 shrink-0 text-ink-3" /> {contact.hours}
        </p>
      )}

      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {ways.map((w, i) => (
          <li key={w.title} className="anim-rise" style={{ "--d": `${260 + i * 80}ms` } as React.CSSProperties}>
            <a
              href={w.href}
              {...(w.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group flex h-full min-h-16 items-center gap-3.5 rounded-2xl border border-line bg-paper-raised p-4 transition-colors hover:border-accent"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white">
                <w.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-[14px] font-bold text-ink group-hover:text-accent">{w.title}</span>
                <span className="block truncate text-[13.5px] text-ink-2" dir={w.ltr ? "ltr" : "auto"}>
                  {w.body}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
