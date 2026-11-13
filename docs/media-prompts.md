# Media

The living room (ADR-036) draws its imagery in code: the room, the television, the tapes, the cassettes and the telephone are components, so the site ships no hand-made pictures or videos. Files exist only for what must live outside a page: the browser and app icons, link previews, the email header and the owner's portrait.

**Pipeline:** `pnpm --filter @orkide/web brand` draws the brand originals from the skin's tokens into `design/incoming/` (git-ignored; Playwright's Chromium, fonts from Google Fonts). `pnpm --filter @orkide/web media` (scripts/media.ts) turns `design/incoming/` into the served files. The `add-media-asset` skill describes adding one.

| id | size | drawn as | used for |
| --- | --- | --- | --- |
| `favicon` | SVG + 1024×1024 PNG | the station mark folded into a square ("ou" over "zx"), chalk strokes thickened for 16 px on a rounded tile of the wall's teal (visible on light and dark tab bars) | browser tab (`favicon.svg`, `favicon.ico`) |
| `app-icon` | 1024×1024 | the same folded mark, full bleed on the teal (inside the maskable safe zone) | Apple touch icon, installable app icons |
| `og-default` | 1200×630 | the television on the papered wall, its screen showing the station ident (the mark and ".me" in phosphor); beside it the owner's name and "Full-stack developer · Bielefeld" | link preview of every page without its own |
| `og-blog` | 1200×630 | the same set; beside it the owner's name, "Blog" and "Notes from my projects" | link preview of the blog |
| `og-portfolio` | 1200×630 | the same set; beside it the owner's name, "Portfolio" and "Selected projects" | link preview of the portfolio |
| `email-header` | 1200×300 | the masthead: the station mark and ".me" on the deep wall, the owner's name | transactional email banner |
| `portrait` | 512×512 | a photo of the owner (hand-made, not drawn) | JSON-LD `Person.image` |

A product with its own skin edits `scripts/brand.ts`, or drops its own originals with these ids into `design/incoming/` and runs `media`.
