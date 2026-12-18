# Live visitors

```tree
Legend: ① must read
① Live visitors: each open page holds a WebSocket to one Durable Object, which counts them; the admin reads the count every five seconds, and a page hears only whether someone else is here, which the house shows as a figure in a window
├── 1. Joined → every public page opens a socket and never sends a message → apps/web/src/shared/analytics/presence.ts#joinPresence
│     started once per page load from apps/web/src/shared/layouts/BaseLayout.astro; a page changed in place keeps its socket ← see [[docs/router]]
│   ├── Skipped → where WebSockets are missing or the browser is automated
│   ├── Company → the room's one word, whether another visitor is here, sets `data-company` on the root while true; a closed socket takes it off
│   └── Closed → with the page; an error closes it too
├── 2. Upgraded → `GET /api/live`, through the web Worker's binding with the visitor's IP, behind the `live-visitors` flag → apps/api/src/modules/live/live.routes.ts#liveRoutes ← see [[docs/flows/feature-flags]]
│   ├── Origin → only the site's own pages may join, else 403; browsers always send `Origin` on a handshake, and the CSRF check skips GET ← see [[docs/request]]
│   ├── Not an upgrade → 426
│   ├── Re-wrapped → a Durable Object's response has immutable headers, which the security and cache middleware must still set
│   └── No ETag → the ETag middleware skips the whole `/api/live` subtree: a 101 and an endless stream can't be hashed → apps/api/src/app.ts
├── 3. Counted → one object for the whole site holds the open sockets, hibernating while idle → apps/api/src/modules/live/live-visitors.ts#LiveVisitors
│   ├── A limit per visitor → ten sockets per address, then 429, so a script cannot inflate the count → apps/api/src/modules/live/live-visitors.ts#MAX_SOCKETS_PER_VISITOR
│   ├── Tagged by hash → each socket carries a tag made from its address, never the address ← see [[docs/flows/visitor-privacy]]
│   │   └── No address → no tag, and no limit
│   ├── ① Company told, late → visitors are counted by their tags; when company changes (a second visitor arrives, the last other one leaves) an alarm tells every page after a random two to five minutes, and a change that reverses first cancels it; a page joining while company is already told hears `{"company":true}` at once; a second tab of the same visitor changes nothing → apps/api/src/modules/live/live-visitors.ts#COMPANY_DELAY
│   │     what was last told is kept in the object's storage across hibernation (apps/web/src/shared/components/SiteFooter.astro shows it)
│   │     so a busy site sends nothing as people come and go; who is here is never sent
│   └── A socket closed → it leaves the count; a close without a code is answered with a normal close, an error with 1011
├── 4. Fed → `GET /api/live/feed`, a server-sent stream: one `presence` event with the count every five seconds while the reader stays, guarded by the `stats` permission → apps/api/src/modules/live/live.routes.ts#liveRoutes ← see [[docs/flows/auth]]
├── 5. Shown → the count only in the admin: a tile on the dashboard and on the stats page, reconnecting by itself after a network blip → apps/web/src/modules/admin/stats/live-visitors.tsx#LiveVisitors
│     apps/web/src/modules/admin/dashboard.tsx#Dashboard, apps/web/src/modules/admin/stats/stats-page.tsx#StatsPage ← see [[docs/flows/admin]]
└── 6. What is kept → an open socket and its tag, only while the page is open; nothing is written anywhere
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/shared/analytics/presence.ts`
- `apps/api/src/modules/live/live.routes.ts`
- `apps/api/src/modules/live/live-visitors.ts`
- `apps/web/src/modules/admin/stats/live-visitors.tsx`

## Upgraded

The site's origin is the one in `BETTER_AUTH_URL` (`https://ouzx.me` in production). The flag is on unless Flagship says otherwise: its fallback is on, and with it off the join answers 503 (`feature_disabled`), so pages simply aren't counted. Like any API call, a join counts against the visitor's per-IP rate limit.

## Counted

The object is the one named `site`, so every page in every data center joins the same room. `count()` is read over RPC by the feed. A close with the reserved code 1005 is answered with a normal close, as echoing it would throw. The Durable Object class is declared in `apps/api/cloudflare.config.ts`: the `LiveVisitors` export with SQLite storage, and the `LIVE_VISITORS` binding to it, which cf leaves untyped (`live.routes.ts` names its class). Wrangler's migration `v1` created it.

## Tagged by hash

The tag is `v:` and the first 32 hex characters of the address's SHA-256 (`apps/api/src/shared/hash.ts#sha256Hex`), with no salt: it lets the object find a visitor's sockets for the limit without keeping the address beside them.

## Fed

The feed is a plain `EventSource` in the admin; it never writes the count anywhere, so there is no history of live counts. The daily numbers come from the beacon instead ([[docs/flows/analytics]]).

## What is kept

| About a visitor | Kept? |
| --- | --- |
| An open socket, tagged with the hash of its address | while the page is open, in the object's socket list; gone when it closes |
| The count | never stored: read on demand by the feed |
| The address itself, the user agent, the page | no |
| Anything in the browser (a cookie, local storage) | no |
| Anything in the object's storage, D1 or Analytics Engine | no |
