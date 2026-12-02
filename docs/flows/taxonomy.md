# Categories and tags

```tree
Taxonomy: categories (one per post, nestable), tags (many, on posts and projects) and series (ordered runs of posts), each translated and managed in the admin; on ouzx.me a category is a kind of tape and a tag a label, each with its rack in the tape library
├── 1. Managed → the admin lists every term with all its translations; a name and a slug per language, the slug following the name until edited ← see [[docs/flows/admin]] → apps/web/src/modules/admin/taxonomy/taxonomy-page.tsx
├── 2. Saved → create, replace and delete, each guarded by its permission ← see [[docs/request]] → apps/api/src/modules/taxonomy/taxonomy.routes.ts#taxonomyRoutes
│   ├── Validated → names, slugs and unique locales; a category may have a parent and a position → packages/validators/src/taxonomy.ts#categoryInputSchema
│   ├── Written → the term and its translations in one batch → apps/api/src/modules/taxonomy/taxonomy.repository.ts#createCategory
│   ├── A tag → apps/api/src/modules/taxonomy/taxonomy.repository.ts#createTag
│   ├── A series → a title and a slug per language; a post picks one and its part number in the post editor (ADR-043) → apps/api/src/modules/taxonomy/taxonomy.repository.ts#createSeries
│   └── Purged → terms are embedded in post and project payloads, so a change purges `taxonomy`, `posts` and `projects` ← see [[docs/flows/http-cache]] → apps/api/src/modules/taxonomy/taxonomy.service.ts
├── 3. Listed → `GET /api/taxonomy`, in the asked language, with each term's slug in every language → apps/api/src/modules/taxonomy/taxonomy.service.ts#listPublic
│   ├── The tape library → its kinds in their order and a term's page by its slug; the admin reads its own list → apps/web/src/modules/blog/blog.data.ts#findTerm
│   └── Filters → `GET /api/posts` still takes `?category=` and `?tag=`; the library narrows every post it holds instead, so its counts come from the same list → apps/api/src/modules/post/post.repository.ts#listPublished
├── 4. Shown → as the kinds of tape and the labels of the tape library
│   ├── The kinds → `/blog/category/<slug>`: manila dividers with each kind's tape colours and how many it holds; a kind with no post is left off, its page still answers ← see [[docs/publishing#The tape library]] → apps/web/src/modules/blog/Archive.astro
│   ├── A kind's tape → learnings, experiments, discoveries and project notes each a shell and a stripe of their own, by the English slug → apps/web/src/shared/set/cassette-look.ts#KINDS
│   ├── The labels → `/blog/tag/<slug>`: every tag on a published post, the most used first → `apps/web/src/pages/blog/tag/[slug].astro`
│   ├── A post's page → its category on a divider's manila tab, its tags as label-maker tags, among its facts, each a link to its rack → apps/web/src/modules/blog/PostPage.astro
│   ├── A project's page → its tags as labels among the tape's facts → `apps/web/src/pages/portfolio/[slug].astro`
│   ├── The study → the three newest cassettes carry their tags; the spines in the rack carry none ← see [[docs/house#The study]] → apps/web/src/modules/home/rooms/WritingRoom.astro
│   ├── A label → white capitals punched into coloured tape, the colour picked from the term's slug, the same everywhere → apps/web/src/shared/set/LabelTag.astro
│   ├── Feeds and structured data → a post's tags as its feed categories; a post's and a project's tags as their JSON-LD keywords → apps/web/src/modules/discovery/feed.ts
│   │     apps/web/src/shared/seo/json-ld.ts#blogPostingNode, apps/web/src/shared/seo/json-ld.ts#projectNode
│   ├── A kind or a label that is gone → the library, a 301 cached under `taxonomy`, so a term that takes the slug again is reached → `apps/web/src/pages/blog/category/[slug].astro`
│   └── An old Turkish address → the same term's English rack, by its alternates; gone, the library → apps/web/src/modules/blog/terms.ts#englishRack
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

The house replaced the blog's index and its category and tag pages in its first round (ADR-036); the tape library brings them back in the house's look (ADR-049). The blog's kinds are its categories (`learnings`, `experiments`, `discoveries`, `project-notes`), each a tape of its own make; a category outside them (Engineering, say) or no category gives a post a tape picked from its id, as every post had before. The API's `?category=` and `?tag=` filters stay, unused by the web app: the library loads every post once and narrows it, so a page shows every kind's count.

## Stored

A category's parent is a self-reference (`parentId`); deleting a term deletes its translations and its links to documents, never the documents.
