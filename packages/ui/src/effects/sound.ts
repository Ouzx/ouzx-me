/**
 * The living room's sounds, synthesized with Web Audio (no files). Each sound is a list of voices:
 * filtered noise or a tone with an envelope, `at` seconds after the start. Sound is off until the
 * visitor turns the masthead's switch on.
 */
interface Noise {
  readonly kind: "noise";
  /** Seconds. */
  readonly dur: number;
  readonly vol: number;
  /** Filter centre (or cut-off) in Hz. */
  readonly freq: number;
  readonly q: number;
  readonly filter?: "bandpass" | "lowpass";
  readonly at?: number;
}

interface Tone {
  readonly kind: "tone";
  /** Hz, gliding to `to` when set. */
  readonly f: number;
  readonly to?: number;
  readonly dur: number;
  readonly vol: number;
  readonly wave?: "sine" | "square" | "triangle";
  readonly at?: number;
}

export type Voice = Noise | Tone;

const chimeNotes = [659.25, 830.61, 987.77, 1318.5];

export const sound = {
  /** Four rising notes: sound switched on, a station found, a message sent. */
  chime: chimeNotes.flatMap((f, index): Tone[] => [
    {
      at: index * 0.17,
      dur: 0.9,
      f,
      kind: "tone",
      vol: 0.06,
      wave: "triangle",
    },
    { at: index * 0.17, dur: 0.5, f: f * 2, kind: "tone", vol: 0.015 },
  ]),
  /** A switch or a key's contact: a tick of noise and a high blip. */
  click: [
    { dur: 0.03, freq: 3200, kind: "noise", q: 2, vol: 0.4 },
    { dur: 0.02, f: 1800, kind: "tone", vol: 0.04, wave: "square" },
  ],
  /** A cassette dropping into a deck, a tape into the VCR. */
  clunk: [
    { dur: 0.22, f: 110, kind: "tone", to: 50, vol: 0.32 },
    {
      dur: 0.08,
      filter: "lowpass",
      freq: 700,
      kind: "noise",
      q: 0.7,
      vol: 0.4,
    },
    { at: 0.09, dur: 0.04, freq: 2600, kind: "noise", q: 2, vol: 0.25 },
  ],
  /** A picture tube warming up. */
  degauss: [
    { dur: 0.9, f: 62, kind: "tone", to: 40, vol: 0.26 },
    { dur: 0.6, f: 124, kind: "tone", to: 90, vol: 0.07, wave: "triangle" },
    { dur: 0.35, freq: 6000, kind: "noise", q: 0.3, vol: 0.1 },
  ],
  /** Static between channels. */
  hiss: { dur: 0.25, freq: 4200, kind: "noise", q: 0.4, vol: 0.16 },
  /** A piano key going down: a thud under the click. */
  key: [
    { dur: 0.05, freq: 1400, kind: "noise", q: 1.5, vol: 0.35 },
    { dur: 0.07, f: 150, kind: "tone", to: 80, vol: 0.18 },
  ],
  /** Gain of everything. */
  master: 0.5,
  /** A tape transport's motor: a sawtooth hum through a low-pass. */
  motor: { cutoff: 300, from: 36, to: 52, vol: 0.07 },
  /**
   * Tuning the radio: hiss that grows with the distance from a station (`detune`, 0–1), and a
   * heterodyne whistle near one. It fades out when the dial rests for `idle` ms.
   */
  radio: {
    hiss: { floor: 0.02, freq: 1800, q: 0.5, range: 0.12 },
    idle: 1400,
    whistle: { base: 90, below: 0.6, sweep: 3800, vol: 0.045 },
  },
} as const satisfies Record<string, unknown>;

/** The voice lists, by name. */
export type Cue = "click" | "key" | "clunk" | "degauss" | "chime";
export const cues: Record<Cue, readonly Voice[]> = sound;
