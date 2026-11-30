import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  // `.astro` files too, through Oxfmt's bundled prettier-plugin-astro (needs `@astrojs/compiler-rs`).
  astro: true,
  // The record room's prototypes are copies made by apps/web/scripts/records.ts, kept byte for byte.
  // Tree docs (docs/ and the UI kit's docs): Oxfmt's printer rewrites their trees and breaks their tables.
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    "apps/web/public/records/**",
    "docs/**",
    "packages/ui/*.md",
  ],
  // Tailwind v4 reads the theme (custom utilities like `text-display`) from the stylesheet.
  sortTailwindcss: {
    ...(typeof ultracite.sortTailwindcss === "object"
      ? ultracite.sortTailwindcss
      : {}),
    attributes: ["class:list"],
    functions: [
      "clsx",
      "cva",
      "tw",
      "twMerge",
      "cn",
      "twJoin",
      "tv",
      "buttonVariants",
    ],
    stylesheet: "./packages/ui/src/styles/globals.css",
  },
});
