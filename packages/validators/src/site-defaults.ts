import type { Locale } from "@orkide/i18n";

import type { SiteContent } from "./site.ts";

/**
 * The site's shipped content, per locale: what each section shows until the admin saves its own
 * (the `site` API).
 */
export const siteDefaults: Record<Locale, SiteContent> = {
  en: {
    hero: {
      contactCta: "Get in touch",
      eyebrow: "Software engineer",
      lead: "Technology is both my job and my hobby. I design and build software end to end, take apart whatever catches my interest, and write here about what I learn.",
      title: "I build software, for work and for fun.",
      workCta: "See the work",
    },
    now: {
      building: "treefy, review for the code my agents write",
      listening: "",
      reading: "",
    },
  },
  tr: {
    hero: {
      contactCta: "İletişime geç",
      eyebrow: "Yazılım mühendisi",
      lead: "Teknoloji hem işim hem hobim. Yazılımı baştan sona tasarlayıp yapıyorum, ilgimi çeken her şeyi kurcalıyorum ve öğrendiklerimi burada yazıyorum.",
      title: "Yazılım yapıyorum; hem iş için hem keyif için.",
      workCta: "İşleri gör",
    },
    now: {
      building: "treefy: ajanlarımın yazdığı kodu gözden geçirmek için",
      listening: "",
      reading: "",
    },
  },
};
