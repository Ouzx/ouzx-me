import { mountTelevision } from "@/shared/tv/tv.ts";
import type { Osd, Scene } from "@/shared/tv/tv.ts";

import type { Programme } from "./programme.ts";
import { blue, scenesOf } from "./scenes.ts";

/** Where the reader is on the tape, as the deck reads it. */
export interface Reading {
  /** The chapter under the reading line; -1 before the first. */
  readonly chapter: number;
  readonly counter: string;
  readonly mode: Osd["mode"];
  /** Tracking noise while the tape winds fast (0–1). */
  readonly track: number;
}

/** The channel dial's angle for channel `n` (2 to 13 across 270°). */
const dialAngle = (n: number) => -135 + (n - 2) * (270 / 11);

/** A set that is on: `update` follows the reader, `stop` switches it off. */
export interface TapeSet {
  readonly stop: () => void;
  readonly update: (reading: Reading) => void;
}

/**
 * The VCR page's set in motion: the tube warms up on a blue screen while the deck loads, then plays
 * the chapter under the reading line, with the counter and the transport's mode on screen and the
 * channel dial turning a notch per chapter. hyper-sync's tape adds its LED strip and remote.
 */
export const switchOn = (
  page: HTMLElement,
  programme: Programme
): TapeSet | undefined => {
  const slot = page.querySelector<HTMLElement>("[data-tv]");
  if (!slot) {
    return undefined;
  }
  const knob = page.querySelector<SVGGElement>(".tv-knob");
  const tv = mountTelevision(slot);
  let scenes: readonly Scene[] = scenesOf(programme);
  let shown: number | undefined;
  let ready = false;
  let stopped = false;
  let last: Reading | undefined;
  let strip: { scenes: readonly Scene[]; stop: () => void } | undefined;

  const update = (reading: Reading) => {
    last = reading;
    if (!ready) {
      return;
    }
    if (reading.chapter !== shown) {
      shown = reading.chapter;
      tv.play([scenes[reading.chapter + 1] ?? scenes[0] ?? blue], {
        burst: 140,
      });
      const channel = Math.min(13, 2 + Math.max(0, reading.chapter + 1) * 2);
      knob?.setAttribute("transform", `rotate(${dialAngle(channel)})`);
    }
    tv.setOsd({ counter: reading.counter, mode: reading.mode });
    tv.setFx({ track: reading.track });
  };

  tv.setFx({ vhs: 1 });
  tv.power(true, { speed: 1.9 });
  tv.play([blue], { silent: true });
  tv.setOsd({ counter: "0:00:00", mode: "LOAD" });
  const loading = setTimeout(() => {
    ready = true;
    if (last) {
      update(last);
    }
  }, 1100);

  const lightStrip = async () => {
    const { attach } = await import("./hyper-sync.ts");
    if (stopped) {
      return;
    }
    strip = attach(page, programme, scenes);
    ({ scenes } = strip);
    shown = undefined;
    if (last) {
      update(last);
    }
  };
  if (programme.hyperSync) {
    void lightStrip();
  }

  return {
    stop: () => {
      stopped = true;
      clearTimeout(loading);
      strip?.stop();
      tv.destroy();
      knob?.setAttribute("transform", `rotate(${dialAngle(2)})`);
    },
    update,
  };
};
