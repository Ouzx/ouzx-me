<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/media/readme/banner-dark.webp">
    <img alt="ouzx.me" src="apps/web/public/media/readme/banner-light.webp">
  </picture>
</h1>

<p align="center">
  <b>A personal site you tour like a house.</b><br>
  Oğuzhan Kandakoğlu's blog and portfolio, drawn as a 60s–90s home:<br>
  one scroll from the living room through the den, the study and the record room, out to the garden.
</p>

<p align="center">
  <a href="https://github.com/Ouzx/ouzx-me/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Ouzx/ouzx-me/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/Ouzx/ouzx-me?color=1a7f37"></a>
</p>

<p align="center">
  <a href="https://ouzx.me">ouzx.me</a> ·
  <a href="#the-house">The house</a> ·
  <a href="#run-it-locally">Run it</a> ·
  <a href="docs/index.md">Docs</a> ·
  <a href="https://github.com/Ouzx/orkide">Built on Orkide</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/media/readme/home-dark.webp">
  <img alt="The living room in the afternoon, or the evening in dark mode: I build software, for work and for fun, beside a television on a stand showing the station's ident, a cat asleep in the armchair" src="apps/web/public/media/readme/home-light.webp">
</picture>

ouzx.me is my personal site: what I build, what I learn while building it, and the designs I liked enough to keep. Every room is drawn in code, flat and straight-on, and every page keeps the house around it. Under the house it is [Orkide](https://github.com/Ouzx/orkide), my open-source template for Cloudflare Workers: an API and a web app on one origin, an admin, a blog, a portfolio and feeds. ouzx.me merges Orkide's fixes and wears its own skin.

## The house

| Room | What's in it |
| --- | --- |
| The living room | The hero's words, and a television that plays the station's ident and any project's tape |
| The den | Every project is a VHS tape on the shelf; pull one out to play it on the set |
| The study | The latest posts, a cassette each, every kind of post a tape of its own; the note on the wall says what I'm building now |
| The record room | Designs I made and liked, each later replaced by a better one; put one on the turntable, then open it |
| The garden | Every page's footer: a message pad by the front door, and the switches for evening and for motion |

A teak radio in the masthead plays the site's own lofi station, off until you switch it on, then on from page to page. Pages change in place, so the music never stops. A page that isn't there shows the station's test card.

### The den

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/media/readme/den-dark.webp">
  <img alt="The den: five projects as VHS tapes on a teak shelf, each with a play button, a VCR on top, a lava lamp and a camcorder on the floor" src="apps/web/public/media/readme/den-light.webp">
</picture>

### The study

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/media/readme/study-dark.webp">
  <img alt="The study: posts as cassettes on a bookcase, each with its labels and a play button, a boombox and a reel-to-reel by the desk lamp, and a note pinned to the wall saying what I'm building" src="apps/web/public/media/readme/study-light.webp">
</picture>

### The record room

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/media/readme/records-dark.webp">
  <img alt="The record room: a turntable between two speakers, Edge to Pixel on it, and the other records in the cabinet below" src="apps/web/public/media/readme/records-light.webp">
</picture>

### The garden

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/media/readme/garden-dark.webp">
  <img alt="The garden at the front door: Leave a message, beside a While you were out pad with from, reply to and message lines" src="apps/web/public/media/readme/garden-light.webp">
</picture>

## Posts and projects

Every post lives in the tape library at `/blog`, sorted by kind and label. A post plays in a cassette deck whose tracklist is its sections; a project plays on the television, its sections timed like a tape.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/media/readme/archive-dark.webp">
  <img alt="The tape library: Every cassette, with a tab for each kind of post, label stickers, and the cassettes on a shelf by year" src="apps/web/public/media/readme/archive-light.webp">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/media/readme/post-dark.webp">
  <img alt="A post in the cassette deck: its tape in the deck, the tracklist of its sections beside the title, summary, running time, category and labels" src="apps/web/public/media/readme/post-light.webp">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/media/readme/project-dark.webp">
  <img alt="A project on the set: Orkide playing on the television above the VCR's controls, with its dates, website, source code, running time and labels" src="apps/web/public/media/readme/project-light.webp">
</picture>

## Built on Orkide

| Part | What ouzx.me does with it |
| --- | --- |
| Runtime | Orkide's two Workers: the API (Hono) and the web app (Astro with islands), one origin |
| Data and media | D1 with Drizzle, R2 for pictures and the radio's tracks, Workers Cache purged by tag |
| Content | Posts and projects in Orkide's editor and admin, the home page's words as site content |
| The look | Its own skin: tokens, paint and keyframes in `packages/ui`, the set's pieces in `apps/web/src/shared/set`, the rooms in `apps/web/src/modules/home` |
| Languages | Served in English only; Turkish stays in the content and the messages |
| Merges | Orkide's `main` merges into an integration branch, the house winning every page and component; Orkide's Blueprint redesign is recorded as merged and not taken |

## Run it locally

You need Node 24 and pnpm.

```bash
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # fill it in; see docs/flows/local-setup.md
pnpm --filter @orkide/api db:migrate:local
pnpm dev
```

On a fresh database the shelves stay empty until you add projects and posts in the admin at `/admin`; `SETUP_TOKEN` in `.dev.vars` signs in the first owner.

## Questions

| Question | Answer |
| --- | --- |
| Can I build my own site from this? | The code is MIT, so you may. To start your own, derive from [Orkide](https://github.com/Ouzx/orkide) instead: it's the template, with a neutral look and a setup script, and it keeps getting fixes |
| Where are the posts? | In D1 and R2 on Cloudflare, written in the admin. The repository holds the code, the drawn house and its shipped words |
| Does it track visitors? | No. Your choices (day or night, motion, the radio) stay in your browser's storage, page views are counted without cookies or a stored address, and only I sign in. The `/privacy` page says it all |
| Can I turn the motion off? | Yes: the motion switch in the garden, or your system's reduced-motion setting, and the house stands still |

## Docs

Every doc is a tree doc: a tree of the process with each node pointing at its code, then a section per node.

- [docs/index.md](docs/index.md): the root tree, which reaches every other doc.
- [The house tour](docs/house.md), [pages in place](docs/router.md), [the radio](docs/radio.md), [a project on tape](docs/vcr.md), [the garden's message](docs/contact.md), [off the air](docs/offair.md): how the house works.
- [docs/flows](docs/flows/index.md): Orkide's flows, as this code runs them.
- [docs/decisions.md](docs/decisions.md), [docs/operations.md](docs/operations.md): the decisions and the production notes.
- [CLAUDE.md](CLAUDE.md): where agents working on ouzx.me start.

## Develop

```bash
pnpm install
pnpm check
pnpm typecheck
pnpm test
pnpm build
```

`pnpm test:e2e` runs Playwright at 375, 768, 1440 and 2560 px after `pnpm build` and `pnpm e2e:prepare`. The pictures in this README are the live site, photographed headless with `pnpm --filter @orkide/web capture`; the banner is drawn by `pnpm --filter @orkide/web brand`, and `pnpm --filter @orkide/web media` encodes both ([docs/media-prompts.md](docs/media-prompts.md)).

## License

MIT, in [LICENSE](LICENSE). The fonts in `apps/web/public/fonts` keep their SIL Open Font License, and the radio's tracks, kept in R2 rather than here, are CC0.
