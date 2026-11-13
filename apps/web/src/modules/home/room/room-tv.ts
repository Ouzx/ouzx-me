import { programmes, readStation } from "@/shared/tv/station.ts";
import type { Scene } from "@/shared/tv/tv.ts";
import { mountTelevision } from "@/shared/tv/tv.ts";

/**
 * The room in motion: the television warms up and plays the station, its picture lights the room
 * and the channel knob turns. `stop()` puts everything back at rest.
 */

/** The channel dial's angle for channel `n` (2 to 13 across 270°). */
const dialAngle = (n: number) => -135 + (n - 2) * (270 / 11);

export const switchOn = (
  room: HTMLElement
): { stop: () => void } | undefined => {
  const station = readStation();
  const slot = room.querySelector<HTMLElement>("[data-tv]");
  if (!(station && slot)) {
    return undefined;
  }
  const now = room.querySelector<HTMLElement>("[data-now]");
  const badge = room.querySelector<HTMLElement>("[data-channel-number]");
  const knob = room.querySelector<SVGGElement>("[data-tv-body] .tv-knob");
  const dial = room.querySelector<HTMLButtonElement>("[data-channel]");
  const shows = programmes(station);
  const channels: { readonly n: number; readonly scenes: readonly Scene[] }[] =
    [
      { n: 2, scenes: shows.showreel },
      { n: 4, scenes: shows.tonight },
      { n: 7, scenes: shows.testcard },
      { n: 11, scenes: shows.snow },
    ];
  let channel = 0;

  // The picture's colour falls on the room: a screen-blend glow and a tint in the evening shade.
  const tv = mountTelevision(slot, {
    onGlow: ([r, g, b]) => {
      const peak = Math.max(r, g, b, 1);
      const level = Math.min(1, peak / 150);
      const scaled = [r, g, b].map((c) => Math.round((c / peak) * 255 * level));
      const tint = [r, g, b].map((c) =>
        Math.round(255 * (0.5 + (0.5 * c) / peak))
      );
      room.style.setProperty("--tv-glow", `rgb(${scaled.join(" ")})`);
      room.style.setProperty("--tv-tint", `rgb(${tint.join(" ")})`);
      room.style.setProperty("--tv-amount", (0.2 + 0.8 * level).toFixed(2));
    },
    onScene: (label) => {
      if (now) {
        now.textContent = label;
      }
    },
  });
  tv.power(true);
  tv.play(shows.showreel);

  const tuneChannel = (index: number) => {
    channel = (index + channels.length) % channels.length;
    const { n, scenes } = channels[channel] ?? { n: 2, scenes: shows.showreel };
    tv.play(scenes, { burst: 340 });
    if (badge) {
      badge.textContent = n.toString();
    }
    knob?.setAttribute("transform", `rotate(${dialAngle(n)})`);
  };
  const nextChannel = () => tuneChannel(channel + 1);
  if (dial) {
    dial.hidden = false;
    dial.addEventListener("click", nextChannel);
  }

  return {
    stop: () => {
      tv.destroy();
      dial?.removeEventListener("click", nextChannel);
      if (dial) {
        dial.hidden = true;
      }
      for (const property of ["--tv-glow", "--tv-tint", "--tv-amount"]) {
        room.style.removeProperty(property);
      }
      knob?.setAttribute("transform", `rotate(${dialAngle(2)})`);
      if (badge) {
        badge.textContent = "2";
      }
      if (now) {
        now.textContent = station.text.ident;
      }
    },
  };
};
