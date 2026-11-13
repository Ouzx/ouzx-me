import { describe, expect, it } from "vitest";

import { sideA, timecode } from "./tracks.ts";

const words = (count: number) =>
  Array.from({ length: count }, () => "word").join(" ");

describe(sideA, () => {
  it("gives every H2 an id and a track mark, after a lead-in", () => {
    const { html, tracks } = sideA(
      `<p>${words(30)}</p><h2>What happened</h2><p>${words(60)}</p><h2>The <code>fix</code> &amp; after</h2><p>${words(30)}</p>`,
      2
    );
    expect(tracks).toStrictEqual([
      { id: undefined, start: 0, title: undefined },
      { id: "what-happened", start: 29, title: "What happened" },
      { id: "the-fix-after", start: 88, title: "The fix & after" },
    ]);
    expect(html).toContain(
      '<h2 id="what-happened" data-track="A2 · 0:29">What happened</h2>'
    );
    expect(html).toContain(
      '<h2 id="the-fix-after" data-track="A3 · 1:28">The <code>fix</code> &amp; after</h2>'
    );
  });

  it("starts on the first H2 when nothing comes before it, and keeps ids unique", () => {
    const { tracks } = sideA(
      `<h2>Notes</h2><p>${words(10)}</p><h2>Notes</h2><p>${words(10)}</p><h2>🎛️</h2>`,
      1
    );
    expect(tracks.map(({ id, start }) => [id, start])).toStrictEqual([
      ["notes", 0],
      ["notes-2", 30],
      ["track-3", 60],
    ]);
  });

  it("leaves a post without H2s as it is", () => {
    const html = `<p>${words(5)}</p><h3>Small</h3>`;
    expect(sideA(html, 1)).toStrictEqual({
      html,
      tracks: [],
    });
  });
});

describe(timecode, () => {
  it("prints minutes and seconds", () => {
    expect([0, 9, 75, 600].map(timecode)).toStrictEqual([
      "0:00",
      "0:09",
      "1:15",
      "10:00",
    ]);
  });
});
