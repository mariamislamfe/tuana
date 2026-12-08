import { Hero } from "@/components/home/hero";
import { Marquee } from "@/components/home/marquee";
import { ValueProps } from "@/components/home/value-props";
import { CategoryGrid } from "@/components/home/category-grid";
import { ProductSection } from "@/components/home/product-section";
import { EditorialBanner } from "@/components/home/editorial-banner";
import { ReelShowcase } from "@/components/home/reel-showcase";
import { Newsletter } from "@/components/home/newsletter";
import { VisitStore } from "@/components/home/visit-store";
import { Feedback } from "@/components/home/feedback";
import { getSiteContent } from "@/lib/content/site-content";
import { listCategories, bestSellers, newArrivals, featuredProducts } from "@/lib/services/products-service";

export default async function HomePage() {
  const { home, brand } = (await getSiteContent());
  const featuredCategories = (await listCategories()).filter((c) => c.featured);
  // Products standing in the hero box: single products first (a box inside a box reads oddly), boxes fill any gap.
  // The first featured box gets the "Box of the week" card.
  const featured = (await featuredProducts(20)).filter((p) => p.images[0]?.url);
  const toItem = (p: (typeof featured)[number]) => ({ slug: p.slug, title: p.title, image: p.images[0].url, price: p.price });
  const isBox = (p: (typeof featured)[number]) => p.categoryIds.includes("cat-boxes");
  const heroItems = [...featured.filter((p) => !isBox(p)), ...featured.filter(isBox)].slice(0, 5).map(toItem);
  const spotlightBox = featured.find(isBox);

  return (
    <>
      <Hero
        hero={home.hero}
        items={heroItems}
        spotlight={spotlightBox && toItem(spotlightBox)}
        categories={featuredCategories.map((c) => ({ slug: c.slug, name: c.name }))}
      />
      <Marquee items={home.marquee.items} />
      <ValueProps items={home.valueProps} />
      <CategoryGrid categories={featuredCategories} eyebrow={home.categories.eyebrow} heading={home.categories.heading} />
      <ProductSection eyebrow={home.bestSellers.eyebrow} title={home.bestSellers.heading} products={(await bestSellers(8))} viewAllHref="/shop?tag=bestseller" />
      <EditorialBanner editorial={home.editorial} />
      <ReelShowcase reel={home.reel} />
      <Feedback feedback={home.feedback} />
      <ProductSection eyebrow={home.newArrivals.eyebrow} title={home.newArrivals.heading} products={(await newArrivals(8))} viewAllHref="/shop?tag=new" />
      <VisitStore brand={brand} />
      <Newsletter newsletter={home.newsletter} brand={brand} />
    </>
  );
}
