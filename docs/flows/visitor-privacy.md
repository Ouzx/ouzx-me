# No address is kept

```tree
Legend: ① must read
① Visitor privacy: a visitor's IP address is never stored; it is hashed, with a secret wherever the hash is kept, and each use of the hash is scoped so it cannot follow a visitor
├── 1. The hash → SHA-256 of a string, hex → apps/api/src/shared/hash.ts#sha256Hex
├── 2. Contact → the message pad's sender's IP, salted with the auth secret, kept to correlate abuse ← see [[docs/contact]] → apps/api/src/modules/contact/contact.service.ts
├── 3. Analytics → IP and user agent, salted with the secret and the day: unique visitors per day, unlinkable across days ← see [[docs/flows/analytics]] → apps/api/src/modules/stats/stats.service.ts
├── 4. Presence → a short unsalted tag of the IP on each open socket, gone when it closes, for the per-visitor limit and to tell visitors apart; a page hears only whether someone else is here, never who, and only after a random two to five minutes, so it is no read receipt ← see [[docs/flows/live-visitors]] → apps/api/src/modules/live/live-visitors.ts
├── 5. Logs → no address is a log field, and cookies and authorization headers are redacted ← see [[docs/flows/logging]]
├── 6. ① Videos → a video in a post or a project is a link to it and a play button until pressed; only then does the page create the YouTube or Vimeo player, which receives the visitor's address, so nothing needs consent before ← see [[docs/flows/rich-text]] → apps/web/src/shared/media/embed.ts
├── 7. A signed-in admin → Better Auth's session row keeps the admin's IP and user agent, unhashed; visitors never sign in ← see [[docs/flows/auth]] → packages/db/src/schema/auth.ts
└── 8. Told → the privacy page says all of this, and what the browser keeps (theme, motion, the radio's flags in local storage, its song in session storage; no cookie for visitors); a change here changes its messages too ← see [[docs/flows/pages]] → apps/web/src/pages/privacy.astro
```

Whole files, for a change outside the symbols the nodes name:

- `apps/api/src/shared/hash.ts`

## The hash

Where a hash is kept (a message's sender, analytics), it is salted with `BETTER_AUTH_SECRET`, so it cannot be reversed or recomputed without it. The presence tag is an unsalted SHA-256 of the IP (`apps/api/src/modules/live/live-visitors.ts#visitorTag`), reversible for IPv4, so it is held only on the open socket and never stored. The browser stores nothing for analytics: no cookie, no local storage.

## Videos

The renderer stores a video as a facade (`a.embed-facade` inside `figure.embed`): the video's title, its host's name and a play mark, linking to the video's page, with no thumbnail, since a thumbnail would come from the host too. The page's script turns a press into the player: an `<iframe>` on `youtube-nocookie.com` or `player.vimeo.com` (`dnt=1`), sandboxed, with `autoplay` so one press plays. Until then no request leaves for either host, which is why the privacy page can say there is nothing to consent to; it says what pressing play does (`privacy_video_*`), and its hosting paragraph names a played video as the one other thing a page may load from elsewhere. Without JavaScript the link opens the video on its own site, and a modified click (a new tab) does the same.
