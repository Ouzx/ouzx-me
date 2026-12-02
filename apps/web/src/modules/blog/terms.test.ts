import { describe, expect, it } from "vitest";

import { englishRack } from "./terms.ts";

const term = (slug: string, english: string) => ({
  alternates: [
    { locale: "en" as const, slug: english },
    { locale: "tr" as const, slug },
  ],
  id: `id-${english}`,
  name: slug,
  slug,
});

/** The taxonomy as the API lists it in Turkish: Turkish slugs, every language's in `alternates`. */
const turkish = {
  categories: [
    term("muhendislik", "engineering"),
    term("ogrenilenler", "learnings"),
  ],
  tags: [
    term("acik-kaynak", "open-source"),
    term("yapay-zeka-ajanlari", "ai-agents"),
  ],
};

describe("an old Turkish kind or label", () => {
  it("moves to the same term's English rack", () => {
    expect(englishRack("category", "ogrenilenler", turkish)).toBe(
      "/blog/category/learnings"
    );
    expect(englishRack("tag", "yapay-zeka-ajanlari", turkish)).toBe(
      "/blog/tag/ai-agents"
    );
  });

  it("moves to the library when the term is gone or has no English slug", () => {
    expect(englishRack("tag", "onbellek", turkish)).toBe("/blog");
    expect(
      englishRack("category", "yalniz", {
        categories: [
          {
            alternates: [{ locale: "tr" as const, slug: "yalniz" }],
            id: "only-turkish",
            name: "Yalnız",
            slug: "yalniz",
          },
        ],
        tags: [],
      })
    ).toBe("/blog");
  });

  it("never takes a category's slug for a tag's", () => {
    expect(englishRack("tag", "muhendislik", turkish)).toBe("/blog");
  });
});
