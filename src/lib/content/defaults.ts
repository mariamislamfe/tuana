import { img, IMG } from "@/lib/data/images";
import type { SiteContent } from "./types";

export function defaultContent(): SiteContent {
  return {
    brand: {
      name: "Tuana",
      tagline: "All things girls love",
      logo: "",
      mark: "",
      instagram: "https://www.instagram.com/tuana.egystore/",
      tiktok: "https://www.tiktok.com/@tuana.egystore",
      whatsapp: "201551484645",
      address: "قويسنا - شارع شبين بجوار ستوديو الشرق",
    },
    announcement: {
      enabled: true,
      text: "New drops every week  ·  Free shipping over EGP 3,000  ·  Code WELCOME10 = 10% off",
      href: "/shop?tag=new",
    },
    nav: {
      categoriesLabel: "Categories",
      links: [
        { label: "Shop", href: "/shop" },
        { label: "New Arrivals", href: "/shop?tag=new" },
        { label: "Best Sellers", href: "/shop?tag=bestseller" },
      ],
    },
    home: {
      hero: {
        eyebrow: "Packed with love in Quweisna",
        headline: "All things girls love.",
        subtext:
          "Your favorite finds, all in one pink place — makeup, skincare, perfume and the cute little extras, packed in a box with a bow.",
        image: "/products/hadeel-barbie-blush-1.webp",
        video: "",
        slides: [{ image: "/products/box-makeup-1000-1.webp" }, { image: "/products/hadeel-micellar-1.webp" }],
        primaryCta: { label: "Shop the store", href: "/shop" },
        secondaryCta: { label: "New in", href: "/shop?tag=new" },
        proof: "Loved by 85K+ girls on TikTok",
      },
      reel: {
        enabled: true,
        eyebrow: "Straight from our TikTok",
        heading: "Unbox the pink.",
        body: "Hauls, unboxings and first swatches from inside the store. Come for the boxes, stay for the bows.",
        video: "/videos/reel-demo.mp4",
        poster: "",
        button: { label: "Follow on TikTok", href: "https://www.tiktok.com/@tuana.egystore" },
      },
      marquee: {
        items: [
          { text: "All things girls love" },
          { text: "New drops every week" },
          { text: "Packed in pink, tied with a bow" },
          { text: "Free shipping over EGP 3,000" },
          { text: "Visit us in Quweisna" },
        ],
      },
      valueProps: [
        { title: "Delivery across Egypt", body: "Free shipping on orders over EGP 3,000." },
        { title: "Order on WhatsApp", body: "Message us and we'll sort it for you." },
        { title: "Gift-ready boxes", body: "Every order packed in pink, with a bow." },
      ],
      categories: { eyebrow: "Shop by category", heading: "Pick your pink." },
      bestSellers: { eyebrow: "Girls' favorites", heading: "Best Sellers" },
      editorial: {
        eyebrow: "The Tuana box",
        heading: "Packed in pink, tied with a bow.",
        body: "Whether it's a treat for you or a surprise for your best friend, every order leaves the store in our pink box — so it feels like a gift the second it arrives.",
        image: "https://ahnncxaalmjkhissbudl.supabase.co/storage/v1/object/public/media/boxes/box-2000-beauty-queen-mxvyi4v4.webp",
        button: { label: "Shop the boxes", href: "/category/boxes" },
      },
      newArrivals: { eyebrow: "Just landed", heading: "New in store" },
      feedback: {
        enabled: true,
        eyebrow: "Straight from our DMs",
        heading: "The girls love their boxes.",
        body: "Real messages from girls who ordered from Tuana.",
        items: [],
        button: { label: "More feedback on Instagram", href: "https://www.instagram.com/tuana.egystore/" },
      },
      newsletter: {
        eyebrow: "Join the girls",
        heading: "See the new drops first.",
        body: "New arrivals, restocks and little pink surprises land on our Instagram and TikTok before anywhere else.",
        buttonLabel: "Follow on Instagram",
        successTitle: "",
        successBody: "",
      },
    },
    footer: {
      description: "All things girls love — makeup, skincare, perfume and the cute little extras. Visit us in Quweisna or order on WhatsApp.",
      companyName: "Tuana Store",
    },
    productPage: {
      shippingNote: "We'll message you as soon as your order leaves the store.",
      returnsNote:
        "Check your order when it arrives. If something is damaged or not what you ordered, message us on WhatsApp within 48 hours and we'll sort it out. Opened makeup and skincare can't be returned for hygiene reasons.",
      shippingLine: "Delivered across Egypt in 2–5 days.",
      returnsLine: "25% deposit by wallet or InstaPay, the rest cash on delivery.",
    },
    about: {
      eyebrow: "Our story",
      heading: "A little pink store for all things girls love.",
      paragraphs: [
        {
          text: "Tuana is the pink store in Quweisna where makeup, skincare, perfume and all the cute little extras live under one roof — your favorite finds, all in one place.",
        },
        {
          text: "Come by to swatch, browse the shelves and leave with a pink box tied with a bow — or order online and we'll bring it to you anywhere in Egypt.",
        },
        {
          text: "Questions about a shade, a product or your order? Message us on WhatsApp — a real person on our team will answer.",
        },
      ],
      image: img(IMG.roseGoldMakeup, 1600, 900),
    },
    shipping: {
      heading: "Shipping",
      items: [
        { q: "Where do you deliver?", a: "Anywhere in Egypt. You can also pick up from the store in Quweisna." },
        { q: "How long does delivery take?", a: "Usually 2–5 days depending on your governorate. We'll message you when your order is on its way." },
        { q: "Is shipping free?", a: "Orders over EGP 3,000 ship free. Below that, you pay Bosta's delivery price for your governorate (from about EGP 117 in Cairo and Giza). You see it at checkout before you pay." },
        { q: "How do I pay?", a: "You send a 25% deposit by mobile wallet (Vodafone Cash and others) or InstaPay when you order, to the number shown at checkout. We ship as soon as it arrives, and you pay the rest in cash to the courier." },
        { q: "How do I track my order?", a: "Message us on WhatsApp with your order number and we'll tell you where it is." },
      ],
    },
    returns: {
      heading: "Returns",
      items: [
        { q: "Something arrived damaged or wrong. What now?", a: "Message us on WhatsApp within 48 hours of delivery with your order number and a photo, and we'll replace it or refund you." },
        { q: "Can I return something I changed my mind about?", a: "Unopened items in their original packaging can be returned within 14 days of delivery. Message us on WhatsApp to arrange it." },
        { q: "Can I return opened makeup or skincare?", a: "No — for hygiene reasons, opened or used makeup, skincare and perfume can't be returned unless they arrived damaged." },
        { q: "How do refunds work?", a: "We refund by Vodafone Cash, InstaPay or in the store once we receive the item back. If we can't ship your order, we refund your deposit in full." },
      ],
    },
    contact: {
      heading: "Contact Us",
      intro: "Questions about an order, a shade or a product? Message us — the fastest way is WhatsApp.",
      email: "",
      hours: "",
    },
    privacy: {
      heading: "Privacy Policy",
      updated: "Last updated September 2026",
      sections: [
        { title: "What we collect", body: "When you order, we collect what we need to deliver it: your name, phone number, address and, if you give it, your email. You pay a deposit by wallet or InstaPay and the rest in cash, so we never ask for card details." },
        { title: "How we use it", body: "To confirm and deliver your order and to answer your questions. We do not sell your personal information." },
        { title: "Who we share it with", body: "Only the courier who delivers your order sees your name, phone and address." },
        { title: "Your choices", body: "Message us on WhatsApp any time to see, correct or delete the information we hold about you." },
        { title: "Cookies and ads", body: "We use cookies to remember your cart and keep you signed in. We also use the Meta (Facebook/Instagram) and TikTok pixels to measure our ads, which lets those companies know which pages you visit and when you order. You can block cookies in your browser; your cart may not be remembered then." },
      ],
    },
    terms: {
      heading: "Terms of Service",
      updated: "Last updated September 2026",
      sections: [
        { title: "Orders", body: "By placing an order, you're offering to purchase a product subject to these terms. We reserve the right to refuse or cancel any order — for example, in cases of suspected fraud or pricing errors — and will notify you if this happens." },
        { title: "Pricing", body: "All prices are listed in Egyptian pounds (EGP) and are subject to change without notice. If a product's listed price is incorrect, we'll contact you before shipping." },
        { title: "Payment and delivery", body: "Each order needs a 25% deposit by mobile wallet or InstaPay; you pay the rest in cash on delivery. We ship once we receive the deposit, and refund it in full if we can't fulfil your order. See our Shipping page for delivery times and fees." },
        { title: "Returns", body: "Returns follow our Returns page: damaged or wrong items within 48 hours, unopened items within 14 days." },
        { title: "Skin & allergies", body: "Skincare and makeup can affect people differently. Please review ingredients and patch-test new products; stop use and consult a professional if irritation occurs." },
        { title: "Limitation of liability", body: "Tuana is not liable for indirect, incidental, or consequential damages arising from the use of our products or this website, to the extent permitted by law." },
      ],
    },
    seo: {
      title: "Tuana Store — All Things Girls Love",
      description:
        "Tuana.store — makeup, skincare, perfume and gifts, all in one pink place. Visit us in Quweisna or order online with delivery across Egypt.",
    },
  };
}
