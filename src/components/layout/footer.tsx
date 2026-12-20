import Link from "next/link";
import { MapPin } from "lucide-react";
import type { Category } from "@/lib/types";
import type { SiteContent } from "@/lib/content/types";
import { LogoBadge } from "@/components/brand/logo";
import { InstagramIcon, TikTokIcon, WhatsAppIcon, localPhone, whatsappHref } from "@/components/brand/social-icons";

export function Footer({ brand, footer, categories }: { brand: SiteContent["brand"]; footer: SiteContent["footer"]; categories: Category[] }) {
  const socials = [
    brand.instagram && { href: brand.instagram, label: "Instagram", icon: InstagramIcon },
    brand.tiktok && { href: brand.tiktok, label: "TikTok", icon: TikTokIcon },
    brand.whatsapp && { href: whatsappHref(brand.whatsapp), label: "WhatsApp", icon: WhatsAppIcon },
  ].filter(Boolean) as { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[];

  return (
    <footer className="bg-surface">
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-4 lg:grid-cols-5">
          <div className="col-span-2 lg:col-span-2">
            {brand.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={brand.logo} alt={brand.name} className="h-28 w-auto rounded-full" />
            ) : (
              <LogoBadge className="w-28 text-[34px] shadow-md" label={brand.name} />
            )}
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-ink-2">{footer.description}</p>

            {brand.address && (
              <p className="mt-4 flex items-start gap-2 text-[13.5px] text-ink-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span dir="auto">{brand.address}</span>
              </p>
            )}
            {brand.whatsapp && (
              <a href={whatsappHref(brand.whatsapp)} target="_blank" rel="noopener noreferrer" className="mt-2 flex items-center gap-2 text-[13.5px] font-semibold text-ink hover:text-accent">
                <WhatsAppIcon className="h-4 w-4 text-accent" />
                <span dir="ltr">{localPhone(brand.whatsapp)}</span>
              </a>
            )}

            {socials.length > 0 && (
              <div className="mt-5 flex gap-2">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-accent shadow-sm transition-all duration-300 hover:-translate-y-1 hover:bg-accent hover:text-white"
                  >
                    <s.icon className="h-5 w-5" />
                  </a>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="mb-1 text-[11.5px] font-bold uppercase tracking-wider text-accent-strong">Shop</p>
            <ul className="flex flex-col text-[14px] text-ink-2">
              {categories.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link href={`/category/${c.slug}`} className="inline-flex min-h-11 items-center transition-colors hover:text-accent">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-1 text-[11.5px] font-bold uppercase tracking-wider text-accent-strong">Help</p>
            <ul className="flex flex-col text-[14px] text-ink-2">
              <li><Link href="/shipping" className="inline-flex min-h-11 items-center transition-colors hover:text-accent">Shipping</Link></li>
              <li><Link href="/returns" className="inline-flex min-h-11 items-center transition-colors hover:text-accent">Returns</Link></li>
              <li>
                {brand.whatsapp ? (
                  <a href={whatsappHref(brand.whatsapp, "Hi Tuana! I'd like to check on my order: ")} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center transition-colors hover:text-accent">
                    Track an order
                  </a>
                ) : (
                  <Link href="/contact" className="inline-flex min-h-11 items-center transition-colors hover:text-accent">Track an order</Link>
                )}
              </li>
              <li><Link href="/contact" className="inline-flex min-h-11 items-center transition-colors hover:text-accent">Contact us</Link></li>
            </ul>
          </div>

          <div>
            <p className="mb-1 text-[11.5px] font-bold uppercase tracking-wider text-accent-strong">Tuana</p>
            <ul className="flex flex-col text-[14px] text-ink-2">
              <li><Link href="/about" className="inline-flex min-h-11 items-center transition-colors hover:text-accent">About</Link></li>
              <li><Link href="/shop" className="inline-flex min-h-11 items-center transition-colors hover:text-accent">Shop all</Link></li>
              <li><Link href="/account" className="inline-flex min-h-11 items-center transition-colors hover:text-accent">My account</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-1 border-t border-line-strong/60 pt-6 text-[12.5px] text-ink-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex flex-col sm:flex-row sm:items-center">
            <span>&copy; {new Date().getFullYear()} {footer.companyName}. All rights reserved.</span>
            <span className="mx-2 hidden sm:inline" aria-hidden>·</span>
            {/* Kept on one line (own line on phones) so the credit never splits. */}
            <span dir="ltr" className="whitespace-nowrap">
              Made by{" "}
              <a href="https://www.instagram.com/websity.eg/" target="_blank" rel="noopener noreferrer" className="-my-3 inline-block py-3 font-semibold text-ink-2 hover:text-accent">
                Websity
              </a>
            </span>
          </p>
          <div className="flex gap-5">
            <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-ink">Privacy</Link>
            <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-ink">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
