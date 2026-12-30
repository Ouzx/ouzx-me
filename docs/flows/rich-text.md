# A document's body

```tree
Rich text: a Tiptap document is the one source of truth, and everything readers see is derived from it by the same extension set the editor uses (packages/content)
├── 1. The shape → a ProseMirror document, checked on the wire for the types it may hold, for safe links and for allowed videos → packages/db/src/rich-text.ts#richTextDocumentSchema
│   ├── Recursion → one lazy node reference, so the OpenAPI generator can name it instead of expanding it forever → packages/db/src/rich-text.ts#richTextNodeReference
│   └── Links and videos → `http`, `https`, `mailto` or a relative URL, `javascript:` and `data:` rejected; an embed only from an allowed host → packages/validators/src/common.ts#safeRichTextDocumentSchema
├── 2. The extensions → StarterKit, an image node backed by the media library, tables and four blocks of Orkide's own, shared by the editor and every renderer → packages/content/src/extensions.ts#contentExtensions
│   ├── Why one set → editing with one and rendering with another would silently drop content
│   ├── Links → the editor and the validators apply the same rule → packages/content/src/extensions.ts#isSafeHref
│   ├── Images → a media id, intrinsic size and alt, so a render can pick variants and avoid layout shift → packages/content/src/extensions.ts#MediaImage
│   ├── Tables → Tiptap's table, without resizing; the render drops widths and alignment (inline styles) (ADR-042)
│   ├── Callouts → a note or a warning around blocks → packages/content/src/extensions.ts#Callout
│   ├── Collapsible sections → a plain-text summary and blocks, open while edited → packages/content/src/extensions.ts#Details
│   ├── Footnotes → plain text kept where it is referenced → packages/content/src/extensions.ts#Footnote
│   └── Videos → a host and an id, never a URL; YouTube (no-cookie) and Vimeo only, in a sandboxed iframe → packages/content/src/extensions.ts#Embed
│       ├── The allow-list → the same check in the editor, the validators and the renderer → packages/content/src/extensions.ts#isSafeEmbed
│       ├── Pasted addresses → a watch, share, shorts or player URL becomes a host and an id → packages/content/src/extensions.ts#parseEmbedUrl
│       └── The CSP → `frame-src` names the two players → apps/web/astro.config.ts
├── 3. Edited → the admin's editor, a toolbar over the same extensions, with images chosen from the media library ← see [[docs/flows/admin]] → apps/web/src/modules/admin/editor/rich-text-editor.tsx
│   ├── A code block's language → picked from a short list, stored on the block → packages/content/src/extensions.ts#CODE_LANGUAGES
│   ├── Blocks → a table with its row and column tools, a callout and its kind, a collapsible section, a footnote and a video, the last two from a small dialog
│   └── No injected style → Tiptap's own `<style>` is off (`injectCSS: false`), since the hashed CSP refuses it; the editor's look comes from `prose-orkide` ← see [[docs/security]]
├── 4. Rendered on save → HTML, Markdown and a reading time, pure and DOM-free ← see [[docs/publishing]] → packages/content/src/render.ts#renderDocument
│   ├── Reading time → words per 220 per minute, rounded up, never below one, charts left out → packages/content/src/render.ts#readingTime
│   ├── Code blocks → highlighted on the server as `hljs-*` classes, so no highlighter reaches the browser; an unknown language is a plain block (ADR-040) → packages/content/src/highlight.ts#renderCodeBlock
│   ├── Charts → a `chart` block drawn as SVG with its data as a table (ADR-055) ← see [[docs/flows/charts]] → packages/content/src/chart/render.ts#renderChart
│   ├── Trees → a `tree` block (a plain-text tree as treefy writes one) becomes nested lists the house draws with rails and dots; text that isn't a tree stays a plain block → packages/content/src/tree.ts#renderTree
│   ├── Orkide's blocks → native `<details>`, numbered footnotes listed at the end, tables in a scrolling frame, no inline style anywhere (ADR-042)
│   ├── Markdown → each extension's own Markdown rules, so a document read back from its Markdown is the same document → packages/content/src/render.ts#toMarkdown
│   ├── Read from Markdown → the content import's way in; validated like any other input → packages/content/src/render.ts#fromMarkdown
│   └── Re-rendered → when the renderer changes, stored bodies are derived again by a script ← see [[docs/operations]] → apps/api/scripts/rerender-documents.ts
├── 5. Read → the stored HTML split at its H2s, each with an anchor and a start in seconds of reading ← see [[docs/publishing]]
│   ├── A post → its cassette's tracks, the reading time shared out by words → apps/web/src/modules/blog/tracks.ts#sideA
│   └── A project → its tape's chapters and running time → apps/web/src/modules/portfolio/tape.ts#toTape
└── 6. Slugs → a title becomes a URL slug, transliterating Turkish and other accented letters → packages/content/src/slug.ts#slugify
    ├── The rule → lowercase ASCII, digits and single dashes, at most 96 characters → packages/content/src/slug.ts#SLUG_PATTERN
    └── Used by → the validators, the admin's forms while a title is typed, and the anchors of tracks and chapters ← see [[docs/flows/types-contract]]
```

Whole files, for a change outside the symbols the nodes name:

- `packages/db/src/rich-text.ts`
- `packages/validators/src/common.ts`
- `packages/content/src/extensions.ts`
- `packages/content/src/render.ts`
- `packages/content/src/slug.ts`

## The shape

Content is stored as JSON (`content`), with `html` and `markdown` derived columns beside it ([[docs/flows/database]]). The wire schema accepts any node shape; the renderer knows the editor's node and mark types and throws on anything else, which the API turns into a 422.

## Rendered on save

`renderDocument` is platform-agnostic, so it runs in Workers, Node and browsers. The Markdown also feeds the `.md` alternate of every document page and `llms-full.txt` ([[docs/flows/seo-discovery]]).

A chart's number format and its table's name are in the translation's locale, which `renderDocument` takes; without one it writes the base locale.

## Code blocks

highlight.js with only the bundled grammars: TypeScript (also `tsx`), JavaScript (also `jsx`), JSON, Bash (also `shell`, `sh`), CSS, HTML (XML), SQL, Rust, Python, YAML, TOML (INI), diff and Markdown. A known block becomes `<pre tabindex="0"><code class="language-<id>">` with tokens as `<span class="hljs-…">`; the house colours them on its dark code sheet (`packages/ui/src/styles/globals.css`, under `.prose-orkide pre`). Every block, known or not, is focusable (`tabindex="0"`, like `.table-scroll`), so a keyboard can scroll a line wider than the sheet (axe `scrollable-region-focusable`); the house draws its ring off the set's bezel (`pre:focus-visible`). The Markdown keeps the fence and its language.

## Trees

A block whose language is `tree` holds a plain-text tree as treefy writes one: a root line, then a line a node, its rails `│   ` (or four spaces) a level and `├── ` or `└── ` before its text. It becomes `<ul class="tree">`, each node an `<li>` with `<div class="tree-node">`: its name (`tree-name`), what it says after ` → ` (`tree-desc`, after a `·` screen readers skip), the lines with no branch that run on under it (`tree-note`), `code` spans kept, then its children in a nested `<ul>`. Plain nested lists read as a tree without CSS, in a feed too; the house draws them as treefy does, in ink on the paper (`packages/ui/src/styles/globals.css`, under `.prose-orkide .tree`). A tree wraps under its own text instead of scrolling sideways. Text that isn't a tree (no root line, or a level skipped) stays a plain code block, and the Markdown keeps the `tree` fence either way.

## Orkide's blocks

| Block | Stored as | HTML (the class contract a skin styles) | Markdown |
| --- | --- | --- | --- |
| Code block | `codeBlock` with `language` | `<pre tabindex="0"><code class="language-<id>">` with `hljs-*` spans, focusable to scroll by keyboard, with a `:focus-visible` ring | a fence one backtick longer than the longest backtick run inside, three at least, so a fence in the code reads back as code |
| Chart | `codeBlock` with `language: chart` | `<figure class="chart chart-<type>">` ([[docs/flows/charts]]) | the same fence |
| Table | `table` › `tableRow` › `tableHeader` / `tableCell` › blocks | `<div class="table-scroll" tabindex="0"><table><tbody>…`, `colspan`/`rowspan` kept, widths and alignment dropped | a GFM table; merged cells come out split, so content export leaves such a document out |
| Callout | `callout` with `kind: note \| warning`, around blocks | `<div class="callout callout-note" data-callout="note" role="note">` | GitHub's alert, `> [!NOTE]` or `> [!WARNING]` |
| Collapsible section | `details` › `detailsSummary` (plain text) + blocks | `<details class="details"><summary>…</summary>…</details>`, closed | the same HTML, with Markdown inside |
| Footnote | inline `footnote` with `text` | `<sup class="footnote-ref"><a href="#fn-1" id="fnref-1" role="doc-noteref">1</a></sup>`, then `<section class="footnotes" role="doc-endnotes"><ol><li id="fn-1">…` with a `↩` back link | Pandoc's inline note, `^[text]` |
| Video | `embed` with `provider: youtube \| vimeo`, `videoId`, `title` | a click-to-load facade, `<figure class="embed" data-embed="youtube" data-video="<id>"><a class="embed-facade" href="<the video's page>" data-player data-provider data-title><span class="embed-play" aria-hidden="true"></span><span class="embed-title">…</span><span class="embed-provider">YouTube</span></a></figure>`; pressing it puts the sandboxed player in its place, `youtube-nocookie.com/embed/<id>` or `player.vimeo.com/video/<id>?dnt=1` ([[docs/flows/visitor-privacy]]) | an image of the video's page, `![title](https://www.youtube.com/watch?v=<id>)`, which reads back as a video |

The editor shows a video's player itself (its `renderHTML`), while pages get the facade: the static renderer maps `embed` to it, and `apps/web/src/shared/media/embed.ts`, loaded by the post's and the project's pages, puts the player in its place on a press (labelled from the body's `data-play`). The editor shows a collapsible section open, as plain blocks (`[data-details]`), since a native `<details>` folds while its summary is typed in; the page gets the native element. The sandbox allows scripts, the player's own origin, presentation and pop-ups (to open the video on its site); `allow` grants encrypted media, fullscreen and picture-in-picture.

The house draws these blocks on its paper (`packages/ui/src/styles/globals.css`, under `.prose-orkide`), in both lights: a table ruled like a typed ledger, in ink top and bottom with dashed rules between its rows; a callout as a slip set into the sheet with a pilot lamp lit at its corner, the signal's red with an `i` for a note, the amber with a `!` for a warning; a folded section as a strip whose plus turns into a cross; a video as a little television, its dark screen in the set's bezel with faint scan lines and the host's name glowing in its corner like a channel's sign; footnote numbers in the signal's ink.

## Re-rendered

The HTML is stored, so a renderer change reaches old documents only when they are derived again: `pnpm --filter @orkide/api db:rerender --local` (or `--remote`) re-renders every translation of every post and project from its JSON, writes only the rows whose output changed and that were not saved again after it read them (`updated_at` unchanged), and prints how many it wrote and skipped. Purge `posts` and `projects` afterwards ([[docs/operations]]).
