/**
 * What a tape plays on the VCR page's set (`scenes.ts`): its title card, then one scene per
 * chapter. The page hands over the words and the tape's layout as a JSON island
 * (`script[data-programme]`); the deck reads the chapters' places on the tape from it too.
 */
export interface Programme {
  readonly title: string;
  /** The summary's first sentence. */
  readonly line: string;
  /** The cover image (same origin), or none: the sleeve's colour with the station mark. */
  readonly cover: string | null;
  /** The sleeve's colourway on the shelf (1–4): the lower third's colour. */
  readonly colourway: number;
  /** The tape's length in seconds of reading. */
  readonly runtime: number;
  readonly chapters: readonly {
    readonly title: string;
    /** "CHAPTER 2", translated. */
    readonly label: string;
    readonly start: number;
  }[];
  /** hyper-sync's own pictures and remote (`hyper-sync.ts`). */
  readonly hyperSync?: {
    readonly leds: string;
    readonly sync: string;
    readonly frame: string;
    readonly wire: string;
    readonly cap: string;
    readonly phases: readonly string[];
    readonly licence: string;
  };
}

export const readProgramme = (): Programme | undefined => {
  const island = document.querySelector("script[data-programme]");
  return island?.textContent
    ? (JSON.parse(island.textContent) as Programme)
    : undefined;
};
