/**
 * The public address of the store, for links search engines and social
 * previews see (sitemap, robots, Open Graph). Set NEXT_PUBLIC_SITE_URL to the
 * real domain once it's connected; on Vercel it falls back to the project's
 * production domain.
 */
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}
