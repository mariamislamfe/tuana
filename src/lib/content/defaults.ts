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
        image: "/products/box-perfume-1.webp",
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
        heading: "Get 10% off your first order.",
        body: "New drops, restocks and little pink surprises — first. No spam, unsubscribe any time.",
        buttonLabel: "Subscribe",
        successTitle: "You're on the list",
        successBody: "Look out for 10% off your first order.",
      },
    },
    footer: {
      description: "All things girls love — makeup, skincare, perfume and the cute little extras. Visit us in Quweisna or order on WhatsApp.",
      companyName: "Tuana Store",
    },
    productPage: {
      shippingNote: "We'll message you as soon as your order leaves the store.",
      returnsNote:
        "Free returns within 30 days of delivery on unopened items in original packaging. Start a return from your account order history and we'll email a prepaid label.",
      shippingLine: "Delivered across Egypt in 2–5 days.",
      returnsLine: "Free 30-day returns on unopened items.",
    },
    about: {
      eyebrow: "Our story",
      heading: "A little pink store for all things girls love.",
      paragraphs: [
        {
          text: "Tuana is the pink store in Quweisna where makeup, skincare, perfume and all the cute little extras live under one roof — your favorite finds, all in one place.",
        },
        {
          text: "Come by to swatch, browse the arches and leave with a pink box tied with a bow — or order online and we'll bring it to you anywhere in Egypt.",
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
        { q: "Is shipping free?", a: "Orders over EGP 3,000 ship free. Below that, shipping is a flat EGP 60." },
        { q: "How do I track my order?", a: "Check your order status any time from your account, or message us on WhatsApp with your order number." },
      ],
    },
    returns: {
      heading: "Returns",
      items: [
        { q: "What's your return policy?", a: "Unopened items in original packaging can be returned within 30 days of delivery for a full refund." },
        { q: "How do I start a return?", a: "Sign in to your account, open the order from your order history, and start a return. We'll email a prepaid return label." },
        { q: "How long do refunds take?", a: "Refunds are issued to your original payment method within 5–7 business days of us receiving your return." },
        { q: "Can I exchange an item instead?", a: "Yes — note your preferred shade, size, or scent when starting a return and we'll ship the replacement as soon as the original is on its way back to us." },
      ],
    },
    contact: {
      heading: "Contact Us",
      intro: "Questions about an order, a shade or a product? Message us — the fastest way is WhatsApp.",
      email: "support@tuana.example.com",
      hours: "WhatsApp 01551484645 · or visit the store in Quweisna",
    },
    privacy: {
      heading: "Privacy Policy",
      updated: "Last updated September 2026",
      sections: [
        { title: "What we collect", body: "When you shop with us, we collect the information needed to fulfill your order: name, email, shipping and billing address, and payment details (processed securely by our payment provider — we never store full card numbers). We also collect basic usage data to keep the site running well." },
        { title: "How we use it", body: "Your information is used to process orders, provide customer support, and — if you opt in — send you occasional product updates. We do not sell your personal information to third parties." },
        { title: "Third parties", body: "We share order information with the carriers who ship it and our payment processor to complete transactions. Each partner is contractually required to handle your data responsibly." },
        { title: "Your choices", body: "You can access, correct, or delete your account information at any time from your account page, or by emailing us. You can unsubscribe from marketing email at any time using the link in any message." },
        { title: "Cookies", body: "We use cookies to keep you signed in, remember your cart, and understand how the site is used so we can improve it. You can disable cookies in your browser, though some features may not work as expected." },
      ],
    },
    terms: {
      heading: "Terms of Service",
      updated: "Last updated September 2026",
      sections: [
        { title: "Orders", body: "By placing an order, you're offering to purchase a product subject to these terms. We reserve the right to refuse or cancel any order — for example, in cases of suspected fraud or pricing errors — and will notify you if this happens." },
        { title: "Pricing", body: "All prices are listed in Egyptian pounds (EGP) and are subject to change without notice. If a product's listed price is incorrect, we'll contact you before shipping." },
        { title: "Shipping & risk of loss", body: "Risk of loss and title for items purchased pass to you upon delivery to the carrier. See our Shipping page for estimated delivery windows." },
        { title: "Returns", body: "Unopened items may be returned within 30 days of delivery per our Returns policy. Final-sale items, if any, will be clearly marked at checkout." },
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
