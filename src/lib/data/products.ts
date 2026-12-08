import type { Product, ProductImage, ProductVariant, ProductOption } from "@/lib/types";
import { slugify } from "@/lib/utils";

/**
 * Tuana's starting catalog, taken from the products shown in the shop's
 * Instagram highlights (BOX and 💖🎀). Photos are cropped from those stories
 * into `public/products/`. Everything here is a starting point the owners edit
 * from the dashboard.
 *
 * Prices: the 1000 / 2000 EGP boxes are the prices posted on Instagram.
 * Every product with `estimated: true` had no posted price — its price is a
 * placeholder to confirm in the dashboard.
 *
 * No reviews are seeded: real customers write them.
 */

const DAY = 1000 * 60 * 60 * 24;
const now = new Date("2026-12-08T12:00:00Z").getTime();
const daysAgo = (n: number) => new Date(now - n * DAY).toISOString();

interface RawProduct {
  title: string;
  brand: string;
  category: "boxes" | "makeup" | "skincare";
  short: string;
  description: string;
  bullets: string[];
  price: number;
  /** No price was posted for this product; `price` is a placeholder. */
  estimated?: boolean;
  /** Files in public/products/ (without extension), first is the main photo. */
  photos: string[];
  options?: ProductOption[];
  inventory?: number;
  flags?: { featured?: boolean; bestSeller?: boolean; newArrival?: boolean };
  createdDaysAgo: number;
}

const RAW: RawProduct[] = [
  // ── Beauty Boxes ────────────────────────────────────────────
  {
    title: "Tuana Makeup Box — 1000",
    brand: "Tuana",
    category: "boxes",
    short: "A full makeup haul in one pink box: eyeshadow, brushes, powder, glosses and a body mist.",
    description: "Our best-selling 1000 EGP box, packed with an eyeshadow palette, a brush set, setting powder, lip glosses and a body mist. Only a few left from this batch — order on WhatsApp or here before it's gone.",
    bullets: ["Eyeshadow palette", "Makeup brush set", "Setting powder", "Lip glosses + body mist", "Few boxes left"],
    price: 1000,
    photos: ["box-makeup-1000-1"],
    inventory: 5,
    flags: { featured: true, bestSeller: true },
    createdDaysAgo: 40,
  },
  {
    title: "Perfume Box",
    brand: "Tuana",
    category: "boxes",
    short: "Five women's perfumes in one box — plus a men's perfume as a gift.",
    description: "Five feminine fragrances to switch between every day, and a men's perfume gift inside the box for him. A perfect present (for yourself too).",
    bullets: ["5 women's perfumes", "Free men's perfume gift", "Gift-ready box"],
    price: 1000,
    photos: ["box-perfume-1"],
    inventory: 10,
    flags: { featured: true, bestSeller: true },
    createdDaysAgo: 45,
  },
  {
    title: "Premium Makeup Box — 2000",
    brand: "Tuana",
    category: "boxes",
    short: "The big one: brushes, a nude palette, mascara, foundation and more.",
    description: "Our premium box with everything for a full glam: a professional brush set, a nude eyeshadow palette, mascara, foundation, lip products and extras.",
    bullets: ["Professional brush set", "Nude eyeshadow palette", "Mascara + foundation", "Lip products + extras"],
    price: 2000,
    photos: ["box-premium-2000-1"],
    inventory: 6,
    flags: { featured: true },
    createdDaysAgo: 35,
  },
  {
    title: "Everyday Makeup Box — 1000",
    brand: "Tuana",
    category: "boxes",
    short: "BB cream, powder, blushes, brushes and sponges — your daily base in one box.",
    description: "Everything for an easy everyday face: BB cream, powder, blushes, brushes and blending sponges.",
    bullets: ["BB cream + powder", "Blushes", "Brushes + sponges"],
    price: 1000,
    photos: ["box-everyday-1000-1"],
    inventory: 8,
    createdDaysAgo: 30,
  },
  {
    title: "Sephora & Kiko Box",
    brand: "Tuana",
    category: "boxes",
    short: "A box of Sephora and Kiko favourites with palettes and face products.",
    description: "A mix of Sephora and Kiko picks — eyeshadow and blush palettes, face and lip products — packed in our pink box.",
    bullets: ["Sephora + Kiko picks", "Eyeshadow & blush palettes", "Face and lip products"],
    price: 1500,
    estimated: true,
    photos: ["box-sephora-kiko-1"],
    inventory: 6,
    createdDaysAgo: 42,
  },
  {
    title: "Huda Brush Box",
    brand: "Tuana",
    category: "boxes",
    short: "Huda brush set, Ruby Rose palette, Sephora, Sheglam, Rhode and glosses.",
    description: "A loaded box with a Huda brush set, the Ruby Rose Beauty Girl palette, Sephora, Sheglam and Rhode picks, and lip glosses. Only 4 boxes left from this batch.",
    bullets: ["Huda brush set", "Ruby Rose Beauty Girl palette", "Sephora, Sheglam & Rhode picks", "Lip glosses"],
    price: 1500,
    estimated: true,
    photos: ["box-huda-brush-1"],
    inventory: 4,
    flags: { featured: true },
    createdDaysAgo: 38,
  },
  {
    title: "Daily Makeup Box",
    brand: "Tuana",
    category: "boxes",
    short: "The cutest, most budget-friendly box of 2026 — everything for daily makeup.",
    description: "Everything you need for your everyday makeup in one cute, budget-friendly box.",
    bullets: ["Everything for daily makeup", "Budget-friendly", "Gift-ready"],
    price: 750,
    estimated: true,
    photos: ["box-daily-1"],
    inventory: 10,
    flags: { bestSeller: true },
    createdDaysAgo: 28,
  },
  {
    title: "Express Makeup Box",
    brand: "Tuana",
    category: "boxes",
    short: "A ready-to-ship box — prepared and shipped in under 12 hours.",
    description: "A ready-packed makeup box with Sheglam, Diamond and more, shipped in under 12 hours — the fastest order in Egypt.",
    bullets: ["Ships in under 12 hours", "Sheglam, Diamond & more", "Ready-packed"],
    price: 1000,
    estimated: true,
    photos: ["box-express-1"],
    inventory: 8,
    createdDaysAgo: 26,
  },
  {
    title: "Glam Mix Box",
    brand: "Tuana",
    category: "boxes",
    short: "Might Cinema BB, Sephora, Sheglam, Kiko and a highlighter in one box.",
    description: "A mixed glam box with Might Cinema BB cream, Sephora, Sheglam and Kiko picks, and a highlighter.",
    bullets: ["Might Cinema BB cream", "Sephora, Sheglam & Kiko picks", "Highlighter"],
    price: 1200,
    estimated: true,
    photos: ["box-mix-1"],
    inventory: 6,
    createdDaysAgo: 33,
  },

  // ── Makeup ──────────────────────────────────────────────────
  {
    title: "Hadeel Barbie Blush",
    brand: "Hadeel Natural",
    category: "makeup",
    short: "Your everyday favourite shade of pink, in the Barbie edition compact.",
    description: "The pink you'll want to wear every day — a soft, feminine flush that finishes every look. Available now in very limited quantities.",
    bullets: ["Everyday pink shade", "Barbie edition packaging", "Limited quantities"],
    price: 300,
    estimated: true,
    photos: ["hadeel-barbie-blush-1", "hadeel-barbie-look-2"],
    inventory: 12,
    flags: { featured: true, newArrival: true },
    createdDaysAgo: 20,
  },
  {
    title: "Hadeel Baby Pink Creamy Blush",
    brand: "Hadeel Natural",
    category: "makeup",
    short: "A creamy baby-pink blush that melts into skin.",
    description: "Creamy, blendable baby-pink blush for a fresh, natural flush. Tap on with fingers or a brush.",
    bullets: ["Shade: Baby Pink", "Creamy texture", "Blends with fingers or brush"],
    price: 250,
    estimated: true,
    photos: ["hadeel-baby-pink-blush-1", "rhode-lip-tint-2"],
    inventory: 15,
    flags: { featured: true, bestSeller: true },
    createdDaysAgo: 25,
  },
  {
    title: "Hadeel High Blusher",
    brand: "Hadeel Natural",
    category: "makeup",
    short: "Blush and highlight in one — available in 6 shades, including Baby Pink.",
    description: "Hadeel's High Blusher gives colour and glow in one step. All 6 shades are available now in limited quantities — tell us your shade when you order.",
    bullets: ["Blush + highlight in one", "6 shades incl. Baby Pink", "Limited quantities"],
    price: 280,
    estimated: true,
    photos: ["hadeel-high-blusher-1", "hadeel-high-blush-baby-pink-1", "hadeel-high-blush-baby-pink-2"],
    inventory: 18,
    flags: { bestSeller: true },
    createdDaysAgo: 28,
  },
  {
    title: "Hadeel Natural Highlighter",
    brand: "Hadeel Natural",
    category: "makeup",
    short: "A buttery highlighter for a glass-skin glow, in 7 shades.",
    description: "Hadeel Natural's highlighter in 7 shades, from soft pearl to rosy and champagne glows.",
    bullets: ["7 shades", "Buildable glow", "Pressed powder compact"],
    price: 300,
    estimated: true,
    photos: ["hadeel-highlighter-1", "hadeel-highlighter-2", "hadeel-highlighter-3"],
    options: [{ name: "Shade", values: ["Pearl", "Silver Rose", "Shampagne", "Valentino"] }],
    inventory: 10,
    flags: { featured: true },
    createdDaysAgo: 28,
  },
  {
    title: "Hadeel Compact Powder",
    brand: "Hadeel Natural",
    category: "makeup",
    short: "A compact powder for highlighting and setting — Banana, Pink or Vanilla.",
    description: "Hadeel's compact powder for highlighting and setting your base. Choose Banana to brighten, Pink for a soft rosy finish, or Vanilla for a clean, light set.",
    bullets: ["For highlighting & setting", "3 shades: Banana, Pink, Vanilla", "Compact with mirror box"],
    price: 250,
    estimated: true,
    photos: ["hadeel-compact-powder-1", "hadeel-compact-powder-2", "hadeel-compact-powder-3"],
    options: [{ name: "Shade", values: ["Banana", "Pink", "Vanilla"] }],
    inventory: 10,
    createdDaysAgo: 24,
  },
  {
    title: "Hadeel Contour, Bronzer & Blush",
    brand: "Hadeel Natural",
    category: "makeup",
    short: "One compact to contour, bronze and blush — the bronzy skin + Barbie cheeks combo.",
    description: "A 3-in-1 compact to contour, bronze and add warmth. Pair it with Barbie Blush for the perfect makeup combo: bronzy skin and pink cheeks.",
    bullets: ["Contour + bronzer + blush", "Pairs with Barbie Blush", "Compact size"],
    price: 300,
    estimated: true,
    photos: ["hadeel-contour-bronzer-1"],
    inventory: 12,
    createdDaysAgo: 27,
  },
  {
    title: "Barbie Look Set",
    brand: "Hadeel Natural",
    category: "makeup",
    short: "The trendy Barbie look: highlighter, blushes and lip in one set.",
    description: "Everything for the trending Barbie look — compact highlighter, Hadeel blush, Barbie Blush, High Blush and a lip product. All available now.",
    bullets: ["Compact highlighter", "Hadeel blush + Barbie Blush", "High Blush", "Lip product"],
    price: 1100,
    estimated: true,
    photos: ["hadeel-barbie-look-1"],
    inventory: 6,
    flags: { featured: true, newArrival: true },
    createdDaysAgo: 21,
  },
  {
    title: "Hadeel I-Wax Brow Wax",
    brand: "Hadeel Natural",
    category: "makeup",
    short: "Brow lamination at home: lifted, fuller brows with the wax and brush.",
    description: "An alternative to brow lamination, micro-building and lifting sessions. A vitamin E-enriched gel that holds for 24 hours without white residue, keeps brows soft and helps them look fuller. Licensed by the Egyptian Ministry of Health.",
    bullets: ["20g + eyebrow brush", "Lamination & lifting effect", "Vitamin E gel, 24h hold", "No white residue"],
    price: 350,
    estimated: true,
    photos: ["hadeel-iwax-1", "hadeel-iwax-2"],
    inventory: 14,
    flags: { bestSeller: true, newArrival: true },
    createdDaysAgo: 20,
  },
  {
    title: "Might Cinema Extreme Highlight",
    brand: "Might Cinema",
    category: "makeup",
    short: "A 4-colour baked highlighter for an extreme glow.",
    description: "Might Cinema's Extreme Highlight — four blended colours in one compact for a high-shine glow.",
    bullets: ["4 colours in one", "High-shine glow", "Compact with mirror"],
    price: 250,
    estimated: true,
    photos: ["might-cinema-highlight-1"],
    inventory: 10,
    createdDaysAgo: 29,
  },
  {
    title: "Ruby Rose Eyebrow Kit",
    brand: "Ruby Rose",
    category: "makeup",
    short: "A brow powder kit to fill, shape and define.",
    description: "Ruby Rose eyebrow powder kit with shades to fill, shape and define natural-looking brows.",
    bullets: ["Brow powder shades", "Fill, shape & define", "Compact kit"],
    price: 200,
    estimated: true,
    photos: ["ruby-rose-brow-kit-1"],
    inventory: 10,
    createdDaysAgo: 29,
  },
  {
    title: "Diamond Professional Blusher — 6 Colours",
    brand: "Diamond",
    category: "makeup",
    short: "A 6-colour blush palette from soft pink to peach.",
    description: "Diamond's professional blusher palette with six wearable shades, from soft pink to warm peach.",
    bullets: ["6 blush shades", "Pink to peach tones", "Palette with mirror"],
    price: 220,
    estimated: true,
    photos: ["diamond-blusher-1"],
    inventory: 10,
    createdDaysAgo: 25,
  },
  {
    title: "Pro Eyeshadow & Face Palette",
    brand: "Tuana Picks",
    category: "makeup",
    short: "A big palette with mattes, shimmers, blush and highlight.",
    description: "One palette for the whole face — rows of matte and shimmer eyeshadows plus blush and highlight shades.",
    bullets: ["Matte + shimmer eyeshadows", "Blush + highlight", "Travel-friendly"],
    price: 450,
    estimated: true,
    photos: ["pro-palette-1"],
    inventory: 8,
    createdDaysAgo: 25,
  },
  {
    title: "Paisley Volume Mascara",
    brand: "Tuana Picks",
    category: "makeup",
    short: "Volumizing mascara in a pretty teal paisley tube.",
    description: "A volumizing mascara for lifted, defined lashes, in a teal paisley tube.",
    bullets: ["Volume + length", "Teal paisley tube"],
    price: 150,
    estimated: true,
    photos: ["paisley-mascara-1"],
    inventory: 15,
    createdDaysAgo: 27,
  },
  {
    title: "Rhode Peptide Lip Tint",
    brand: "Rhode",
    category: "makeup",
    short: "The viral pink lip tint for glossy, juicy lips.",
    description: "Rhode's peptide lip tint — a sheer wash of pink with a glossy, cushiony finish.",
    bullets: ["Sheer pink tint", "Glossy finish", "Squeeze tube"],
    price: 650,
    estimated: true,
    photos: ["rhode-lip-tint-1"],
    inventory: 8,
    flags: { newArrival: true },
    createdDaysAgo: 22,
  },
  {
    title: "KIKO Milano Lip Gloss",
    brand: "KIKO Milano",
    category: "makeup",
    short: "A shiny nude lip gloss for juicy, everyday lips.",
    description: "A KIKO Milano lip gloss in a wearable nude for shiny, juicy lips every day.",
    bullets: ["Nude shade", "High shine", "Doe-foot applicator"],
    price: 450,
    estimated: true,
    photos: ["kiko-lip-gloss-1"],
    inventory: 10,
    createdDaysAgo: 27,
  },

  // ── Skincare ────────────────────────────────────────────────
  {
    title: "Hadeel Micellar Cleansing Water",
    brand: "Hadeel Natural",
    category: "skincare",
    short: "Double-active micellar water in three formulas for every skin type.",
    description: "Hadeel's Double Active micellar cleansing water removes makeup and cleanses in one step. Pink with hyaluronic acid for hydration, white with 2% salicylic acid for oily and acne-prone skin, or black with argan oil and vitamin E for nourishment.",
    bullets: ["Hyaluronic Acid (pink) — hydrating", "2% Salicylic Acid (white) — oily skin", "Argan Oil & Vitamin E (black) — nourishing", "220ml"],
    price: 280,
    estimated: true,
    photos: ["hadeel-micellar-1", "hadeel-micellar-2", "hadeel-demaquillage-1", "hadeel-demaquillage-2"],
    options: [{ name: "Formula", values: ["Hyaluronic Acid", "2% Salicylic Acid", "Argan Oil & Vitamin E"] }],
    inventory: 12,
    flags: { featured: true, bestSeller: true },
    createdDaysAgo: 26,
  },
  {
    title: "Hadeel Collagen Makeup Remover",
    brand: "Hadeel Natural",
    category: "skincare",
    short: "A collagen makeup remover that cleans deeply while caring for your skin.",
    description: "Hadeel's makeup remover with collagen gently lifts makeup and impurities while helping skin stay soft and firm.",
    bullets: ["With collagen", "Removes makeup & impurities", "Gentle on skin"],
    price: 250,
    estimated: true,
    photos: ["hadeel-collagen-remover-1"],
    inventory: 12,
    createdDaysAgo: 28,
  },
];

function buildVariants(productId: string, price: number, options: ProductOption[] | undefined, inventory: number): ProductVariant[] {
  if (!options || options.length === 0) {
    return [{ id: `${productId}-default`, sku: `${productId.toUpperCase()}-DEF`, title: "Default", optionValues: {}, price, inventory }];
  }

  let combos: Record<string, string>[] = [{}];
  for (const opt of options) {
    const next: Record<string, string>[] = [];
    for (const combo of combos) for (const value of opt.values) next.push({ ...combo, [opt.name]: value });
    combos = next;
  }

  const each = Math.max(1, Math.round(inventory / combos.length));
  return combos.map((combo, i) => ({
    id: `${productId}-v${i + 1}`,
    sku: `${productId.toUpperCase()}-${i + 1}`,
    title: Object.values(combo).join(" / "),
    optionValues: combo,
    price,
    inventory: each,
  }));
}

function buildImages(productId: string, title: string, photos: string[]): ProductImage[] {
  return photos.map((p, i) => ({ id: `${productId}-img-${i + 1}`, url: `/products/${p}.webp`, alt: title }));
}

/** Titles whose price was not posted on Instagram — shown to the owner to confirm. */
export const ESTIMATED_PRICE_TITLES = RAW.filter((r) => r.estimated).map((r) => r.title);

export function seedProducts(): Product[] {
  return RAW.map((raw, index) => {
    const id = `tuana-${index + 1}`;
    const variants = buildVariants(id, raw.price, raw.options, raw.inventory ?? 10);

    return {
      id,
      slug: slugify(raw.title),
      title: raw.title,
      brand: raw.brand,
      categoryIds: [`cat-${raw.category}`],
      shortDescription: raw.short,
      description: raw.description,
      bullets: raw.bullets,
      images: buildImages(id, raw.title, raw.photos),
      options: raw.options ?? [],
      variants,
      price: raw.price,
      currency: "EGP",
      rating: 0,
      reviewCount: 0,
      reviews: [],
      tags: [raw.category, raw.brand.toLowerCase(), ...(raw.estimated ? ["price-to-confirm"] : []), ...(raw.flags?.bestSeller ? ["bestseller"] : [])],
      status: "active",
      featured: raw.flags?.featured ?? false,
      bestSeller: raw.flags?.bestSeller ?? false,
      newArrival: raw.flags?.newArrival ?? false,
      totalInventory: variants.reduce((sum, v) => sum + v.inventory, 0),
      source: { supplier: "internal", syncStatus: "not_synced" },
      shipping: { freeShipping: false, estimatedDaysMin: 1, estimatedDaysMax: 4 },
      createdAt: daysAgo(raw.createdDaysAgo),
      updatedAt: daysAgo(Math.min(raw.createdDaysAgo, 4)),
    } satisfies Product;
  });
}

export interface ProductInput {
  title: string;
  brand: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  inventory: number;
  imageUrl: string;
  extraImageUrls?: string[];
  status: Product["status"];
  featured?: boolean;
  bestSeller?: boolean;
  newArrival?: boolean;
}
