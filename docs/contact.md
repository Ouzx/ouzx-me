# A message from the garden

```tree
A message from the garden: the message pad in every page's footer sends the owner a message, and the answer never waits on the email (apps/web/src/modules/contact/contact-form.tsx, apps/api/src/modules/contact/contact.service.ts)
├── 1. The pad → a React island, hydrated when the footer comes into view → apps/web/src/modules/contact/contact-form.tsx#ContactForm
│   ├── The contact-form flag off → a note in its place (apps/web/src/shared/components/SiteFooter.astro)
│   ├── Turnstile's challenge → a token; the send key waits for it → apps/web/src/modules/contact/turnstile.ts#useTurnstile
│   └── The browser validates first: the fields' limits mirror the API's schema
├── 2. Send → POST /api/contact → apps/api/src/modules/contact/contact.routes.ts#contactRoutes
│   ├── The flag off → 503 → apps/api/src/modules/contact/contact.routes.ts#submit
│   ├── Too many from one IP → 429 ← see [[docs/request#The API Worker]]
│   └── A field wrong → 422, each issue shown beside its field
├── 3. Accept → apps/api/src/modules/contact/contact.service.ts#submit
│   ├── The token not solved on this site → 403 → apps/api/src/shared/turnstile.ts#verifyTurnstile
│   ├── Stored, the IP only as a salted hash → apps/api/src/modules/contact/contact.repository.ts#create
│   └── A job queued → 202 → apps/api/src/core/jobs.ts#enqueue
├── 4. The job → apps/api/src/queue.ts#queue
│   ├── The owner emailed, replying to the sender, once per message → apps/api/src/modules/contact/contact.service.ts#notifyOwner
│   ├── The message gone, or refused for good → acknowledged and logged
│   └── Any other failure → retried with backoff, then the dead-letter queue
└── 5. The pad, after → sent: a thank-you │ failed: the problem's words and a fresh challenge
      the mailbox beside it follows the pad's state (apps/web/src/shared/components/footer/Mailbox.astro)
```

## Accept

The IP is hashed with a secret salt, so abuse can be correlated without an address ever being stored. The email goes to the queue so the answer never waits on, or fails because of, the email provider.

## The job

Messages are acknowledged one by one, so a failure never runs the rest of the batch again. The backoff doubles from 30 s up to an hour; the send carries an idempotency key per message, so a retry never sends twice.
