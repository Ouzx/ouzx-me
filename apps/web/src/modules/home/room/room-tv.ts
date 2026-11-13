import { click, hiss } from "@/shared/sound/sound.ts";
import { programmes, readStation } from "@/shared/tv/station.ts";
import type { Scene } from "@/shared/tv/tv.ts";
import { ease, mountTelevision, seg } from "@/shared/tv/tv.ts";

/**
 * The room in motion: the television warms up and plays the station, its picture lights the room,
 * the channel knob turns, and on wide screens scrolling dollies the camera into the screen, which
 * turns to tonight's listings. `stop()` puts everything back at rest.
 */
/** The screen's centre on the stage (906, 434 of 1600 × 1000). */
const FOCUS = { x: 906 / 1600, y: 434 / 1000 };
const ZOOM = 0.62;
const WIDE = "(min-width: 1000px) and (min-aspect-ratio: 5/4)";

/** The channel dial's angle for channel `n` (2 to 13 across 270°). */
const dialAngle = (n: number) => -135 + (n - 2) * (270 / 11);

export const switchOn = (
  room: HTMLElement
): { stop: () => void } | undefined => {
  const station = readStation();
  const slot = room.querySelector<HTMLElement>("[data-tv]");
  const stage = room.querySelector<HTMLElement>(".room-stage");
  if (!(station && slot && stage)) {
    return undefined;
  }
  const now = room.querySelector<HTMLElement>("[data-now]");
  const badge = room.querySelector<HTMLElement>("[data-channel-number]");
  const knob = room.querySelector<SVGGElement>("[data-tv-body] .tv-knob");
  const dial = room.querySelector<HTMLButtonElement>("[data-channel]");
  const back = room.querySelector<SVGElement>(".room-back");
  const front = room.querySelector<SVGElement>(".room-front");
  const programme = room.querySelector<HTMLElement>(".room-programme");
  const cue = room.querySelector<HTMLElement>(".room-cue");
  const shows = programmes(station);
  const channels: { readonly n: number; readonly scenes: readonly Scene[] }[] =
    [
      { n: 2, scenes: shows.showreel },
      { n: 4, scenes: shows.tonight },
      { n: 7, scenes: shows.testcard },
      { n: 11, scenes: shows.snow },
    ];
  let channel = 0;
  let tonight = false;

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
    tonight = false;
    tv.play(scenes, { burst: 340 });
    if (badge) {
      badge.textContent = n.toString();
    }
    knob?.setAttribute("transform", `rotate(${dialAngle(n)})`);
    click();
    hiss(0.32);
  };
  const nextChannel = () => tuneChannel(channel + 1);
  if (dial) {
    dial.hidden = false;
    dial.addEventListener("click", nextChannel);
  }

  /* The camera: on wide screens the room is pinned while scrolling moves in on the screen. */
  const wide = matchMedia(WIDE);
  const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
  let frame = 0;
  let lastKey = "";

  /** How far the pinned room has been scrolled through, 0 to 1. */
  const progress = () => {
    const pin = room.firstElementChild;
    if (room.dataset.dolly === undefined || !pin) {
      return 0;
    }
    const span = room.offsetHeight - (pin as HTMLElement).offsetHeight;
    const travelled =
      pin.getBoundingClientRect().top - room.getBoundingClientRect().top;
    return span > 0 ? Math.min(1, Math.max(0, travelled / span)) : 0;
  };

  const shoot = () => {
    frame = 0;
    const p = progress();
    const e = ease.inOut(p);
    pointer.x += (pointer.tx - pointer.x) * 0.12;
    pointer.y += (pointer.ty - pointer.y) * 0.12;
    const key = `${p.toFixed(4)}|${pointer.x.toFixed(3)}|${pointer.y.toFixed(3)}`;
    if (key !== lastKey) {
      lastKey = key;
      const frameBox = stage.parentElement?.getBoundingClientRect();
      const width = frameBox?.width ?? 0;
      const k = stage.offsetWidth / 1600;
      const focusLeft = stage.offsetLeft + stage.offsetWidth * FOCUS.x;
      const focusTop = stage.offsetTop + stage.offsetHeight * FOCUS.y;
      const dx = (width / 2 - focusLeft) * e;
      const dy = ((frameBox?.height ?? 0) / 2 - focusTop) * e;
      stage.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${(1 + ZOOM * e).toFixed(4)})`;
      back?.style.setProperty(
        "transform",
        `translate(${(-pointer.x * 10 * k).toFixed(1)}px, ${(-pointer.y * 6 * k).toFixed(1)}px)`
      );
      front?.style.setProperty(
        "transform",
        `translate(${(pointer.x * 26 * k).toFixed(1)}px, ${((pointer.y * 12 + e * 180) * k).toFixed(1)}px)`
      );
      if (programme && room.dataset.dolly !== undefined) {
        const fade = seg(p, 0.03, 0.3);
        programme.style.opacity = (1 - fade).toString();
        programme.style.translate = `${(-70 * fade).toFixed(1)}px 0`;
        programme.style.visibility = fade >= 1 ? "hidden" : "";
      }
      if (cue) {
        cue.style.opacity = (1 - seg(p, 0, 0.08)).toString();
      }
    }
    if (channel === 0) {
      if (p > 0.72 && !tonight) {
        tonight = true;
        tv.play(shows.tonight);
        hiss(0.2);
      } else if (p < 0.55 && tonight) {
        tonight = false;
        tv.play(shows.showreel);
        hiss(0.2);
      }
    }
    const settling =
      Math.abs(pointer.tx - pointer.x) > 0.001 ||
      Math.abs(pointer.ty - pointer.y) > 0.001;
    if (settling) {
      frame = requestAnimationFrame(shoot);
    }
  };
  const schedule = () => {
    if (!frame) {
      frame = requestAnimationFrame(shoot);
    }
  };
  const layout = () => {
    room.toggleAttribute("data-dolly", wide.matches);
    // A close camera needs more pixels: the picture is drawn for the zoomed-in size.
    tv.resize(wide.matches ? 1 + ZOOM : 1);
    lastKey = "";
    schedule();
  };
  const aim = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") {
      return;
    }
    const box = room.getBoundingClientRect();
    pointer.tx = ((event.clientX - box.left) / box.width) * 2 - 1;
    pointer.ty = ((event.clientY - box.top) / box.height) * 2 - 1;
    schedule();
  };
  const rest = () => {
    pointer.tx = 0;
    pointer.ty = 0;
    schedule();
  };

  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", layout);
  wide.addEventListener("change", layout);
  room.addEventListener("pointermove", aim);
  room.addEventListener("pointerleave", rest);
  layout();

  return {
    stop: () => {
      tv.destroy();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", schedule);
      removeEventListener("resize", layout);
      wide.removeEventListener("change", layout);
      room.removeEventListener("pointermove", aim);
      room.removeEventListener("pointerleave", rest);
      dial?.removeEventListener("click", nextChannel);
      if (dial) {
        dial.hidden = true;
      }
      delete room.dataset.dolly;
      for (const property of ["--tv-glow", "--tv-tint", "--tv-amount"]) {
        room.style.removeProperty(property);
      }
      for (const element of [stage, back, front, programme, cue]) {
        element?.style.removeProperty("transform");
        element?.style.removeProperty("translate");
        element?.style.removeProperty("opacity");
        element?.style.removeProperty("visibility");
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
