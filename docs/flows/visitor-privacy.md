# No address is kept

```tree
Legend: ① must read
① Visitor privacy: a visitor's IP address is never stored; it is hashed, with a secret wherever the hash is kept, and each use of the hash is scoped so it cannot follow a visitor
├── 1. The hash → SHA-256 of a string, hex → apps/api/src/shared/hash.ts#sha256Hex
├── 2. Contact → the message pad's sender's IP, salted with the auth secret, kept to correlate abuse ← see [[docs/contact]] → apps/api/src/modules/contact/contact.service.ts
├── 3. Analytics → IP and user agent, salted with the secret and the day: unique visitors per day, unlinkable across days ← see [[docs/flows/analytics]] → apps/api/src/modules/stats/stats.service.ts
├── 4. Presence → a short unsalted tag of the IP on each open socket, gone when it closes, for the per-visitor limit only ← see [[docs/flows/live-visitors]] → apps/api/src/modules/live/live-visitors.ts
├── 5. Logs → no address is a log field, and cookies and authorization headers are redacted ← see [[docs/flows/logging]]
├── 6. A signed-in admin → Better Auth's session row keeps the admin's IP and user agent, unhashed; visitors never sign in ← see [[docs/flows/auth]] → packages/db/src/schema/auth.ts
└── 7. Told → the privacy page says all of this, and what the browser keeps (theme, motion, the radio's flags in local storage, its song in session storage; no cookie for visitors); a change here changes its messages too ← see [[docs/flows/pages]] → apps/web/src/pages/privacy.astro
```

Whole files, for a change outside the symbols the nodes name:

- `apps/api/src/shared/hash.ts`

## The hash

Where a hash is kept (a message's sender, analytics), it is salted with `BETTER_AUTH_SECRET`, so it cannot be reversed or recomputed without it. The presence tag is an unsalted SHA-256 of the IP (`apps/api/src/modules/live/live-visitors.ts#visitorTag`), reversible for IPv4, so it is held only on the open socket and never stored. The browser stores nothing for analytics: no cookie, no local storage.
