import { programmes, readStation } from "@/shared/tv/station.ts";
import { mountTelevision } from "@/shared/tv/tv.ts";

/**
 * The room in motion: the television warms up and plays the programme of the slide that is on,
 * inside that slide, so a swipe carries the live picture away with it. Its picture lights the
 * room. `stop()` puts everything back at rest.
 */
export interface LiveSet {
  /** Plays programme `index` once in `slide`, after a burst of snow, and holds it at rest. */
  readonly tune: (index: number, slide: HTMLElement) => void;
  readonly stop: () => void;
}

export const switchOn = (
  room: HTMLElement,
  onRest: () => void
): LiveSet | undefined => {
  const station = readStation();
  const slot = room.querySelector<HTMLElement>("[data-tv]");
  if (!(station && slot)) {
    return undefined;
  }
  const shows = programmes(station);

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
    onRest,
  });
  tv.power(true);

  return {
    stop: () => {
      tv.destroy();
      for (const property of ["--tv-glow", "--tv-tint", "--tv-amount"]) {
        room.style.removeProperty(property);
      }
    },
    tune: (index, slide) => {
      slide.prepend(tv.canvas);
      tv.play(shows[index] ?? [], { burst: 300, once: true });
    },
  };
};
