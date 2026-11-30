# The house skin

```tree
The skin: tokens, a stylesheet of kit classes and paint, a React kit and the set's drawn pieces, so the whole house is drawn in code and pages only arrange it (ADR-036) ← see [[packages/ui/DESIGN_SYSTEM]]
├── 1. Tokens → one JSON file of W3C design tokens: the afternoon (light), the evening (dark), and the paint and the picture, the same in both → packages/ui/src/tokens/tokens.json
│   ├── Built → `pnpm --filter @orkide/ui tokens` writes the custom properties, the typed tokens and the contrast table in the design doc, then formats them → packages/ui/scripts/tokens.ts
│   ├── Generated, never edited → the stylesheet of properties → packages/ui/src/styles/tokens.css
│   └── And the typed copy → for scripts, the brand drawings and the theme colour → packages/ui/src/tokens/tokens.ts
├── 2. The stylesheet → `globals.css` imports Tailwind, the tokens, the keyframes, the paint and the kit; the kit sits in `@layer components` so utilities win ← see [[docs/flows/pages]] → packages/ui/src/styles/globals.css
│   ├── The kit classes → `o-*`: keys, switches, wells, pads, sheets and the set's surfaces, shared by Astro markup and React → packages/ui/src/styles/kit.css
│   ├── The paint → the drawings' `c-*` fills, `s-*` strokes and `t-*` lettering → packages/ui/src/styles/paint.css
│   ├── Keyframes → a lamp breathing, a VFD's colon, a reel turning, and the cross-document page change → packages/ui/src/styles/motion.css
│   └── Inlined → the whole stylesheet goes into each page, hashed into the CSP ← see [[docs/request#The strict policy]] → apps/web/astro.config.ts
├── 3. The React kit → Base UI's behaviour with the kit's classes, for islands and the admin ← see [[docs/flows/admin]] → packages/ui/package.json
│   ├── Class merging → packages/ui/src/lib/utils.ts
│   ├── Indicators → the admin's VU columns and the reading dial → packages/ui/src/effects/meters.ts#meters
│   ├── The parked shadcn set → components nothing imports yet, kept untouched and ignored by Knip → packages/ui/components.json
│   └── The web app's shadcn aliases → apps/web/components.json
├── 4. The set → every object in the house is a server-rendered SVG coloured through the paint classes, never through fill attributes ← see [[docs/house]]
│   ├── Its pieces → tapes, cassettes, the VCR, the television's body, the pendant, labels, the station mark, the test card → apps/web/src/shared/set/Tape.astro
│   │     the other pieces beside it, each described in packages/ui/components.md
│   ├── The television → a canvas picture over a still, mounted after first paint → apps/web/src/shared/tv/tv.ts#mountTelevision
│   ├── The rooms and the doors → apps/web/src/modules/home/Room.astro
│   └── The garden → apps/web/src/shared/components/SiteFooter.astro
├── 5. Motion → at rest every piece is complete; motion only adds to it, and only when allowed
│   ├── Allowed → not when the visitor switched it off (`html.calm`) nor when the system asks for less → apps/web/src/shared/motion/motion.ts#motionAllowed
│   ├── After first paint → the television and the VCR's picture start only then → apps/web/src/shared/motion/motion.ts#afterFirstPaint
│   ├── A poke or a brush → lamps switch, the pothos and the cat answer, a damped spring each → apps/web/src/shared/set/poke.ts
│   │     apps/web/src/shared/set/near.ts
│   └── Page changes → View Transitions that walk through the house ← see [[docs/router]] → apps/web/src/shared/transitions/transition-script.ts#transitionScript
├── 6. Day and night → afternoon (light) by default, also without JavaScript; evening is the visitor's choice, stored in the browser so the cached HTML is the same for everyone
│   ├── Before first paint → a hashed inline script applies the light and the motion choice → apps/web/src/shared/theme/theme-script.ts#themeScript
│   ├── Where the script is inlined → apps/web/src/shared/theme/ThemeScript.astro
│   ├── The day/night switch → in the garden; the knob follows `html.dark` → apps/web/src/shared/theme/ThemeSwitch.astro
│   ├── Its storage → apps/web/src/shared/theme/theme.ts#setNight
│   ├── The motion key → pressed, the house holds still; hidden for visitors whose system already asks for less → apps/web/src/shared/motion/MotionSwitch.astro
│   └── Its storage → apps/web/src/shared/motion/motion.ts#storeCalm
└── 7. Emails → they copy the afternoon paper's colours, as email clients take no custom properties ← see [[docs/flows/jobs]] → packages/email/src/layout.tsx
```

Whole files, for a change outside the symbols the nodes name:

- `apps/web/src/shared/motion/motion.ts`
- `apps/web/src/shared/theme/theme-script.ts`
- `apps/web/src/shared/theme/theme.ts`
- `packages/ui/src/styles/globals.css`

## Tokens

The skin is six font families, one per role (Jost, Newsreader, Michroma, VT323, Courier Prime and Caveat Brush, from Google through Astro's font provider), the colours of two lights, the paint and the picture, type and motion scales, radii and shadows. Utilities such as `bg-wall`, `text-ink-2`, `font-label`, `shadow-raised`, `text-display` and `ease-spring` come from the theme blocks. `pnpm --filter @orkide/ui tokens` reports every contrast pair below its minimum.

## The React kit

| Kit component | Classes |
| --- | --- |
| `packages/ui/src/kit/button.tsx` | `o-key`, `o-key-sm`, `o-key-icon`, `o-link` |
| `packages/ui/src/kit/toggle.tsx`, `packages/ui/src/kit/toggle-group.tsx`, `packages/ui/src/kit/tabs.tsx` | `o-tabs`, `o-tab` |
| `packages/ui/src/kit/switch.tsx`, `packages/ui/src/kit/checkbox.tsx` | `o-slot`, `o-thumb`, `o-check` |
| `packages/ui/src/kit/input.tsx`, `packages/ui/src/kit/textarea.tsx`, `packages/ui/src/kit/label.tsx` | `o-well`, `o-label` |
| `packages/ui/src/kit/badge.tsx`, `packages/ui/src/kit/avatar.tsx`, `packages/ui/src/kit/skeleton.tsx` | `o-lamp`, `o-lampline`, `o-avatar`, `o-skeleton` |
| `packages/ui/src/kit/table.tsx` | `o-table` |
| `packages/ui/src/kit/dialog.tsx`, `packages/ui/src/kit/alert-dialog.tsx`, `packages/ui/src/kit/sheet.tsx` | `o-backdrop`, `o-popup`, `o-unit-title` |
| `packages/ui/src/kit/dropdown-menu.tsx` | `o-popup`, `o-item`, `o-eng` |
| `packages/ui/src/kit/sonner.tsx` | none: toasts read out on a small LED screen through Sonner's own variables |

The kit's declaration for the sonner stylesheet is `packages/ui/src/css.d.ts`. The sonner patch (`patches/sonner.patch`) ships its styles as a file instead of a runtime `<style>`, which the hashed CSP would block ([[docs/flows/workspace]]).

## Day and night

The visitor's motion choice lives in `localStorage` (`orkide-motion`), the light in `orkide-theme`; the keys keep Orkide's names so upstream merges stay clean. Without storage the choice lasts for the page. New motion checks `motionAllowed()`.
