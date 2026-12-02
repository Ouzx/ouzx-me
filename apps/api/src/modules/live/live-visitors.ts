import { DurableObject } from "cloudflare:workers";

import { sha256Hex } from "../../shared/hash.ts";

const NO_STATUS_CODE = 1005;
const NORMAL_CLOSE_CODE = 1000;

/**
 * Open sockets one visitor (client IP) may hold: enough for a handful of tabs or a shared office
 * network, low enough that a script cannot inflate the count from one address.
 */
export const MAX_SOCKETS_PER_VISITOR = 10;

/** Short one-way tag for a client IP, so the IP itself is never kept with the socket. */
const visitorTag = async (ip: string): Promise<string> => {
  const hex = await sha256Hex(ip);
  return `v:${hex.slice(0, 32)}`;
};

/** What the room tells a page: only whether someone else is on the site too, never who. */
const company = (here: boolean) => JSON.stringify({ company: here });

/**
 * Counts concurrent visitors across the whole site.
 *
 * The admin dashboard reads `count()` over RPC on its own schedule. A page hears one thing: whether
 * another visitor (another address) is here too, so the house can show it. The room says it to a
 * page as it joins while someone else is here, and to every page only when that changes (a second
 * visitor arrives, the last other one leaves), so a busy site sends nothing as people come and go.
 * The hibernatable WebSocket API keeps the object evicted from memory while connections stay
 * open, so an idle audience costs nothing.
 */
export class LiveVisitors extends DurableObject<Env> {
  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get("upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected a WebSocket upgrade", { status: 426 });
    }
    const ip = request.headers.get("cf-connecting-ip");
    const tags = ip ? [await visitorTag(ip)] : [];
    if (
      tags[0] &&
      this.openSockets(tags[0]).length >= MAX_SOCKETS_PER_VISITOR
    ) {
      return new Response("Too many connections", { status: 429 });
    }
    const { 0: client, 1: server } = new WebSocketPair();
    const before = this.visitors().size;
    this.ctx.acceptWebSocket(server, tags);
    const after = this.visitors().size;
    if (before < 2 && after >= 2) {
      this.tell(company(true));
    } else if (after >= 2) {
      server.send(company(true));
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  /** RPC: current number of open connections. */
  count(): number {
    return this.openSockets().length;
  }

  override webSocketClose(
    socket: WebSocket,
    code: number,
    reason: string
  ): void {
    // 1005 ("no status") is reserved: it is reported when a peer closes without a code and may not
    // be sent back, so echoing it would throw.
    this.leave(socket, () =>
      socket.close(code === NO_STATUS_CODE ? NORMAL_CLOSE_CODE : code, reason)
    );
  }

  override webSocketError(socket: WebSocket): void {
    this.leave(socket, () => socket.close(1011, "error"));
  }

  /** Closes a socket; when it took the last other visitor away, the pages left hear it. */
  private leave(socket: WebSocket, close: () => void): void {
    const visitor = this.ctx.getTags(socket)[0] ?? socket;
    close();
    const after = this.visitors(socket);
    const before = new Set(after).add(visitor);
    if (before.size >= 2 && after.size < 2) {
      this.tell(company(false));
    }
  }

  /** Every open socket hears `message`. */
  private tell(message: string): void {
    for (const socket of this.openSockets()) {
      socket.send(message);
    }
  }

  /** The visitors here, one per address (a socket without one counts as its own), `leaving` aside. */
  private visitors(leaving?: WebSocket): Set<string | WebSocket> {
    const here = new Set<string | WebSocket>();
    for (const socket of this.openSockets()) {
      if (socket !== leaving) {
        here.add(this.ctx.getTags(socket)[0] ?? socket);
      }
    }
    return here;
  }

  private openSockets(tag?: string): WebSocket[] {
    return this.ctx
      .getWebSockets(tag)
      .filter((socket) => socket.readyState === WebSocket.OPEN);
  }
}
