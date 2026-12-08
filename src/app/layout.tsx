import type { Metadata, Viewport } from "next";
import { Caveat, Fredoka, Nunito } from "next/font/google";
import "./globals.css";
import { getSiteContent } from "@/lib/content/site-content";
import { siteUrl } from "@/lib/site-url";

// Rounded display face — echoes the Tuana.store wordmark.
const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  display: "swap",
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  display: "swap",
});

// Handwritten accent — only for the "you look WOW!" wall sign.
const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  preload: false,
});

export const viewport: Viewport = { themeColor: "#f8abbd" };

export async function generateMetadata(): Promise<Metadata> {
  const { seo, brand } = (await getSiteContent());
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: seo.title, template: `%s — ${brand.name}` },
    description: seo.description,
    openGraph: { title: seo.title, description: seo.description, siteName: brand.name, type: "website" },
    robots: { index: true, follow: true },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fredoka.variable} ${nunito.variable} ${caveat.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
