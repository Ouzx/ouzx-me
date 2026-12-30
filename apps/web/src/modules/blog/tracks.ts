import { slugify } from "@orkide/content/slug";

/** A side of a post: the lead-in before its first H2, then one track per H2. */
export interface Track {
  /** The heading's id (`undefined` for the lead-in, which starts the body). */
  readonly id: string | undefined;
  /** The heading's text (`undefined` for the lead-in). */
  readonly title: string | undefined;
  /** Where the track starts, in seconds of reading. */
  readonly start: number;
}

const HEADING = /<h2(?<attributes>\s[^>]*)?>(?<inner>[\s\S]*?)<\/h2>/gu;
const TAG = /<[^>]+>/gu;
/** A chart is looked at, not read: its labels and its table don't move the tape on. */
const CHART = /<figure class="chart [\s\S]*?<\/figure>/gu;
const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
const ENTITY = /&(?<entity>#\d+|#x[\da-f]+|amp|lt|gt|quot|apos|nbsp);/giu;
const NAMED: Readonly<Record<string, string>> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

/** The text of some HTML; `gap` stands in for every tag (a space keeps blocks' words apart). */
const text = (html: string, gap = ""): string =>
  html
    .replaceAll(TAG, gap)
    .replaceAll(ENTITY, (_, entity: string) => {
      if (entity.startsWith("#")) {
        return String.fromCodePoint(
          entity[1]?.toLowerCase() === "x"
            ? Number.parseInt(entity.slice(2), 16)
            : Number(entity.slice(1))
        );
      }
      return NAMED[entity.toLowerCase()] ?? "";
    })
    .trim();

const words = (html: string): number =>
  text(html.replaceAll(CHART, ""), " ").match(WORD)?.length ?? 0;

/** `m:ss`, as printed on a J-card. */
export const timecode = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;

/** The track's number on side A: `A1`, `A2`… */
export const trackName = (index: number): string => `A${index + 1}`;

/**
 * Splits a post's rendered HTML into tracks at its H2s and gives each H2 an id (from its words,
 * unique on the page) and its track mark (`data-track`, shown before the heading). Start times
 * share out the post's reading time by words, so the last track ends on the running time. A post
 * without H2s has no tracks.
 */
export const sideA = (
  html: string,
  minutes: number
): { html: string; tracks: Track[] } => {
  const headings = [...html.matchAll(HEADING)];
  if (headings.length === 0) {
    return { html, tracks: [] };
  }
  const bounds = [0, ...headings.map((match) => match.index), html.length];
  const counts = bounds
    .slice(0, -1)
    .map((start, index) => words(html.slice(start, bounds[index + 1])));
  const total = Math.max(
    1,
    counts.reduce((sum, count) => sum + count, 0)
  );
  const startOf = (index: number) =>
    Math.round(
      (counts.slice(0, index).reduce((sum, count) => sum + count, 0) / total) *
        minutes *
        60
    );
  const leadIn = (counts[0] ?? 0) > 0;
  const used = new Set<string>();
  const tracks: Track[] = leadIn
    ? [{ id: undefined, start: 0, title: undefined }]
    : [];
  let marked = html.slice(0, bounds[1]);
  for (const [index, heading] of headings.entries()) {
    const { attributes = "", inner = "" } = heading.groups ?? {};
    const title = text(inner);
    const base = slugify(title) || `track-${index + 1}`;
    let id = base;
    for (let copy = 2; used.has(id); copy += 1) {
      id = `${base}-${copy}`;
    }
    used.add(id);
    const start = startOf(index + 1);
    const mark = `${trackName(tracks.length)} · ${timecode(start)}`;
    tracks.push({ id, start, title });
    marked += `<h2 id="${id}" data-track="${mark}"${attributes}>${inner}</h2>`;
    marked += html.slice(heading.index + heading[0].length, bounds[index + 2]);
  }
  return { html: marked, tracks };
};
