import { db } from "@orkide/db";
import { linkPreview } from "@orkide/db/schema";
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";

import { getJson, jsonRequest, signInAs } from "../../../test/helpers.ts";
import { drawCard } from "./preview.card.ts";
import { renderPreviews, sweep } from "./preview.service.ts";

/** A 1×1 PNG: the local Images binding resizes and encodes, but does not draw layers. */
const PIXEL = Uint8Array.fromBase64(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
);

/** A fresh response per call: a body can be read only once. */
const pixel = () => Promise.resolve(new Response(PIXEL));

const paragraph = (text: string) => ({
  content: [{ content: [{ text, type: "text" }], type: "paragraph" }],
  type: "doc" as const,
});

const post = (status: string, title: string) => ({
  status,
  translations: [
    {
      content: paragraph("Body"),
      locale: "en",
      slug: "card",
      summary: "S",
      title,
    },
    {
      content: paragraph("Gövde"),
      locale: "tr",
      slug: "kart",
      summary: "Ö",
      title: `${title} (tr)`,
    },
  ],
});

/** A published project at a place on the shelf. */
const project = (title: string, slug: string, position: number) => ({
  ...post("published", title),
  position,
  translations: post("published", title).translations.map((t) => ({
    ...t,
    slug: `${slug}-${t.slug}`,
  })),
});

const save = async (method: string, path: string, body: unknown) => {
  const { cookie } = await signInAs("owner");
  const response = await jsonRequest(path, method, body, { cookie });
  const { id } = await response.json<{ id: string }>();
  return id;
};

/** Serves the card's base image and records what the renderer fetched. */
const siteFiles = () => vi.spyOn(globalThis, "fetch").mockImplementation(pixel);

const rows = () => db.select().from(linkPreview).orderBy(linkPreview.locale);

describe("link previews", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws a card per translation, stores it by its bytes and shows it on the page", async () => {
    const fetched = siteFiles();
    const id = await save(
      "POST",
      "/api/admin/posts",
      post("published", "Hello")
    );

    await renderPreviews({ id, kind: "post", type: "preview.render" });

    // A post with no kind is lettered on the plain J-card.
    expect(fetched).toHaveBeenCalledWith(
      "http://localhost:4321/media/og-jcard.png",
      { headers: { accept: "image/webp" } }
    );
    const [en, tr] = await rows();
    expect([en?.locale, tr?.locale]).toStrictEqual(["en", "tr"]);
    expect(en?.key).toMatch(/^media\/[0-9a-f]{64}\.png$/u);
    await expect(env.MEDIA.head(en?.key ?? "")).resolves.not.toBeNull();
    const detail = await getJson<{ preview: string }>(
      "/api/posts/card?locale=en"
    );
    expect(detail.preview).toBe(
      `/api/media/${en?.key?.slice("media/".length)}`
    );
  });

  it("draws again only when the card changes", async () => {
    const fetched = siteFiles();
    const id = await save(
      "POST",
      "/api/admin/posts",
      post("published", "Hello")
    );
    await renderPreviews({ id, kind: "post", type: "preview.render" });
    fetched.mockClear();

    await renderPreviews({ id, kind: "post", type: "preview.render" });
    expect(fetched).not.toHaveBeenCalled();

    await save("PUT", `/api/admin/posts/${id}`, post("published", "Renamed"));
    await renderPreviews({ id, kind: "post", type: "preview.render" });
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it("draws nothing for a draft", async () => {
    const fetched = siteFiles();
    const id = await save("POST", "/api/admin/posts", post("draft", "Hello"));

    await renderPreviews({ id, kind: "post", type: "preview.render" });

    expect(fetched).not.toHaveBeenCalled();
    await expect(rows()).resolves.toStrictEqual([]);
  });

  it("queues published documents without a preview once, from the cron", async () => {
    const send = vi.spyOn(env.JOBS, "sendBatch");
    await save("POST", "/api/admin/posts", post("published", "Hello"));
    await save("POST", "/api/admin/projects", {
      ...post("published", "Tool"),
      translations: post("published", "Tool").translations.map((t) => ({
        ...t,
        slug: `p-${t.slug}`,
      })),
    });
    await db.delete(linkPreview);
    send.mockClear();

    await expect(sweep()).resolves.toBe(2);
    expect(send).toHaveBeenCalledOnce();
    await expect(rows()).resolves.toHaveLength(4);
    await expect(sweep()).resolves.toBe(0);
  });

  const input = {
    category: null,
    colourway: 1,
    date: "2026-11-26T10:00:00.000Z",
    image: null,
    kind: "post",
    kindSlug: null,
    locale: "en",
    logo: null,
    readingTimeMinutes: 3,
    summary: "",
    title: "Hello",
  } as const;

  it("writes a long title on the J-card's three lines in felt-tip, cutting the rest", () => {
    const card = drawCard({ ...input, title: "a cassette ".repeat(30) });
    const title = card.layers.filter(
      (layer) => "font" in layer && layer.font.includes("caveat")
    );

    expect(title).toHaveLength(3);
    expect(title.at(-1)).toMatchObject({ text: expect.stringMatching(/…$/u) });
  });

  it("letters a post on its kind's J-card, and on the plain one without a kind of its own", () => {
    expect(
      drawCard({ ...input, category: "Learnings", kindSlug: "learnings" })
    ).toMatchObject({ base: "/media/og-jcard-learnings.png" });
    expect(
      drawCard({ ...input, category: "Engineering", kindSlug: "engineering" })
    ).toMatchObject({ base: "/media/og-jcard.png" });
    expect(
      drawCard({
        ...input,
        category: "Öğrenilenler",
        kindSlug: "learnings",
        locale: "tr",
      }).layers
    ).toContainEqual(
      expect.objectContaining({ text: "ÖĞRENİLENLER · 3 DK OKUMA" })
    );
  });

  it("prints a project's logo in the middle of its sleeve's band, in its colourway", () => {
    const card = drawCard({
      ...input,
      colourway: 3,
      kind: "project",
      logo: { height: 100, url: "/api/media/logo.png", width: 400 },
    });

    expect(card.base).toBe("/media/og-sleeve-3.png");
    // 216 × 156 at most on a 252 × 196 band at 120, 140: a 4:1 logo is 216 × 54, centred.
    expect(card.layers[0]).toStrictEqual({
      height: 156,
      image: "/api/media/logo.png?w=480",
      left: 138,
      top: 211,
      width: 216,
    });
  });

  it("queues every published project's card when the shelf's order changes", async () => {
    const send = vi.spyOn(env.JOBS, "sendBatch");
    const first = await save(
      "POST",
      "/api/admin/projects",
      project("First", "a", 0)
    );
    const second = await save(
      "POST",
      "/api/admin/projects",
      project("Second", "b", 1)
    );
    send.mockClear();

    await save("PUT", `/api/admin/projects/${first}`, project("First", "a", 2));

    const queued = send.mock.calls.flatMap(([messages]) =>
      [...messages].map(({ body }) => (body as { id: string }).id)
    );
    expect(queued.toSorted()).toStrictEqual([first, second].toSorted());
  });

  it("queues only the saved project when its place on the shelf stays", async () => {
    const send = vi.spyOn(env.JOBS, "sendBatch");
    const first = await save(
      "POST",
      "/api/admin/projects",
      project("First", "a", 0)
    );
    await save("POST", "/api/admin/projects", project("Second", "b", 1));
    send.mockClear();

    await save(
      "PUT",
      `/api/admin/projects/${first}`,
      project("Renamed", "a", 0)
    );

    const queued = send.mock.calls.flatMap(([messages]) =>
      [...messages].map(({ body }) => (body as { id: string }).id)
    );
    expect(queued).toStrictEqual([first]);
  });

  it("gives a project the colourway of its place on the shelf", async () => {
    const fetched = siteFiles();
    await save("POST", "/api/admin/projects", project("First", "a", 0));
    const second = await save(
      "POST",
      "/api/admin/projects",
      project("Second", "b", 1)
    );
    fetched.mockClear();

    await renderPreviews({
      id: second,
      kind: "project",
      type: "preview.render",
    });

    expect(fetched).toHaveBeenCalledWith(
      "http://localhost:4321/media/og-sleeve-2.png",
      { headers: { accept: "image/webp" } }
    );
  });
});
