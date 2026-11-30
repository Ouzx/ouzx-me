# Publishing a post

```tree
Publishing a post: the owner writes it in the admin; the API renders it, stores it in one batch and purges what showed the old one; readers find it in the study (apps/api/src/modules/post/post.service.ts)
├── 1. The editor → apps/web/src/modules/admin/posts/post-editor-page.tsx#PostEditor
│     each language's title, slug, summary and rich text, a cover, a category and tags (apps/web/src/modules/admin/components/document-form.tsx#DocumentForm)
│   └── Save → a new post is created, one that exists replaced; a field the API refuses → its message beside it
├── 2. The route → a permission for each write, and one more to publish or schedule → apps/api/src/modules/post/post.routes.ts#postRoutes
│     owners and editors publish, viewers only read (apps/api/src/core/middleware/auth.ts#assertPermission)
├── 3. The write → apps/api/src/modules/post/post.service.ts#update
│     a new post the same way (apps/api/src/modules/post/post.service.ts#create)
│   ├── Each translation rendered once: HTML, Markdown, reading time → apps/api/src/shared/documents.ts#renderTranslations
│   │   └── A node the renderer doesn't know → 422 on that translation's content
│   ├── Its status → published, keeping its first date; scheduled; or a draft → apps/api/src/shared/documents.ts#toPublication
│   └── The post, its translations and its tags in one D1 batch → apps/api/src/modules/post/post.repository.ts#update
├── 4. The caches purged → the posts tag → apps/api/src/core/cache.ts#purge
│   ├── The API's answers under it, in every data center
│   └── The tag reported back, so the web Worker purges its pages ← see [[docs/request#The web Worker]]
├── 5. Scheduled → the cron publishes what came due, every five minutes → apps/api/src/scheduled.ts#scheduled
│     apps/api/src/modules/post/post.service.ts#publishDue; the cron can't purge the web Worker's pages, which catch up within their 5 fresh minutes
└── 6. Read → `apps/web/src/pages/blog/[slug].astro`
    ├── The post by its slug → apps/web/src/modules/blog/blog.data.ts#getPost
    │   └── None → the test card's 404
    ├── .md, or `Accept: text/markdown` → the Markdown, with where it came from → apps/web/src/shared/lib/markdown.ts#markdownResponse
    └── The page → its cassette in the deck, the post on a sheet beside it, each H2 a track → apps/web/src/modules/blog/tracks.ts#sideA
          apps/web/src/modules/blog/PostPage.astro; the study on the home page lists it ← see [[docs/house#The study]]
```

## The route

| Write | Needs |
| --- | --- |
| Create | `post: create`, and `post: publish` when its status is published or scheduled |
| Replace | `post: update`, and `post: publish` likewise |
| Delete | `post: delete` (owners only) |

## The caches purged

`purge` purges the API's own responses and reports the tags on the answer; the web Worker purges the rendered pages carrying them ([[docs/request#The web Worker]]). Locally, Miniflare emulates no Workers Cache, so there is nothing to purge.

## Read

The page caches under `posts`, so any write to a post purges it. The same URL serves Markdown to a client that asks for it, so it varies on `accept`.
