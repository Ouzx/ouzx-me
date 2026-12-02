# A project on tape

```tree
Legend: ① must read
A project on tape: a project's page is its tape in the VCR, in the den; the set plays it chapter by chapter while its text reads beside it on a sheet (`apps/web/src/pages/portfolio/[slug].astro`)
├── 1. The page → the project by its slug, with every project to know its place on the shelf → apps/web/src/modules/portfolio/portfolio.data.ts#getProject
│   ├── None → the off-air 404 ← see [[docs/offair]]
│   ├── .md, or `Accept: text/markdown` → the Markdown, with where it came from → apps/web/src/shared/lib/markdown.ts#markdownResponse
│   ├── The posts about it → the list endpoint with `?project=` (ADR-041) → apps/web/src/modules/blog/blog.data.ts#listPosts
│   └── Cached under projects and posts → so any write to either purges it; it varies on `accept` ← see [[docs/flows/http-cache]] → apps/web/src/shared/lib/cache.ts#cachePage
├── 2. The tape → its H2s are the chapters, the counter runs at reading speed → apps/web/src/modules/portfolio/tape.ts#toTape
│   ├── The counter → `h:mm:ss`, the same on the server and in the deck → apps/web/src/modules/portfolio/tape.ts#counter
│   └── The programme → the chapters, the title, the first line of the summary, the logo, the colourway from its place on the shelf, as a JSON island → apps/web/src/modules/portfolio/programme.ts#readProgramme
├── 3. The set and the deck → the tube's still is the cover; eject is a link back to the den; on phones a bar keeps the counter and the keys → apps/web/src/modules/portfolio/Player.astro
│     the tape flies into the slot from the den on the way in (apps/web/src/shared/transitions/transition-script.ts#transitionScript)
├── 4. The sheet → the title, summary, dates, links, runtime and tags as labels, then the body, each chapter marked → `apps/web/src/pages/portfolio/[slug].astro`
│   └── From the blog → after the end of the tape, the posts about the project, each on its cassette as in the study; none, no row
├── 5. The deck → plays from the moment the page opens, while motion is allowed → apps/web/src/modules/portfolio/vcr.ts
│   ├── PLAY → stops the tape and plays it on from where it stopped
│   ├── The chapter keys and the channel dial → wind to the chapter before or after and bring it into view
│   ├── Reading and scrolling → leave the tape be: it keeps its own time
│   └── A page swapped in or out → the deck starts again or cleans up ← see [[docs/router]]
├── 6. The picture → after first paint, while motion is allowed: a blue screen while the deck loads, then the chapter the tape is in → apps/web/src/modules/portfolio/vcr-tv.ts#switchOn
│   ├── The scenes → a title card, then one per chapter → apps/web/src/modules/portfolio/scenes.ts#scenesOf
│   ├── hyper-sync's tape → its LED strip lights the wall and a remote picks the effect → apps/web/src/modules/portfolio/hyper-sync.ts#attach
│   └── The motion key → off stops the tape and the picture, on plays them again ← see [[docs/house#The switches]]
└── 7. ① Budget → the deck, then its set and hyper-sync's strip after first paint, 13 kB in all → apps/web/.size-limit.json
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/modules/portfolio/vcr.ts`
- `apps/web/src/modules/portfolio/vcr-tv.ts`
- `apps/web/src/modules/portfolio/scenes.ts`
- `apps/web/src/modules/portfolio/hyper-sync.ts`
- `apps/web/src/modules/portfolio/programme.ts`
- `apps/web/src/modules/portfolio/tape.ts`
- `apps/web/src/modules/portfolio/portfolio.css`

## The page

The page asks for the project and the list of projects together; the tape's place on the shelf gives its number ("tape 2 of 5") and the colour it shows on the set, and the next tape follows it. The project's JSON-LD is a `CreativeWork` with a breadcrumb from the home page ([[docs/flows/seo-discovery]]).

## The programme

A JSON island: `<` is escaped so no title can close the script element. The words on the set are rendered on the server and passed in it, so no message catalog ships to the client.

## The deck

The counter runs a second a second. Further than three seconds into a chapter, the previous key winds back to that chapter's start.
