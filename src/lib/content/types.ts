export interface ContentLink {
  label: string;
  href: string;
}

export interface SiteContent {
  brand: {
    name: string;
    tagline: string;
    /** Optional uploaded logos. Empty = the built-in Tuana.store wordmark. */
    logo: string;
    mark: string;
    instagram: string;
    tiktok: string;
    /** International format, digits only (e.g. 201551484645). */
    whatsapp: string;
    address: string;
  };
  announcement: { enabled: boolean; text: string; href: string };
  nav: { categoriesLabel: string; links: ContentLink[] };
  home: {
    hero: {
      eyebrow: string;
      headline: string;
      subtext: string;
      image: string;
      /** Optional background video (mp4/webm). When set it replaces the slideshow. */
      video: string;
      /** Extra images that fade in after `image` when there is no video. */
      slides: { image: string }[];
      primaryCta: ContentLink;
      secondaryCta: ContentLink;
      /** Small social-proof line under the buttons. */
      proof: string;
    };
    marquee: { items: { text: string }[] };
    reel: { enabled: boolean; eyebrow: string; heading: string; body: string; video: string; poster: string; button: ContentLink };
    valueProps: { title: string; body: string }[];
    categories: { eyebrow: string; heading: string };
    bestSellers: { eyebrow: string; heading: string };
    editorial: { eyebrow: string; heading: string; body: string; image: string; button: ContentLink };
    newArrivals: { eyebrow: string; heading: string };
    /** Customer feedback: DM screenshots and/or typed quotes. Hidden while `items` is empty. */
    feedback: {
      enabled: boolean;
      eyebrow: string;
      heading: string;
      body: string;
      items: { image: string; text: string; name: string }[];
      button: ContentLink;
    };
    newsletter: {
      eyebrow: string;
      heading: string;
      body: string;
      buttonLabel: string;
      successTitle: string;
      successBody: string;
    };
  };
  footer: { description: string; companyName: string };
  productPage: { shippingNote: string; returnsNote: string; shippingLine: string; returnsLine: string };
  about: { eyebrow: string; heading: string; paragraphs: { text: string }[]; image: string };
  shipping: { heading: string; items: { q: string; a: string }[] };
  returns: { heading: string; items: { q: string; a: string }[] };
  contact: { heading: string; intro: string; email: string; hours: string };
  privacy: { heading: string; updated: string; sections: { title: string; body: string }[] };
  terms: { heading: string; updated: string; sections: { title: string; body: string }[] };
  seo: { title: string; description: string };
}
