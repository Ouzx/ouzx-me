import { runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ORIGIN, request, signInAs } from "../../../test/helpers.ts";
import { COMPANY_DELAY, MAX_SOCKETS_PER_VISITOR } from "./live-visitors.ts";
import type { LiveVisitors } from "./live-visitors.ts";

/** Without the abort, a stream that never yields bytes would hang the suite instead of failing. */
const FIRST_CHUNK_TIMEOUT_MS = 3000;

const live = env.LIVE_VISITORS as DurableObjectNamespace<LiveVisitors>;
const room = () => live.get(live.idFromName("site"));

const wsHeaders = (ip: string) => ({
  "cf-connecting-ip": ip,
  origin: ORIGIN,
  upgrade: "websocket",
});

/** When the room's alarm will tell a change of company, or `null` when none is pending. */
const alarmAt = () =>
  runInDurableObject(room(), (_instance, state) => state.storage.getAlarm());

/** Every message a socket hears from now on. */
const listen = (socket: WebSocket) => {
  const heard: unknown[] = [];
  socket.addEventListener("message", (event) => heard.push(event.data));
  return heard;
};

/** Opens a presence socket as the visitor at `ip`. */
const join = async (ip: string) => {
  const response = await request("/api/live", { headers: wsHeaders(ip) });
  const socket = response.webSocket;
  if (!socket) {
    throw new Error(`Expected a WebSocket, got ${response.status}`);
  }
  socket.accept();
  return { socket, status: response.status };
};

describe("live feed", () => {
  // Every test closes its sockets: let those closes land, then tell what they changed, so the next
  // test starts in an empty room that has told its pages nothing.
  beforeEach(async () => {
    await vi.waitFor(async () => {
      if ((await room().count()) > 0) {
        throw new Error("Sockets from the last test are still open");
      }
    });
    await runDurableObjectAlarm(room());
  });

  it("streams a presence event to signed-in admins", async () => {
    const { cookie } = await signInAs("viewer");

    const response = await request("/api/live/feed", {
      headers: { cookie },
      signal: AbortSignal.timeout(FIRST_CHUNK_TIMEOUT_MS),
    });
    const reader = response.body?.getReader();
    const chunk = await reader?.read();
    await reader?.cancel();

    expect({
      contentType: response.headers.get("content-type"),
      status: response.status,
    }).toStrictEqual({ contentType: "text/event-stream", status: 200 });
    expect(new TextDecoder().decode(chunk?.value)).toContain("event: presence");
  });

  it("rejects anonymous visitors", async () => {
    const response = await request("/api/live/feed");

    expect(response.status).toBe(401);
  });

  it("requires a WebSocket upgrade on the public room", async () => {
    const response = await request("/api/live", {
      headers: { origin: ORIGIN },
    });

    expect(response.status).toBe(426);
  });

  it.each([
    ["another site", { origin: "https://evil.example" }],
    ["a client without an Origin", {}],
  ])("refuses sockets from %s", async (_, headers) => {
    const response = await request("/api/live", {
      headers: { ...headers, upgrade: "websocket" },
    });

    expect(response.status).toBe(403);
    expect(response.webSocket).toBeNull();
  });

  it("tells company only after a random wait, from an alarm", async () => {
    const first = await join("192.0.2.10");
    const heard = listen(first.socket);
    const before = Date.now();

    const second = await join("192.0.2.11");
    const alarm = await alarmAt();
    expect(alarm).toBeGreaterThanOrEqual(before + COMPANY_DELAY.min);
    expect(alarm).toBeLessThanOrEqual(Date.now() + COMPANY_DELAY.max);
    expect(heard).toStrictEqual([]);

    await expect(runDurableObjectAlarm(room())).resolves.toBeTruthy();
    await vi.waitFor(() => {
      expect(heard).toStrictEqual(['{"company":true}']);
    });
    for (const { socket } of [first, second]) {
      socket.close();
    }
  });

  it("tells the last other visitor's leaving late too", async () => {
    const first = await join("192.0.2.18");
    const heard = listen(first.socket);
    const second = await join("192.0.2.19");
    await runDurableObjectAlarm(room());
    await vi.waitFor(() => {
      expect(heard).toStrictEqual(['{"company":true}']);
    });

    second.socket.close();
    await vi.waitFor(async () => {
      await expect(alarmAt()).resolves.not.toBeNull();
    });
    expect(heard).toStrictEqual(['{"company":true}']);
    await runDurableObjectAlarm(room());
    await vi.waitFor(() => {
      expect(heard).toStrictEqual(['{"company":true}', '{"company":false}']);
    });
    first.socket.close();
  });

  it("never tells a change that reverses before its alarm", async () => {
    const first = await join("192.0.2.12");
    const heard = listen(first.socket);
    const second = await join("192.0.2.13");
    await expect(alarmAt()).resolves.not.toBeNull();

    second.socket.close();
    await vi.waitFor(async () => {
      await expect(alarmAt()).resolves.toBeNull();
    });

    await expect(runDurableObjectAlarm(room())).resolves.toBeFalsy();
    expect(heard).toStrictEqual([]);
    first.socket.close();
  });

  it("tells a newcomer at once while company is already told", async () => {
    const first = await join("192.0.2.14");
    const second = await join("192.0.2.15");
    await runDurableObjectAlarm(room());

    const third = await join("192.0.2.16");
    const heard = listen(third.socket);

    await vi.waitFor(() => {
      expect(heard).toStrictEqual(['{"company":true}']);
    });
    for (const { socket } of [first, second, third]) {
      socket.close();
    }
  });

  it("sets no alarm for a second tab of the same visitor", async () => {
    const first = await join("192.0.2.17");
    const sameVisitor = await join("192.0.2.17");

    await expect(room().count()).resolves.toBeGreaterThanOrEqual(2);
    await expect(alarmAt()).resolves.toBeNull();
    for (const { socket } of [first, sameVisitor]) {
      socket.close();
    }
  });

  it("counts an open socket without sending it anything", async () => {
    const before = await room().count();
    const { socket } = await join("192.0.2.1");
    const messages: unknown[] = [];
    socket.addEventListener("message", (event) => messages.push(event.data));

    await expect(room().count()).resolves.toBe(before + 1);
    socket.close();
    await vi.waitFor(async () => {
      await expect(room().count()).resolves.toBe(before);
    });
    expect(messages).toStrictEqual([]);
  });

  it("caps the sockets one visitor can hold", async () => {
    const held = await Promise.all(
      Array.from({ length: MAX_SOCKETS_PER_VISITOR }, () => join("192.0.2.2"))
    );
    const extra = await request("/api/live", {
      headers: wsHeaders("192.0.2.2"),
    });
    const otherVisitor = await join("192.0.2.3");

    expect(held.map(({ status }) => status)).toStrictEqual(
      Array.from({ length: MAX_SOCKETS_PER_VISITOR }, () => 101)
    );
    expect(extra.status).toBe(429);
    expect(otherVisitor.status).toBe(101);
    for (const { socket } of [...held, otherVisitor]) {
      socket.close();
    }
  });
});
