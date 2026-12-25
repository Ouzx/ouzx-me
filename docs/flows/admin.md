# The admin console

```tree
Legend: ① must read
Admin: a private, client-side app at /admin where the owner and editors manage content in both languages, behind one server-side session check, and never cached
├── 1. ① Entered → every admin URL lands on one Astro page that checks the session on the server before anything renders → `apps/web/src/pages/admin/[...path].astro` ← see [[docs/flows/auth]]
│   ├── Signed out → the sign-in page: GitHub or a passkey, on paper under the station mark → apps/web/src/modules/admin/sign-in.tsx#SignIn
│   ├── The shell → the site's tokens and theme script, the console in Jost with the serif kept for the document, no site chrome, no beacon or presence socket, `noindex`, `private, no-store` → apps/web/src/modules/admin/AdminLayout.astro
│   └── The app → mounted client-only, with the user, language, base path and a link back to the site → apps/web/src/modules/admin/admin-app.tsx#AdminApp
├── 2. The app → a data cache, a router and toasts scoped to the signed-in user
│   ├── Data → React Query, fresh for 30 seconds, refetched on focus; every failed write toasts the API's localized problem once ← see [[docs/flows/errors]]
│   ├── Context → the user, the language, the base path and `can` for permission checks → apps/web/src/modules/admin/context.tsx#useAdmin
│   ├── The clients → Better Auth's browser client and the typed API client → apps/web/src/modules/admin/auth-client.ts#authClient
│   └── Queries → one place per resource, invalidated by its first key segment → apps/web/src/modules/admin/api.ts#queries
├── 3. Routes → a code-based tree whose loaders prime the data, so hovering a link fetches the next screen → apps/web/src/modules/admin/router.tsx#createAdminRouter
│   ├── ① Guards → a URL the role cannot use redirects to the dashboard before it loads; `new` needs the create permission
│   └── Chunks → every screen but the dashboard is its own chunk, loaded on demand
├── 4. The frame → service mode: a patch bay on large screens, a drawer on small ones; navigation shows only what the role may open, and a user menu holds the account and sign-out → apps/web/src/modules/admin/components/shell.tsx#Shell
├── 5. Screens
│   ├── Dashboard → the last seven days' views and visitors, the live count, quick actions and the latest posts → apps/web/src/modules/admin/dashboard.tsx#Dashboard
│   ├── Posts and projects → one list page, one table, a confirmed delete → apps/web/src/modules/admin/components/documents-page.tsx ← see [[docs/publishing]]
│   ├── Site → the living room's words (`hero`) and the study's now note (`now`), in English and Turkish → apps/web/src/modules/admin/site/site-page.tsx#SitePage ← see [[docs/flows/site-content]]
│   ├── Taxonomy → apps/web/src/modules/admin/taxonomy/taxonomy-page.tsx ← see [[docs/flows/taxonomy]]
│   ├── Media → apps/web/src/modules/admin/media/media-page.tsx ← see [[docs/flows/media]]
│   ├── ① Inbox → the garden's messages, for the owner only → apps/web/src/modules/admin/inbox/inbox-page.tsx ← see [[docs/contact]]
│   ├── ① Stats → apps/web/src/modules/admin/stats/stats-page.tsx ← see [[docs/flows/analytics]]
│   └── ① Account → the signed-in user's passkeys, added, listed and removed → apps/web/src/modules/admin/account/account-page.tsx#AccountPage
├── 6. The editor → one form for a post or a project, owning the whole draft (the page's own fields too), with a tab per language → apps/web/src/modules/admin/components/document-form.tsx ← see [[docs/flows/rich-text]]
│   ├── Saved → the wire body is inferred from the API's own route types → apps/web/src/modules/admin/posts/post-editor-page.tsx
│   ├── Field problems → the API's issues keyed by path, shown beside the field → apps/web/src/modules/admin/components/document-form.tsx#issuesFrom
│   ├── A project's logo → a second media slot under the cover, images only: what stands for the project on its tape and on the television → apps/web/src/modules/admin/projects/project-editor-page.tsx#ProjectEditorPage
│   ├── A post's sidebar → its category and its series with a part number, each a select with none by default, and the projects it is about, checked in a list as tags are (ADR-054) → apps/web/src/modules/admin/posts/post-editor-page.tsx#PostEditor
│   ├── Preview → under Save, for the open tab's saved translation, opens the public page in a new tab (ADR-046) → apps/web/src/modules/admin/components/document-form.tsx#PreviewButton ← see [[docs/publishing]]
│   ├── The body → the Tiptap editor; inside a code block the toolbar adds a language select, inside a table its row and column tools → apps/web/src/modules/admin/editor/rich-text-editor.tsx
│   └── Unsaved work → never lost: leaving asks first and a copy is kept in this browser until it is saved, then offered back → apps/web/src/modules/admin/components/kept-draft.tsx#useKeptDraft
│       ├── Leaving → the browser's prompt when the tab closes, a dialog for a link inside the admin; a save that moves a new document to its own URL is not leaving
│       ├── Kept → `localStorage` under `orkide:draft:<kind>:<id or new>`, written 400 ms after the last change, removed once the draft matches what is saved
│       ├── Offered → on the next visit, a restore or discard choice with the copy's time; restoring remounts the editors
│       └── The site's words → the same guard over every unsaved section, kept as one copy → apps/web/src/modules/admin/site/site-page.tsx#SitePage
└── 7. Shared pieces → page frames, query boundaries and stat tiles
    ├── Frames and boundaries → Suspense with a skeleton, an error boundary with a retry that also resets the query error → apps/web/src/modules/admin/components/page.tsx#QueryBoundary
    ├── Status → apps/web/src/modules/admin/components/status-badge.tsx
    ├── Tables → apps/web/src/modules/admin/components/document-table.tsx#DocumentTable
    └── Confirmation → an icon button that asks first → apps/web/src/modules/admin/components/confirm-delete.tsx#ConfirmDelete
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/modules/admin/sign-in.tsx`
- `apps/web/src/modules/admin/admin-app.tsx`
- `apps/web/src/modules/admin/context.tsx`
- `apps/web/src/modules/admin/auth-client.ts`
- `apps/web/src/modules/admin/api.ts`
- `apps/web/src/modules/admin/router.tsx`
- `apps/web/src/modules/admin/components/shell.tsx`
- `apps/web/src/modules/admin/dashboard.tsx`
- `apps/web/src/modules/admin/site/site-page.tsx`
- `apps/web/src/modules/admin/account/account-page.tsx`
- `apps/web/src/modules/admin/components/document-form.tsx`
- `apps/web/src/modules/admin/projects/project-editor-page.tsx`
- `apps/web/src/modules/admin/components/page.tsx`
- `apps/web/src/modules/admin/components/document-table.tsx`
- `apps/web/src/modules/admin/components/confirm-delete.tsx`

## Entered

The site serves English only, so the admin is `/admin` in English; `/tr/admin` moves there like any Turkish address ([[docs/request]]). Turkish stays in what the admin edits: every document and every site section has its Turkish text beside the English.

## The app

The router and the nav share one permission table with the API (`hasPermission`), so the UI only offers actions that will succeed; the API enforces it again on every request.

## Routes

| Path | Needs |
| --- | --- |
| `/` | any role |
| `/site` | `site` read |
| `/posts`, `/posts/$id` | `post` read (create for `new`) |
| `/projects`, `/projects/$id` | `project` read (create for `new`) |
| `/taxonomy` | `taxonomy` read |
| `/media` | `media` read |
| `/inbox` | `message` read |
| `/stats` | `stats` read |
| `/account` | any role |

## Screens

The traffic meter is `apps/web/src/modules/admin/stats/traffic-chart.tsx` and the live count `apps/web/src/modules/admin/stats/live-visitors.tsx` ([[docs/flows/live-visitors]]); the media thumbnails and helpers are `apps/web/src/modules/admin/media/media-utils.ts`.

## Site

The editor lists every section the API returns, in either language, and saves one section at a time; a saved section can be reset to its shipped text. ouzx.me has two sections, `hero` and `now`: Orkide's `stack`, `inside` and `derive` are gone from the schema (2026-12-02). The section and field names are in `apps/web/src/modules/admin/site/labels.ts`, the form drawn from each section's JSON Schema in `apps/web/src/modules/admin/site/schema-form.tsx`.

## The editor

Media in a document is chosen from the library with the picker, so covers and images always point at stored files ([[docs/flows/media]]).

## A project's logo

The logo is the project's `logoMediaId`, a media reference that falls back to none when its file is deleted; the cover above it takes an image or a video.
