import { describe, expect, it } from "vitest";

import {
  getJson,
  jsonRequest,
  ORIGIN,
  request,
  signInAs,
} from "../../../test/helpers.ts";

/** A valid 1×1 PNG. */
const PNG = Uint8Array.fromBase64(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
);

describe("project admin RBAC", () => {
  it("forbids viewers from creating, updating or deleting projects", async () => {
    const { cookie } = await signInAs("viewer");
    const id = crypto.randomUUID();

    const create = await jsonRequest(
      "/api/admin/projects",
      "POST",
      {},
      { cookie }
    );
    const update = await jsonRequest(
      `/api/admin/projects/${id}`,
      "PUT",
      {},
      { cookie }
    );
    const remove = await request(`/api/admin/projects/${id}`, {
      headers: { cookie, origin: ORIGIN },
      method: "DELETE",
    });

    expect([create.status, update.status, remove.status]).toStrictEqual([
      403, 403, 403,
    ]);
  });
});

describe("project logo", () => {
  it("is saved with the project and returned beside its cover", async () => {
    const { cookie } = await signInAs("owner");
    const form = new FormData();
    form.set("file", new File([PNG], "logo.png", { type: "image/png" }));
    const upload = await request("/api/admin/media", {
      body: form,
      headers: { cookie, origin: ORIGIN },
      method: "POST",
    });
    const logo = await upload.json<{ id: string }>();
    const content = { content: [{ type: "paragraph" }], type: "doc" };

    const created = await jsonRequest(
      "/api/admin/projects",
      "POST",
      {
        logoMediaId: logo.id,
        status: "published",
        translations: [
          {
            content,
            locale: "en",
            slug: "logo-test",
            summary: "A project with a logo.",
            title: "Logo test",
          },
        ],
      },
      { cookie }
    );
    const record = await created.json<{ logoMediaId: string | null }>();
    const detail = await getJson<{ logo: { id: string } | null }>(
      "/api/projects/logo-test?locale=en"
    );
    const list = await getJson<{ slug: string; logo: { id: string } | null }[]>(
      "/api/projects?locale=en"
    );

    expect(created.status).toBe(201);
    expect(record.logoMediaId).toBe(logo.id);
    expect(detail.logo?.id).toBe(logo.id);
    expect(list.find((item) => item.slug === "logo-test")?.logo?.id).toBe(
      logo.id
    );
  });
});
