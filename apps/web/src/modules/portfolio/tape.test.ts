import { describe, expect, it } from "vitest";

import { counter, toTape } from "./tape.ts";

/** `n` words of filler. */
const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");

describe("a project's body as a tape", () => {
  it("splits at every H2, anchors it and stamps the counter above it", () => {
    const tape = toTape(
      `<p>${words(110)}</p><h2>What it is</h2><p>${words(220)}</p><h2>Ölçüm &amp; <em>sonuç</em></h2><p>${words(55)}</p>`
    );

    expect(tape.chapters).toStrictEqual([
      { id: "what-it-is", start: 30, title: "What it is" },
      {
        id: "olcum-sonuc",
        start: 30 + (223 / 220) * 60,
        title: "Ölçüm & sonuç",
      },
    ]);
    expect(tape.html).toContain(
      '<p class="vcr-tc" aria-hidden="true">0:00:30</p><h2 id="what-it-is">What it is</h2>'
    );
    // The heading keeps its marks on the page.
    expect(tape.html).toContain(
      '<h2 id="olcum-sonuc">Ölçüm &amp; <em>sonuç</em></h2>'
    );
    expect(Math.round(tape.runtime)).toBe(
      Math.round(((110 + 223 + 2 + 55) / 220) * 60)
    );
  });

  it("keeps anchors unique and named when headings repeat or have no letters", () => {
    const tape = toTape("<h2>Status</h2><p>a</p><h2>Status</h2><h2>…</h2>");

    expect(tape.chapters.map((chapter) => chapter.id)).toStrictEqual([
      "status",
      "status-2",
      "chapter-3",
    ]);
  });

  it("is one intro when the body has no H2", () => {
    const tape = toTape(`<p>${words(220)}</p>`);

    expect(tape.chapters).toStrictEqual([]);
    expect(tape.html).toBe(`<p>${words(220)}</p>`);
    expect(tape.runtime).toBe(60);
  });
});

describe("the tape counter", () => {
  it("reads hours, minutes and seconds", () => {
    expect(counter(0)).toBe("0:00:00");
    expect(counter(95.7)).toBe("0:01:35");
    expect(counter(3723)).toBe("1:02:03");
  });
});
