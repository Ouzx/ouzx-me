# Media

```tree
Media: the few files that must live outside a page, drawn from the living room's tokens, then served at stable URLs
├── The pipeline ← see [[docs/flows/brand-assets]]
│   ├── 1. `brand` → draws the brand originals from the skin's tokens into `design/incoming/` → apps/web/scripts/brand.ts
│   ├── 2. `capture` → photographs the live site for the README into `design/incoming/readme/` → apps/web/scripts/capture.ts
│   └── 3. `media` → turns `design/incoming/` into the served files → apps/web/scripts/media.ts
├── The assets
│   ├── `favicon` → the browser tab → apps/web/public/favicon.svg, apps/web/public/favicon.ico
│   ├── `app-icon` → the Apple touch icon and the installable app icons → apps/web/public/apple-touch-icon.png, apps/web/public/icon-192.png, apps/web/public/icon-512.png
│   ├── `og-default` → the link preview of every page without its own → apps/web/public/media/og-default.jpg
│   ├── `og-blog` → the link preview of the blog → apps/web/public/media/og-blog.jpg
│   ├── `og-portfolio` → the link preview of the portfolio → apps/web/public/media/og-portfolio.jpg
│   ├── `og-jcard`, `og-jcard-<kind>` → the blank J-card a post's own link preview is written on → apps/web/public/media/og-jcard.png
│   ├── `og-sleeve-1` to `og-sleeve-4` → the blank sleeve a project's own link preview is printed on → apps/web/public/media/og-sleeve-1.png
│   ├── `email-header` → the transactional email banner → apps/web/public/media/email-header.jpg
│   ├── `portrait` → JSON-LD `Person.image`, a photo of the owner → apps/web/public/media/portrait.jpg
│   ├── `readme/banner-<theme>` → the README's banner → apps/web/public/media/readme/banner-light.webp, apps/web/public/media/readme/banner-dark.webp
│   └── `readme/<page>-<theme>` → the README's pictures of the house → apps/web/public/media/readme/home-light.webp, apps/web/public/media/readme/home-dark.webp, apps/web/public/media/readme/den-light.webp, apps/web/public/media/readme/den-dark.webp, apps/web/public/media/readme/study-light.webp, apps/web/public/media/readme/study-dark.webp, apps/web/public/media/readme/records-light.webp, apps/web/public/media/readme/records-dark.webp, apps/web/public/media/readme/garden-light.webp, apps/web/public/media/readme/garden-dark.webp, apps/web/public/media/readme/archive-light.webp, apps/web/public/media/readme/archive-dark.webp, apps/web/public/media/readme/post-light.webp, apps/web/public/media/readme/post-dark.webp, apps/web/public/media/readme/project-light.webp, apps/web/public/media/readme/project-dark.webp
└── A product with its own skin → edits the brand script, or drops its own originals with these ids into `design/incoming/` and runs `media`
```

The living room (ADR-036) draws its imagery in code: the room, the television, the tapes, the cassettes and the telephone are components, so the site ships no hand-made pictures or videos. Files exist only for what must live outside a page: the browser and app icons, link previews, the email header and the owner's portrait.

## The pipeline

**Pipeline:** `pnpm --filter @orkide/web brand` draws the brand originals from the skin's tokens into `design/incoming/` (git-ignored; Playwright's Chromium, fonts from Google Fonts). `pnpm --filter @orkide/web capture` photographs the live site (the origin in `astro.config.ts`, or `CAPTURE_URL`) for the README: each page in its list, afternoon and evening, with motion reduced. `pnpm --filter @orkide/web media` (scripts/media.ts) turns `design/incoming/` into the served files. The `add-media-asset` skill describes adding one.

## The assets

| id | size | drawn as | used for |
| --- | --- | --- | --- |
| `favicon` | SVG + 1024×1024 PNG | the station mark folded into a square ("ou" over "zx"), chalk strokes thickened for 16 px on a rounded tile of the wall's teal (visible on light and dark tab bars) | browser tab (`favicon.svg`, `favicon.ico`) |
| `app-icon` | 1024×1024 | the same folded mark, full bleed on the teal (inside the maskable safe zone) | Apple touch icon, installable app icons |
| `og-default` | 1200×630 | the television on the papered wall, its screen showing the station ident (the mark and ".me" in phosphor); beside it the owner's name and "Software engineer" | link preview of every page without its own |
| `og-blog` | 1200×630 | the same set; beside it the owner's name, "Blog" and "What I learn and try" | link preview of the blog |
| `og-portfolio` | 1200×630 | the same set; beside it the owner's name, "Portfolio" and "Selected projects" | link preview of the portfolio |
| `og-jcard`, `og-jcard-<kind>` | 1200×630 PNG | the cassette's J-card on the study's oxblood paper, its band in the kind's stripe with the maker's mark and C-60, three ruled lines and the rule over the facts left empty; the cassette in the kind's shell beside it (no kind: white with the red stripe) | base of a post's drawn link preview; the API writes the title, the kind, the length and the year |
| `og-sleeve-1` … `og-sleeve-4` | 1200×630 PNG | the VHS sleeve in one of the shelf's colourways on the den's avocado paper, the maker's line across its top and an empty paper band | base of a project's drawn link preview; the API prints the logo, the title and the facts |
| `email-header` | 1200×300 | the masthead: the station mark and ".me" on the deep wall, the owner's name | transactional email banner |
| `portrait` | 512×512 | a photo of the owner (hand-made, not drawn) | JSON-LD `Person.image` |
| `readme/banner-<theme>` | 2560×640, `light` and `dark` | the papered wall in the afternoon (`light`) and the evening (`dark`): the owner's name and "Software engineer", the station mark and ".me", the hero's line, the television on the floor beside them | the README's banner (in `apps/web/public/media/readme/`, 1760 wide) |
| `readme/<page>-<theme>` | 2560×1600, `light` and `dark` | the live site at 1280×800, twice as dense, photographed by `capture`: `home`, `den`, `study`, `records`, `garden`, `archive`, `post`, `project` | the README's pictures (in `apps/web/public/media/readme/`, 1760 wide) |

## A product with its own skin

A product with its own skin edits `scripts/brand.ts`, or drops its own originals with these ids into `design/incoming/` and runs `media`.
