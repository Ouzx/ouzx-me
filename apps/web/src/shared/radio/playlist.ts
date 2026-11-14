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

/**
 * The header radio's station: lofi to work to, HoliznaCC0's "Winter Lofi" and "Spring at last"
 * (dedicated to the public domain; credited all the same). It starts on a random song, then plays
 * them in this order and round again.
 */
export const tracks: readonly Track[] = [
  {
    artist: "HoliznaCC0",
    licence: "CC0 1.0",
    source:
      "https://freemusicarchive.org/music/holiznacc0/winter-lofi/fire-place/",
    src: "/api/media/689f3e99c8a5150d0d7d0d371ae78e8bca2800326bdf6583151b2eaf5d0e3b3f.mp3",
    title: "Fire Place",
  },
  {
    artist: "HoliznaCC0",
    licence: "CC0 1.0",
    source:
      "https://freemusicarchive.org/music/holiznacc0/winter-lofi/first-snowmp3/",
    src: "/api/media/b114187c200161f47bb3fe0aa3d295a3a494f5021f09a24b4c634c9572908396.mp3",
    title: "First Snow",
  },
  {
    artist: "HoliznaCC0",
    licence: "CC0 1.0",
    source:
      "https://freemusicarchive.org/music/holiznacc0/spring-at-last-lofi-tape/spring-at-last/",
    src: "/api/media/eb633218e59ceca2952272fc60ca2fdaacd94502f02011342af56bd688fca125.mp3",
    title: "Spring At Last",
  },
  {
    artist: "HoliznaCC0",
    licence: "CC0 1.0",
    source:
      "https://freemusicarchive.org/music/holiznacc0/winter-lofi/snow-drift/",
    src: "/api/media/9151dbaf1c3fec82b628b1bfa73697ad19cc4b8834f7b652800fcbdfa58832c4.mp3",
    title: "Snow Drift",
  },
  {
    artist: "HoliznaCC0",
    licence: "CC0 1.0",
    source:
      "https://freemusicarchive.org/music/holiznacc0/spring-at-last-lofi-tape/sense-of-purpose/",
    src: "/api/media/91a1e80d5335250dac41dd4929ad628ab7fa68b48a9e03e0736e00b22e7d0985.mp3",
    title: "Sense Of Purpose",
  },
  {
    artist: "HoliznaCC0",
    licence: "CC0 1.0",
    source:
      "https://freemusicarchive.org/music/holiznacc0/winter-lofi/winter-blues/",
    src: "/api/media/0a7b424936ca93c5d1dfc585a9291198870f304e42f3be7320defd70c76f474e.mp3",
    title: "Winter Blues",
  },
  {
    artist: "HoliznaCC0",
    licence: "CC0 1.0",
    source:
      "https://freemusicarchive.org/music/holiznacc0/spring-at-last-lofi-tape/april-showers/",
    src: "/api/media/6121c0ea0f15fbe6618d8859beeeafa37a321c56ea36e18ef0e00525631e3e7a.mp3",
    title: "April Showers",
  },
  {
    artist: "HoliznaCC0",
    licence: "CC0 1.0",
    source:
      "https://freemusicarchive.org/music/holiznacc0/winter-lofi/2-hour-delay-1/",
    src: "/api/media/5ce5ec4249f7ef3a54bb8f6fe2a2019073be6d7a355c954da129ac6addb387b8.mp3",
    title: "2 Hour Delay",
  },
  {
    artist: "HoliznaCC0",
    licence: "CC0 1.0",
    source:
      "https://freemusicarchive.org/music/holiznacc0/spring-at-last-lofi-tape/kids/",
    src: "/api/media/863c83465e0891261ac4aa2dcee24f27dda93059b8436135d9eb8c0ba447b0ff.mp3",
    title: "Kids",
  },
];

/** The tracks whose file is hosted: the radio shows only when there is one. */
export const playlist = tracks.filter(
  (track): track is Track & { src: string } => track.src !== undefined
);
