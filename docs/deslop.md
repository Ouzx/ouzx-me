# Deslop: what makes a design read as AI-made

Research and review from 2026-11-12. Use it when designing or reviewing a page: it lists what visitors notice, not a style to follow. Deslop checklists applied wholesale flatten a design; the test here is narrower.

**The test:** does this element carry information on this page? A grid, a label, a lamp or a number that tells the visitor something stays, even if it appears on a list below. One that only decorates, repeats or pretends goes.

## The tells (2025–2026)

Mostly agency and tool blogs: signals that add up when several appear together, not proof that a site was generated.

| # | Tell | What people point at | Sources |
| --- | --- | --- | --- |
| 1 | Default gradient palette | Blue-to-purple or indigo gradients, often as gradient text in the hero (gradient backgrounds or hero text on 28 % of 500 Show HN pages) | [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026), [Krebs](https://adriankrebs.ch/blog/design-slop/), [Fountain Institute](https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui) |
| 2 | Type with no opinion | Inter, Geist or another safe sans for everything, with no display and body pairing | [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c), [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026), [925Studios](https://www.925studios.co/blog/ai-slop-web-design-guide) |
| 3 | A label above every heading | A small tracked-caps eyebrow or kicker, or a pill badge over the H1, that repeats the heading under it | [Impeccable](https://impeccable.style/slop), [Krebs](https://adriankrebs.ch/blog/design-slop/), [dev.to](https://dev.to/ianwieds/taste-cant-be-linted-the-tells-can-1ah4) |
| 4 | Status dots with no state | Coloured or pulsing dots with nothing switched on behind them | [Fountain Institute](https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui), [Impeccable](https://impeccable.style/slop) |
| 5 | Same text twice, redundant micro-text | The same label twice in one container; helper lines that restate what is on screen | [Impeccable](https://impeccable.style/slop), [Wikipedia: Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing) |
| 6 | Identical card grids | Three or six equal cards, an icon or label on each, the same spacing everywhere, so nothing reads as more important | [Fountain Institute](https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui), [Krebs](https://adriankrebs.ch/blog/design-slop/), [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c), [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026) |
| 7 | Stat banners and decorative numbering | A row of headline numbers; "01 / 02 / 03" next to things that are not a sequence | [Krebs](https://adriankrebs.ch/blog/design-slop/), [Impeccable](https://impeccable.style/slop) |
| 8 | Coloured edge stripes | A thick coloured bar on one side of each card | [Fountain Institute](https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui), [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c), [Krebs](https://adriankrebs.ch/blog/design-slop/) |
| 9 | Glow, glass and neon on dark | Large coloured glows, frosted panels everywhere, glowing accents on dark | [Fountain Institute](https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui), [Krebs](https://adriankrebs.ch/blog/design-slop/), [Impeccable](https://impeccable.style/slop) |
| 10 | Emoji as icons | Emoji in place of an icon set, in navigation or as feature bullets | [Fountain Institute](https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui), [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026) |
| 11 | Motion with no purpose | The same fade on every block; effects that answer nothing the visitor did | [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c), [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026), [925Studios](https://www.925studios.co/blog/ai-slop-web-design-guide) |
| 12 | Copy tells | Em dashes as filler, "not X, it's Y" contrasts, buzzwords ("seamless", "crafted"), headlines that would fit any product | [Utsubo](https://www.utsubo.com/blog/built-with-ai-trust-signals-2026), [Impeccable](https://impeccable.style/slop), [Wikipedia](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c) |

The same lists also flag grid backgrounds, hard offset shadows, tracked-caps mono labels and a blinking cursor. In a skin with a reason for them (Blueprint's paper, slips, drafting lettering and derive command) they are identity, not slop: apply the test above.

## Review of the Instrument skin (2026-11-12)

Instrument has none of tells 1, 2, 8 or 10. Its incidents come from 4, 5, 6 and 12: lamps with no state and repeated labels. Paths are under `apps/web/src/` unless they start with `packages/`.

| # | Incident | Where | Decision |
| --- | --- | --- | --- |
| 1 | 11 lamps that never change (4 meters, 6 feature names, the contact teaser's "READY") | `modules/home/Inside.astro`, `pages/index.astro` | Fix: lamps only where something is switched on |
| 2 | "FEATURED" twice side by side on the lead project | `pages/index.astro` | Fix: once, on the cartridge |
| 3 | Em-dash pair in the hero lead | `packages/validators/src/site-defaults.ts` | Fix: commas |
| 4 | "Send a message — I read every one." | `packages/i18n/messages/*.json` | Fix: a full stop |
| 5 | The hero lead repeats the next section's title | `packages/validators/src/site-defaults.ts` | Copy: rewrite |
| 6 | Six identical feature cards (3 × 2) with a label above each | `modules/home/Inside.astro` | Redesign with the polish pass |
| 7 | "CH 01" on the display never changes | `modules/home/Hero.astro` | Note |
| 8 | The power lamp pulses forever | `modules/home/Hero.astro` | Keep: the device's power-on story |
| 9 | § numbers (§0.1, §0.2, §2.1) | `Stack.astro`, `Inside.astro`, `Derive.astro` | Keep: they follow a scheme |
| 10 | "MODEL 26", "S/N", "BACK PANEL" | `shared/components/SiteHeader.astro`, footer | Keep: device identity |
| 11 | `<title>` "… — engineering, crafted" | `packages/i18n/messages/en.json` | Copy: rewrite without the buzzword |
