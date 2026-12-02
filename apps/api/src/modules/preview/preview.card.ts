import type { Locale } from "@orkide/i18n";
import { m } from "@orkide/i18n/messages";
import { tokens } from "@orkide/ui/tokens/tokens";

/**
 * The link-preview card: the 1200×630 image a post or project shows when it is shared (ADR-048).
 * This is ouzx.me's own: a post is its cassette's J-card, the title written on it in felt-tip, its
 * kind's stripe across the top and the cassette beside it; a project is its VHS sleeve in its
 * colourway on the shelf, the logo printed on the sleeve's paper band, its title and summary
 * beside it on the den's avocado paper. The job that loads the inputs, renders the card with the
 * Images binding and stores it is Orkide's (`preview.service.ts`).
 *
 * A card is data, not pixels: a base image and the layers drawn over it, in order. Paths are on
 * the site (`apps/web/public`), so fonts and artwork are the site's own files, never fetched from a
 * third party. Whatever changes the returned card (code, inputs) draws a new image; a change to a
 * base or font file needs a new file name, since the card only holds its path. The bases are drawn
 * by `pnpm --filter @orkide/web brand`, the fonts are the house's own, as static TrueType.
 */
export interface CardInput {
  readonly kind: "post" | "project";
  readonly locale: Locale;
  readonly title: string;
  readonly summary: string;
  /** The post's category in this locale; `null` for projects and uncategorized posts. */
  readonly category: string | null;
  /** The post's category by its English slug: which kind of tape it is. */
  readonly kindSlug: string | null;
  /** ISO publication date. */
  readonly date: string | null;
  readonly readingTimeMinutes: number;
  /** Root-relative URL of the document's own picture (its cover). */
  readonly image: string | null;
  /** The project's logo and its size, printed on its sleeve. */
  readonly logo: {
    readonly url: string;
    readonly width: number | null;
    readonly height: number | null;
  } | null;
  /** The project's colourway, 1 to 4, from its place on the den's shelf. */
  readonly colourway: number;
}

/** Offsets in pixels from the card's edges; an axis without one is centred. */
interface Place {
  readonly top?: number;
  readonly left?: number;
  readonly right?: number;
  readonly bottom?: number;
}

export type Layer = Place &
  (
    | {
        readonly text: string;
        /** Root-relative path of a TrueType, OpenType or WOFF font. */
        readonly font: string;
        readonly size: number;
        readonly color: string;
      }
    | {
        /** Root-relative URL of an image, drawn at most `width` × `height` (aspect kept). */
        readonly image: string;
        readonly width: number;
        readonly height: number;
        readonly opacity?: number;
      }
  );

export interface Card {
  /** Root-relative path of a 1200×630 image the layers are drawn on. */
  readonly base: string;
  readonly layers: readonly Layer[];
}

const { paint } = tokens;
const { light } = tokens.color;

const FONTS = {
  display: "/fonts/jost-800.ttf",
  hand: "/fonts/caveat-brush-400.ttf",
  label: "/fonts/michroma-400.ttf",
  text: "/fonts/newsreader-400.ttf",
} as const;
type Face = keyof typeof FONTS;

/**
 * Each face's advances, in hundredths of an em, for `a`–`z`, `A`–`Z`, `0`–`9`, the space and
 * `.,:;'’!?-–—()&/"…`, read from the font files; anything else takes the first value after the
 * face's name, its average lowercase letter. Close enough to wrap a title by.
 */
const ADVANCES: Record<Face, string> = {
  display:
    "54 56 63 50 63 59 36 62 58 28 28 62 28 83 59 60 63 63 43 47 34 59 55 78 56 55 54 76 70 70 75 62 57 83 81 34 36 74 55 92 80 83 64 88 67 65 59 72 76 109 72 69 64 68 53 68 64 73 67 70 63 65 70 30 33 33 33 41 31 35 36 65 23 80 96 35 35 78 64 53 93",
  hand: "39 43 43 36 44 38 33 40 43 23 24 42 24 59 44 38 44 44 34 34 35 44 39 53 40 41 41 47 48 44 53 40 47 52 55 38 41 50 36 68 54 49 47 48 49 43 48 51 47 66 51 46 50 45 35 42 43 46 44 47 39 45 46 21 20 20 21 21 19 22 22 44 41 64 78 28 30 49 28 35 57",
  label:
    "72 76 80 77 80 77 52 79 78 22 33 69 28 121 78 78 80 80 48 78 63 78 78 109 79 77 72 106 103 105 108 88 84 106 107 28 84 98 81 137 113 105 97 105 102 105 94 104 100 162 106 106 100 95 95 95 95 100 95 95 97 95 97 28 22 22 22 22 22 25 28 91 50 53 53 38 38 119 50 38 66",
  text: "49 46 55 44 56 46 34 50 56 28 25 54 27 83 57 53 56 54 39 38 34 54 53 74 51 52 43 71 64 70 76 64 59 75 80 34 45 73 60 98 77 78 61 78 64 55 67 77 69 97 72 68 63 57 57 57 57 57 57 57 57 57 57 23 23 24 25 27 20 24 27 44 35 52 69 28 28 72 40 35 64",
};
const CHARS =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,:;'’!?-–—()&/\"…";
const tables = Object.fromEntries(
  Object.entries(ADVANCES).map(([face, list]) => {
    const [average = 50, ...values] = list.split(" ").map(Number);
    return [
      face,
      {
        average,
        widths: new Map([...CHARS].map((char, index) => [char, values[index]])),
      },
    ];
  })
) as Record<Face, { average: number; widths: Map<string, number | undefined> }>;

const measure = (text: string, face: Face, size: number) =>
  [...text].reduce(
    (width, char) =>
      width +
      ((tables[face].widths.get(char) ?? tables[face].average) * size) / 100,
    0
  );

/** Breaks `text` into lines of at most `width` pixels (a longer word gets a line of its own). */
const wrap = (text: string, face: Face, size: number, width: number) => {
  const lines: string[] = [];
  for (const word of text.split(/\s+/u).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && measure(`${last} ${word}`, face, size) <= width) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines;
};

/** At most `max` lines, the last ending with an ellipsis when some were cut. */
const clamp = (
  lines: readonly string[],
  max: number,
  face: Face,
  size: number,
  width: number
) => {
  if (lines.length <= max) {
    return lines;
  }
  let end = lines[max - 1] ?? "";
  while (end.length > 0 && measure(`${end}…`, face, size) > width) {
    end = end.slice(0, -1).trimEnd();
  }
  return [...lines.slice(0, max - 1), `${end}…`];
};

/** The largest size, of those offered, at which `text` fits in `max` lines; else the last, cut. */
const fit = (
  text: string,
  face: Face,
  sizes: readonly number[],
  width: number,
  max: number
) => {
  for (const size of sizes) {
    const lines = wrap(text, face, size, width);
    if (lines.length <= max) {
      return { lines, size };
    }
  }
  const size = sizes.at(-1) ?? 40;
  return {
    lines: clamp(wrap(text, face, size, width), max, face, size, width),
    size,
  };
};

const line = (
  text: string,
  face: Face,
  size: number,
  color: string,
  place: Place
): Layer => ({ color, font: FONTS[face], size, text, ...place });

/** The kinds with a J-card of their own (`apps/web/src/shared/set/cassette-look.ts#KINDS`). */
const KINDS = new Set([
  "discoveries",
  "experiments",
  "learnings",
  "project-notes",
]);

/** The J-card on the base: its left edge, its top and its width (see `apps/web/scripts/brand.ts`). */
const JCARD = { left: 64, top: 64, width: 700 } as const;
/** Its title's ruled lines, from the J-card's top, and the rule over its facts. */
const RULES = [172, 244, 316] as const;
const FACTS = 376;

const year = (date: string | null) => date?.slice(0, 4) ?? "";

/** A post: its J-card, the title in felt-tip on its lines, its kind and its length under them. */
const jcard = (input: CardInput): Card => {
  const options = { locale: input.locale };
  const upper = (text: string) => text.toLocaleUpperCase(input.locale);
  const inner = JCARD.width - 88;
  const { lines, size } = fit(input.title, "hand", [62, 52, 44], inner, 3);
  const facts = [
    input.category ?? m.tv_side_a({}, options),
    m.blog_reading_time(
      { minutes: input.readingTimeMinutes.toString() },
      options
    ),
  ]
    .map(upper)
    .join(" · ");
  return {
    base:
      input.kindSlug && KINDS.has(input.kindSlug)
        ? `/media/og-jcard-${input.kindSlug}.png`
        : "/media/og-jcard.png",
    layers: [
      // Each line written on its rule: the felt-tip's capitals stand about 0.72 em above it.
      ...lines.map((text, index) =>
        line(text, "hand", size, paint["label-ink"], {
          left: JCARD.left + 44,
          top: JCARD.top + (RULES[index] ?? RULES[2]) - Math.round(size * 0.74),
        })
      ),
      line(facts, "label", 17, paint["label-ink"], {
        left: JCARD.left + 44,
        top: JCARD.top + FACTS,
      }),
      ...(input.date
        ? [
            line(year(input.date), "label", 17, paint["label-ink"], {
              right: 1200 - (JCARD.left + JCARD.width - 44),
              top: JCARD.top + FACTS,
            }),
          ]
        : []),
    ],
  };
};

/** The sleeve on the base and the paper band its logo prints on (see `apps/web/scripts/brand.ts`). */
const SLEEVE = { height: 536, left: 96, top: 48, width: 300 } as const;
const BAND = { height: 196, left: 120, top: 140, width: 252 } as const;
/** The words beside the sleeve: their left edge and width. */
const WORDS = { left: 456, width: 680 } as const;

const SLEEVE_INK = {
  1: [paint["sleeve-1-title"], paint["sleeve-1-ink"], paint["sleeve-1-dark"]],
  2: [paint["sleeve-2-title"], paint["sleeve-2-ink"], paint["sleeve-2-dark"]],
  3: [paint["sleeve-3-title"], paint["sleeve-3-ink"], paint["sleeve-3-dark"]],
  4: [paint["sleeve-4-title"], paint["sleeve-4-ink"], paint["sleeve-4-dark"]],
} as const;

/** A project: its sleeve with the logo on its band, its title and summary beside it. */
const sleeve = (input: CardInput): Card => {
  const colourway = ([1, 2, 3, 4] as const).find(
    (each) => each === input.colourway
  );
  const [titleInk, ink, dark] = SLEEVE_INK[colourway ?? 1];
  const { logo } = input;
  // The logo as large as the band allows, centred on it; without one, the title's first letter.
  const box = { height: BAND.height - 40, width: BAND.width - 36 };
  const scale =
    logo?.width && logo.height
      ? Math.min(box.width / logo.width, box.height / logo.height)
      : 0;
  const art: Layer[] = logo
    ? [
        {
          height: box.height,
          image: `${logo.url}?w=480`,
          left: Math.round(
            BAND.left + (BAND.width - (logo.width ?? 0) * scale) / 2
          ),
          top: Math.round(
            BAND.top + (BAND.height - (logo.height ?? 0) * scale) / 2
          ),
          width: box.width,
        },
      ]
    : [
        line(
          input.title.slice(0, 1).toLocaleUpperCase(input.locale),
          "display",
          120,
          dark,
          {
            left: BAND.left + 90,
            top: BAND.top + 50,
          }
        ),
      ];
  const onSleeve = fit(input.title, "display", [34, 28], BAND.width, 2);
  const title = fit(input.title, "display", [76, 60, 50], WORDS.width, 3);
  const titleTop = 140;
  const summaryTop =
    titleTop + Math.round(title.lines.length * title.size * 1.02) + 26;
  const summary = clamp(
    wrap(input.summary, "text", 28, WORDS.width),
    3,
    "text",
    28,
    WORDS.width
  );
  const facts = [`${input.readingTimeMinutes} MIN`, year(input.date)].filter(
    Boolean
  );
  return {
    base: `/media/og-sleeve-${colourway ?? 1}.png`,
    layers: [
      ...art,
      ...onSleeve.lines.map((text, index) =>
        line(text, "display", onSleeve.size, titleInk, {
          left: BAND.left,
          top:
            BAND.top +
            BAND.height +
            26 +
            index * Math.round(onSleeve.size * 1.02),
        })
      ),
      ...facts.map((text, index) =>
        line(text, "label", 13, ink, {
          ...(index === 0
            ? { left: BAND.left }
            : { right: 1200 - (SLEEVE.left + SLEEVE.width - 24) }),
          top: SLEEVE.top + SLEEVE.height - 42,
        })
      ),
      ...title.lines.map((text, index) =>
        line(text, "display", title.size, light.chalk, {
          left: WORDS.left,
          top: titleTop + index * Math.round(title.size * 1.02),
        })
      ),
      ...summary.map((text, index) =>
        line(text, "text", 28, light["chalk-2"], {
          left: WORDS.left,
          top: summaryTop + index * 40,
        })
      ),
    ],
  };
};

/** ouzx.me's card: a post's J-card, a project's sleeve. */
export const drawCard = (input: CardInput): Card =>
  input.kind === "post" ? jcard(input) : sleeve(input);
