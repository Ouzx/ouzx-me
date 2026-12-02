# Categories and tags

```tree
Taxonomy: categories (one per post, nestable), tags (many, on posts and projects) and series (ordered runs of posts), each translated and managed in the admin; ouzx.me shows categories and tags as labels, never as filters
├── 1. Managed → the admin lists every term with all its translations; a name and a slug per language, the slug following the name until edited ← see [[docs/flows/admin]] → apps/web/src/modules/admin/taxonomy/taxonomy-page.tsx
├── 2. Saved → create, replace and delete, each guarded by its permission ← see [[docs/request]] → apps/api/src/modules/taxonomy/taxonomy.routes.ts#taxonomyRoutes
│   ├── Validated → names, slugs and unique locales; a category may have a parent and a position → packages/validators/src/taxonomy.ts#categoryInputSchema
│   ├── Written → the term and its translations in one batch → apps/api/src/modules/taxonomy/taxonomy.repository.ts#createCategory
│   ├── A tag → apps/api/src/modules/taxonomy/taxonomy.repository.ts#createTag
│   ├── A series → a title and a slug per language; a post picks one and its part number in the post editor (ADR-043) → apps/api/src/modules/taxonomy/taxonomy.repository.ts#createSeries
│   └── Purged → terms are embedded in post and project payloads, so a change purges `taxonomy`, `posts` and `projects` ← see [[docs/flows/http-cache]] → apps/api/src/modules/taxonomy/taxonomy.service.ts
├── 3. Listed → `GET /api/taxonomy`, in the asked language, with each term's slug in every language → apps/api/src/modules/taxonomy/taxonomy.service.ts#listPublic
│   ├── No page of ouzx.me calls it; the admin reads its own list
│   └── Filters → `GET /api/posts` still takes `?category=` and `?tag=`; the web app sends neither → apps/api/src/modules/post/post.repository.ts#listPublished
├── 4. Shown → as labels that link nowhere: no page lists a category's or a tag's documents
│   ├── A post's page → its category on a divider's manila tab, its tags as label-maker tags, among its facts → apps/web/src/modules/blog/PostPage.astro
│   ├── A project's page → its tags as labels among the tape's facts → `apps/web/src/pages/portfolio/[slug].astro`
│   ├── The study → the three newest cassettes carry their tags; the spines in the rack carry none ← see [[docs/house#The study]] → apps/web/src/modules/home/rooms/WritingRoom.astro
│   ├── A label → white capitals punched into coloured tape, the colour picked from the term's slug, the same everywhere → apps/web/src/shared/set/LabelTag.astro
│   ├── Feeds and structured data → a post's tags as its feed categories; a post's and a project's tags as their JSON-LD keywords → apps/web/src/modules/discovery/feed.ts
│   │     apps/web/src/shared/seo/json-ld.ts#blogPostingNode, apps/web/src/shared/seo/json-ld.ts#projectNode
│   └── The old filter pages → `/blog/category/<slug>` and `/blog/tag/<slug>` move for good to the study on the home page ← see [[docs/request]] → apps/web/src/middleware.ts#onRequest
└── 5. Stored → category, tag and series tables, each with a translation table unique per language and slug ← see [[docs/flows/database]] → packages/db/src/schema/taxonomy.ts
```

Whole files, for a change outside the symbols the nodes name:

- `apps/api/src/modules/taxonomy/taxonomy.routes.ts`
- `packages/validators/src/taxonomy.ts`
- `apps/api/src/modules/taxonomy/taxonomy.repository.ts`
- `apps/api/src/modules/taxonomy/taxonomy.service.ts`
- `apps/web/src/modules/blog/PostPage.astro`
- `apps/web/src/shared/set/LabelTag.astro`

## Shown

The house replaced the blog's index and its category and tag pages (ADR-036, the update of 2026-11-13 on pages and transitions): tags and categories became labels, and the old addresses redirect to the study. The public listing and the API's filters are still there, unused by the web app.

## Stored

A category's parent is a self-reference (`parentId`); deleting a term deletes its translations and its links to documents, never the documents.
