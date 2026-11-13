import { describe, expect, it } from "vitest";

import { tracks } from "./playlist.ts";

describe("the radio's playlist", () => {
  it("plays files only from ouzx.me's media route", () => {
    // Same origin, so no third-party requests; and Range requests answered, which Safari needs.
    const elsewhere = tracks
      .flatMap((track) => track.src ?? [])
      .filter((src) => !/^\/api\/media\/[\da-f]{64}\.[a-z\d]{2,5}$/u.test(src));
    expect(elsewhere).toStrictEqual([]);
  });
});
