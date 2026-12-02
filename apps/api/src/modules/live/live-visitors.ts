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

/** The shortest and the longest wait before a change of company is told, in milliseconds. */
export const COMPANY_DELAY = { max: 5 * 60_000, min: 2 * 60_000 } as const;

/** Where the room keeps what it last told every page, across hibernation. */
const ANNOUNCED = "company";

/**
 * Counts concurrent visitors across the whole site.
 *
 * The admin dashboard reads `count()` over RPC on its own schedule. A page hears one thing: whether
 * another visitor (another address) is here too, so the house can show it. A change of that (a
 * second visitor arrives, the last other one leaves) is told to every page only after a random
 * two to five minutes, from an alarm, and a change that reverses before then is never told: so
 * a visitor cannot use the room as a read receipt, learning the moment someone opened a page. A
 * page that joins while company is already told hears it at once, which reveals nothing new. A
 * busy site sends nothing as people come and go. The hibernatable WebSocket API keeps the object
 * evicted from memory while connections stay open, so an idle audience costs nothing.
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
    this.ctx.acceptWebSocket(server, tags);
    const here = this.visitors().size >= 2;
    if (here && (await this.announced())) {
      server.send(company(true));
    }
    await this.settle(here);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** The alarm: tells every page the company there is now, if it is not what they last heard. */
  override async alarm(): Promise<void> {
    const here = this.visitors().size >= 2;
    if (here !== (await this.announced())) {
      await this.ctx.storage.put(ANNOUNCED, here);
      this.tell(company(here));
    }
  }

  /** RPC: current number of open connections. */
  count(): number {
    return this.openSockets().length;
  }

  override async webSocketClose(
    socket: WebSocket,
    code: number,
    reason: string
  ): Promise<void> {
    // 1005 ("no status") is reserved: it is reported when a peer closes without a code and may not
    // be sent back, so echoing it would throw.
    socket.close(code === NO_STATUS_CODE ? NORMAL_CLOSE_CODE : code, reason);
    await this.settle(this.visitors(socket).size >= 2);
  }

  override async webSocketError(socket: WebSocket): Promise<void> {
    socket.close(1011, "error");
    await this.settle(this.visitors(socket).size >= 2);
  }

  /** What every page last heard: whether someone else is here. */
  private async announced(): Promise<boolean> {
    return (await this.ctx.storage.get<boolean>(ANNOUNCED)) ?? false;
  }

  /**
   * After a join or a leave: company that differs from what the pages heard is told by an alarm
   * after a random wait (one already set keeps its time); company back to what they heard cancels
   * it, so a change that reverses in time is never told.
   */
  private async settle(here: boolean): Promise<void> {
    if (here === (await this.announced())) {
      await this.ctx.storage.deleteAlarm();
      return;
    }
    if ((await this.ctx.storage.getAlarm()) === null) {
      const { max, min } = COMPANY_DELAY;
      await this.ctx.storage.setAlarm(
        Date.now() + min + Math.random() * (max - min)
      );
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
