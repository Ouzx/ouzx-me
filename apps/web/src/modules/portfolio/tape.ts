import { slugify } from "@orkide/content/slug";

/**
 * A project's body as a tape: its H2s are the chapters, and the tape counter runs at reading speed
 * (the API counts reading time at the same rate). Pure, so the page renders it on the server and
 * the deck's script formats its counter with the same `counter`.
 */
const WORDS_PER_MINUTE = 220;
const HEADINGS = /<h2\b[^>]*>(?<heading>[\s\S]*?)<\/h2>/gu;
const TAG = /<[^>]+>/gu;
const WORD = /[\p{L}\p{N}]+/gu;
const ENTITY = /&(?<name>amp|lt|gt|quot|#39|nbsp);/gu;
const ENTITIES: Readonly<Record<string, string>> = {
  "#39": "'",
  amp: "&",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

export interface Chapter {
  /** The heading's anchor. */
  readonly id: string;
  /** The heading as plain text. */
  readonly title: string;
  /** Where the chapter starts on the tape, in seconds of reading. */
  readonly start: number;
}

export interface Tape {
  /** The body with an anchor on every H2 and the counter's reading above it. */
  readonly html: string;
  readonly chapters: readonly Chapter[];
  /** The whole tape, in seconds of reading. */
  readonly runtime: number;
}

/** A chart is looked at, not read: its labels and its table don't move the tape on. */
const CHART = /<figure class="chart [\s\S]*?<\/figure>/gu;

/** Plain text of an HTML fragment. */
const textOf = (html: string): string =>
  html
    .replaceAll(TAG, " ")
    .replaceAll(ENTITY, (_, name: string) => ENTITIES[name] ?? "")
    .replaceAll(/\s+/gu, " ")
    .trim();

const secondsOf = (html: string): number =>
  ((textOf(html.replaceAll(CHART, "")).match(WORD)?.length ?? 0) /
    WORDS_PER_MINUTE) *
  60;

/** A tape counter: `h:mm:ss`. */
export const counter = (seconds: number): string => {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60) % 60;
  return `${Math.floor(whole / 3600)}:${minutes.toString().padStart(2, "0")}:${(whole % 60).toString().padStart(2, "0")}`;
};

/** Splits a rendered body into chapters at its H2s. */
export const toTape = (html: string): Tape => {
  // With a capture group, `split` alternates: text, heading, text, heading, text…
  const [intro = "", ...rest] = html.split(HEADINGS);
  const chapters: Chapter[] = [];
  const ids = new Set<string>();
  let elapsed = secondsOf(intro);
  let out = intro;
  for (let index = 0; index < rest.length; index += 2) {
    const heading = rest[index] ?? "";
    const body = rest[index + 1] ?? "";
    const title = textOf(heading);
    let id = slugify(title) || `chapter-${chapters.length + 1}`;
    while (ids.has(id)) {
      id = `${id}-2`;
    }
    ids.add(id);
    chapters.push({ id, start: elapsed, title });
    out += `<p class="vcr-tc" aria-hidden="true">${counter(elapsed)}</p><h2 id="${id}">${heading}</h2>${body}`;
    elapsed += secondsOf(heading) + secondsOf(body);
  }
  return { chapters, html: out, runtime: elapsed };
};
