# A message from the garden

```tree
Legend: ① must read
① A message from the garden: the message pad in every page's footer sends the owner a message; it is stored, the owner is emailed in the background, and the owner triages it in the admin's inbox (apps/web/src/modules/contact/contact-form.tsx, apps/api/src/modules/contact/contact.service.ts)
├── 1. The pad → a React island, hydrated when the garden comes into view, so Turnstile loads only then → apps/web/src/modules/contact/contact-form.tsx#ContactForm
│   ├── The contact-form flag off, or the API down → a note in its place ← see [[docs/flows/feature-flags]] → apps/web/src/shared/components/SiteFooter.astro
│   ├── Cached for everyone → the footer is part of every page, a pure function of its URL; the site key and the labels are props ← see [[docs/flows/http-cache]]
│   ├── Labels → every string rendered on the server and passed down, so no message catalog ships to the client → apps/web/src/modules/contact/labels.ts#contactLabels
│   ├── Turnstile's challenge → a token; the send key waits for it; a token is single-use, so every failed send needs a fresh one → apps/web/src/modules/contact/turnstile.ts#useTurnstile
│   │   └── A challenge, when one is shown, lies over the disabled send key instead of pushing the garden down, and hides once solved, so it shifts nothing → apps/web/src/modules/contact/contact-form.tsx#ContactForm
│   └── The browser validates first: the fields' limits mirror the API's schema
├── 2. Send → `onSubmit`, not a form action, which would need an inline script the CSP blocks; POST /api/contact → apps/api/src/modules/contact/contact.routes.ts#contactRoutes
│   ├── The flag off → 503 → apps/api/src/modules/contact/contact.routes.ts#submit
│   ├── Too many from one IP → 429, the strict limit ← see [[docs/request#The API Worker]]
│   └── A field wrong → 422, each issue shown beside its field → packages/validators/src/contact.ts#contactInputSchema
│         name, address, an optional subject (the pad sends none), a message of 10 to 5000 characters, the language and the token
├── 3. Accept → apps/api/src/modules/contact/contact.service.ts#submit
│   ├── The token not solved on this site → 403 "Human verification failed" → apps/api/src/shared/turnstile.ts#verifyTurnstile
│   │   └── Test keys → their tokens report a placeholder hostname, so it is not checked for them
│   ├── Stored → the message, the sender's user agent, the IP only as a salted hash ← see [[docs/flows/visitor-privacy]] → apps/api/src/modules/contact/contact.repository.ts#create
│   └── A job queued → 202 → apps/api/src/core/jobs.ts#enqueue
├── 4. The job → apps/api/src/queue.ts#queue ← see [[docs/flows/jobs]]
│   ├── The owner emailed in English, the sender's language noted, replying to the sender, once per message → apps/api/src/modules/contact/contact.service.ts#notifyOwner
│   ├── The message gone, or refused for good → acknowledged and logged
│   └── Any other failure → retried with backoff, then the dead-letter queue
├── 5. The pad, after → sent: a thank-you │ failed: the problem's words and a fresh challenge ← see [[docs/flows/errors]]
│     the mailbox beside it follows the pad's state (apps/web/src/shared/components/footer/Mailbox.astro)
└── 6. Triaged → the owner reads the inbox in the admin, marks a message read, archived or spam, or deletes it ← see [[docs/flows/admin]]
    ├── The page → apps/web/src/modules/admin/inbox/inbox-page.tsx
    ├── List, mark, delete → each needs its own `message` permission, which only the owner has ← see [[docs/flows/auth]] → apps/api/src/modules/contact/contact.routes.ts
    └── The table → statuses `new`, `read`, `archived` and `spam` → packages/db/src/schema/engagement.ts#contactMessage
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/modules/contact/contact-form.tsx`
- `apps/web/src/modules/contact/labels.ts`
- `apps/web/src/modules/contact/turnstile.ts`
- `apps/api/src/modules/contact/contact.routes.ts`
- `packages/validators/src/contact.ts`
- `apps/api/src/shared/turnstile.ts`
- `apps/api/src/modules/contact/contact.service.ts`
- `apps/api/src/modules/contact/contact.repository.ts`
- `packages/db/src/schema/engagement.ts`

## Accept

The IP is hashed with a secret salt, so abuse can be correlated without an address ever being stored. The email goes to the queue so the answer never waits on, or fails because of, the email provider.

The siteverify call sends the secret, the token, a fresh idempotency key and the visitor's IP. A non-2xx answer or a failed result is a failed check.

## Stored

`list` omits the IP hash: it never leaves the server. Abuse is bounded by Turnstile; the rate limit is a soft first line (`docs/operations.md`).

## The job

Messages are acknowledged one by one, so a failure never runs the rest of the batch again. The backoff doubles from 30 s up to an hour; the send carries an idempotency key per message, so a retry never sends twice.

## The pad, after

The pad sends its language in the body, not as `?locale=`, so the API words a problem's title by the visitor's cookie or `Accept-Language`: a browser that prefers Turkish reads a Turkish title on the English site.
