import type { Category } from "@/lib/types";
import { img, IMG } from "./images";

/** Tuana's real catalog sections (from the shop's Instagram highlights). Editable in the dashboard. */
export const seedCategories = (): Category[] => [
  { id: "cat-boxes", slug: "boxes", name: "Beauty Boxes", group: "Shop", description: "Our famous Tuana boxes — a full makeup (or perfume) haul packed in one pink box. Limited quantities, restocked often.", imageUrl: img(IMG.pinkSatinBow, 900, 900), featured: true },
  { id: "cat-makeup", slug: "makeup", name: "Makeup", group: "Shop", description: "Blush, highlighter, compact powder, brows and lips — the Barbie-pink looks you see on our page.", imageUrl: img(IMG.lipGlossSwatches, 900, 900), featured: true },
  { id: "cat-skincare", slug: "skincare", name: "Skincare", group: "Shop", description: "Micellar waters and makeup removers that take it all off gently.", imageUrl: img(IMG.skincareBottlesPink, 900, 900), featured: true },
];

export interface CategoryInput {
  name: string;
  group: string;
  description: string;
  imageUrl: string;
  featured: boolean;
}
