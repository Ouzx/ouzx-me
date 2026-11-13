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
  // Only the layers that take the picture's light get its colour, so the rest of the room keeps
  // its style while the picture changes (about 15 times a second).
  const lit = [...room.querySelectorAll<HTMLElement>(".room-dusk, .room-glow")];
  const light = (property: string, value: string | null) => {
    for (const layer of lit) {
      if (value === null) {
        layer.style.removeProperty(property);
      } else {
        layer.style.setProperty(property, value);
      }
    }
  };

  // The picture's colour falls on the room: a screen-blend glow and a tint in the evening shade.
  const tv = mountTelevision(slot, {
    onGlow: ([r, g, b]) => {
      const peak = Math.max(r, g, b, 1);
      const level = Math.min(1, peak / 150);
      const scaled = [r, g, b].map((c) => Math.round((c / peak) * 255 * level));
      const tint = [r, g, b].map((c) =>
        Math.round(255 * (0.5 + (0.5 * c) / peak))
      );
      light("--tv-glow", `rgb(${scaled.join(" ")})`);
      light("--tv-tint", `rgb(${tint.join(" ")})`);
      light("--tv-amount", (0.2 + 0.8 * level).toFixed(2));
    },
    onRest,
  });
  tv.power(true);

  return {
    stop: () => {
      tv.destroy();
      for (const property of ["--tv-glow", "--tv-tint", "--tv-amount"]) {
        light(property, null);
      }
    },
    tune: (index, slide) => {
      slide.prepend(tv.canvas);
      tv.play(shows[index] ?? [], { burst: 300, once: true });
    },
  };
};
