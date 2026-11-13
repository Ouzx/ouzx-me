/** Licences a track may carry, with the deed a credit links to. */
export const licences = {
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC0 1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
} as const;

export interface Track {
  readonly title: string;
  readonly artist: string;
  readonly licence: keyof typeof licences;
  /** The track's page at its source, where its licence is stated. */
  readonly source: string;
  /**
   * The file on ouzx.me. Host it in R2 and serve it through the media route
   * (`/api/media/<sha256>.mp3`): Safari plays audio only from a server that answers Range
   * requests, which Workers Static Assets does not. A track without a file is not on the air.
   */
  readonly src?: string;
}

const incompetech = (isrc: string) =>
  `https://incompetech.com/music/royalty-free/index.html?isrc=${isrc}`;

/**
 * The header radio's station: lounge, bossa, soul and jazz from the 60s to the 90s. It starts on a
 * random song, then plays them in this order and round again. Every track is licensed for reuse
 * and credited while it plays.
 */
export const tracks: readonly Track[] = [
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1700069"),
    title: "Bossa Antigua",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1600054"),
    title: "Lobby Time",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1700075"),
    title: "Deuces",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1700077"),
    title: "Smooth Lovin",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1500017"),
    title: "Ultralounge",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1500022"),
    title: "Hep Cats",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1100602"),
    title: "Disco Lounge",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1700074"),
    title: "Jazz Brunch",
  },
];

/** The tracks whose file is hosted: the radio shows only when there is one. */
export const playlist = tracks.filter(
  (track): track is Track & { src: string } => track.src !== undefined
);
