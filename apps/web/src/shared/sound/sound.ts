import { cues, sound } from "@orkide/ui/effects/sound";
import type { Cue, Voice } from "@orkide/ui/effects/sound";

export const SOUND_STORAGE_KEY = "orkide-sound";

/** True when the visitor switched sound on for this browser. Off by default. */
export const soundOn = (): boolean => {
  try {
    return localStorage.getItem(SOUND_STORAGE_KEY) === "on";
  } catch {
    return false;
  }
};

interface Desk {
  readonly ac: AudioContext;
  readonly master: GainNode;
  readonly noise: AudioBuffer;
}

let desk: Desk | undefined;

/** The shared audio graph, built on the first sound (after a user gesture), only while sound is on. */
const open = (): Desk | undefined => {
  if (!soundOn()) {
    return undefined;
  }
  try {
    if (!desk) {
      const ac = new AudioContext();
      const master = ac.createGain();
      master.gain.value = sound.master;
      master.connect(ac.destination);
      const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const data = noise.getChannelData(0);
      for (let index = 0; index < data.length; index += 1) {
        data[index] = Math.random() * 2 - 1;
      }
      desk = { ac, master, noise };
    }
    void desk.ac.resume();
    return desk;
  } catch {
    return undefined;
  }
};

/** Attack, hold and exponential release on a gain. */
const envelope = (
  gain: GainNode,
  start: number,
  [attack, hold, release]: readonly [number, number, number],
  peak: number
) => {
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.setValueAtTime(peak, start + attack + hold);
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    start + attack + hold + release
  );
};

const voice = ({ ac, master, noise }: Desk, part: Voice) => {
  const start = ac.currentTime + (part.at ?? 0);
  const gain = ac.createGain();
  gain.connect(master);
  if (part.kind === "noise") {
    const source = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    source.buffer = noise;
    source.loop = true;
    filter.type = part.filter ?? "bandpass";
    filter.frequency.value = part.freq;
    filter.Q.value = part.q;
    envelope(gain, start, [0.004, part.dur * 0.4, part.dur * 0.6], part.vol);
    source.connect(filter).connect(gain);
    source.start(start, Math.random() * 1.5);
    source.stop(start + part.dur + 0.1);
    return;
  }
  const oscillator = ac.createOscillator();
  oscillator.type = part.wave ?? "sine";
  oscillator.frequency.setValueAtTime(part.f, start);
  if (part.to) {
    oscillator.frequency.exponentialRampToValueAtTime(
      part.to,
      start + part.dur
    );
  }
  envelope(gain, start, [0.005, part.dur * 0.2, part.dur * 0.8], part.vol);
  oscillator.connect(gain);
  oscillator.start(start);
  oscillator.stop(start + part.dur + 0.1);
};

/** Plays one of the set's cues: `click`, `key`, `clunk`, `degauss`, `chime`. */
export const play = (cue: Cue): void => {
  const open_ = open();
  if (open_) {
    for (const part of cues[cue]) {
      voice(open_, part);
    }
  }
};

export const click = (): void => play("click");
export const chime = (): void => play("chime");

/** Static between channels, `dur` seconds of it. */
export const hiss = (dur: number = sound.hiss.dur): void => {
  const open_ = open();
  if (open_) {
    voice(open_, { ...sound.hiss, dur });
  }
};

/** A tape transport's motor running up for `dur` seconds. */
export const motor = (dur = 1.2): void => {
  const open_ = open();
  if (!open_) {
    return;
  }
  const { ac, master } = open_;
  const { cutoff, from, to, vol } = sound.motor;
  const start = ac.currentTime;
  const oscillator = ac.createOscillator();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  oscillator.type = "sawtooth";
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.linearRampToValueAtTime(to, start + dur);
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  envelope(gain, start, [0.08, dur * 0.6, dur * 0.4], vol);
  oscillator.connect(filter).connect(gain).connect(master);
  oscillator.start(start);
  oscillator.stop(start + dur + 0.1);
};

interface Tuner {
  readonly hissGain: GainNode;
  readonly whistle: OscillatorNode;
  readonly whistleGain: GainNode;
  readonly source: AudioBufferSourceNode;
  idle?: ReturnType<typeof setTimeout>;
}

let tuner: Tuner | undefined;

/** Fades the radio's hiss and whistle out. */
export const radioStop = (): void => {
  const current = tuner;
  if (!(current && desk)) {
    return;
  }
  tuner = undefined;
  const now = desk.ac.currentTime;
  current.hissGain.gain.setTargetAtTime(0, now, 0.1);
  current.whistleGain.gain.setTargetAtTime(0, now, 0.1);
  setTimeout(() => {
    current.source.stop();
    current.whistle.stop();
  }, 700);
};

/** The radio between stations: `detune` 0 is on a station, 1 far from any. */
export const radio = (detune: number): void => {
  const open_ = open();
  if (!open_) {
    return;
  }
  const { ac, master, noise } = open_;
  const { hiss: band, idle, whistle } = sound.radio;
  if (!tuner) {
    const source = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const hissGain = ac.createGain();
    const oscillator = ac.createOscillator();
    const whistleGain = ac.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = band.freq;
    filter.Q.value = band.q;
    hissGain.gain.value = 0;
    whistleGain.gain.value = 0;
    source.connect(filter).connect(hissGain).connect(master);
    oscillator.connect(whistleGain).connect(master);
    source.start();
    oscillator.start();
    tuner = { hissGain, source, whistle: oscillator, whistleGain };
  }
  const now = ac.currentTime;
  tuner.hissGain.gain.setTargetAtTime(
    band.floor + band.range * detune,
    now,
    0.05
  );
  tuner.whistleGain.gain.setTargetAtTime(
    detune > 0.02 && detune < whistle.below
      ? whistle.vol * (1 - detune / whistle.below)
      : 0,
    now,
    0.05
  );
  tuner.whistle.frequency.setTargetAtTime(
    whistle.base + detune * whistle.sweep,
    now,
    0.03
  );
  clearTimeout(tuner.idle);
  tuner.idle = setTimeout(radioStop, idle);
};

/** Stores the choice; listeners hear `soundchange` on document. */
export const storeSound = (on: boolean): void => {
  try {
    if (on) {
      localStorage.setItem(SOUND_STORAGE_KEY, "on");
    } else {
      localStorage.removeItem(SOUND_STORAGE_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode): the choice lasts for the page.
  }
  if (!on) {
    radioStop();
  }
  document.dispatchEvent(new Event("soundchange"));
};
