import { readFile } from "node:fs/promises";

import { describe, expect, it } from "vitest";

import { records } from "./records.ts";

const copy = (slug: string) =>
  readFile(
    new URL(`../../../../public/records/${slug}/index.html`, import.meta.url),
    "utf-8"
  );

describe("the record room's records", () => {
  it.each(records.map(({ slug }) => slug))(
    "%s has a copy that loads nothing from another host",
    async (slug) => {
      const page = await copy(slug);
      expect(page).not.toMatch(/fonts\.(?:googleapis|gstatic)\.com/u);
      expect(page).not.toMatch(
        /<(?:link|script|img|iframe|source)\b[^>]*\b(?:src|href)="https?:/u
      );
    }
  );

  it("plays Edge to Pixel first, then lists the rest newest first", () => {
    const [first, ...rest] = records;
    expect(first?.slug).toBe("edge-to-pixel");
    const dates = rest.map(({ date }) => date);
    expect(dates).toStrictEqual(dates.toSorted().toReversed());
  });

  it("has one record per slug, each with a real date", () => {
    expect(new Set(records.map(({ slug }) => slug)).size).toBe(records.length);
    for (const { date } of records) {
      expect(new Date(date).toISOString().slice(0, 10)).toBe(date);
    }
  });
});
