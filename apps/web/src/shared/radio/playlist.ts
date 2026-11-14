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
    src: "/api/media/6740bbd770c473eb0e1b882068397944082629f2bdca4f879bc316e566939eeb.mp3",
    title: "Bossa Antigua",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1600054"),
    src: "/api/media/2243d95e417fb19c635896fae9b13cc5e4233f5c98768e6c71a737fd12323994.mp3",
    title: "Lobby Time",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1700075"),
    src: "/api/media/df1bf385bf8e099fd1d144f8561f654b725c2243f0d42ee0e7066e4c4ff89773.mp3",
    title: "Deuces",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1700077"),
    src: "/api/media/8b6cda1855572af62b5eec79d27af70af7fa2ff744851d9bae92934351b8f1fa.mp3",
    title: "Smooth Lovin",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1500017"),
    src: "/api/media/8314cb62809cd87b9b8b0485b147925ebbf880f1e423a38fad6de7025b05b985.mp3",
    title: "Ultralounge",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1500022"),
    src: "/api/media/e8a356b562dc052dd4f4e9c6029a44d0ae9d4d202d4863500e9521e2319ea454.mp3",
    title: "Hep Cats",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1100602"),
    src: "/api/media/33d8cef98131033e0f0c68be733e209d5fe4b31c45b1a60af3d815ed18134220.mp3",
    title: "Disco Lounge",
  },
  {
    artist: "Kevin MacLeod",
    licence: "CC BY 4.0",
    source: incompetech("USUAN1700074"),
    src: "/api/media/9be4bbee7a90a56d35d7ea5ec1a6e58fa8e1833ed309f48eb61ec110f1e8c202.mp3",
    title: "Jazz Brunch",
  },
];

/** The tracks whose file is hosted: the radio shows only when there is one. */
export const playlist = tracks.filter(
  (track): track is Track & { src: string } => track.src !== undefined
);
