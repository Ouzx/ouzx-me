import { chime, radio, radioStop } from "@/shared/sound/sound.ts";
import { testcard } from "@/shared/tv/station.ts";
import type { Scene } from "@/shared/tv/tv.ts";
import {
  drawMark,
  font,
  H,
  mountTelevision,
  paint,
  picture,
  rgba,
  spaced,
  W,
} from "@/shared/tv/tv.ts";

import type { OffAirWords } from "./words.ts";

/** Channel 13: the test card somewhere under the snow, "NO SIGNAL" while the snow is heavy. */
const noSignal = (words: OffAirWords, snow: () => number): Scene => {
  const card = testcard({ text: words });
  return {
    draw: (ctx, t) => {
      card.draw(ctx, t);
      ctx.save();
      ctx.fillStyle = picture.white;
      ctx.shadowColor = rgba(picture.black, 0.9);
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 3;
      ctx.font = font.led(40);
      ctx.textAlign = "right";
      ctx.fillText(words.channel, 598, 62);
      if (snow() > 0.22) {
        ctx.shadowColor = "transparent";
        ctx.fillStyle = rgba(picture.black, 0.6);
        ctx.fillRect(150, 192, 340, 92);
        ctx.fillStyle = picture.white;
        ctx.font = font.led(50);
        ctx.textAlign = "center";
        ctx.fillText(words.noSignal, 320, 254);
      }
      ctx.restore();
    },
    dur: 9999,
    label: words.noSignal,
  };
};

/** The station's stand-by slide: a turning sunburst, the mark, a clock counting the wait. */
const standBy = (words: OffAirWords): Scene => ({
  draw: (ctx, t) => {
    ctx.fillStyle = picture.teal;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(320, 118);
    ctx.rotate(t * 0.12);
    ctx.fillStyle = rgba(paint.mustard, 0.2);
    for (let ray = 0; ray < 18; ray += 1) {
      ctx.rotate((Math.PI * 2) / 18);
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(-30, -440);
      ctx.lineTo(30, -440);
      ctx.lineTo(6, 0);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = picture.dark;
    ctx.beginPath();
    ctx.arc(320, 118, 70, 0, Math.PI * 2);
    ctx.fill();
    drawMark(ctx, 271, 102.5, 0.5, picture.cream);
    ctx.fillStyle = picture.cream;
    ctx.font = font.label(14);
    spaced(ctx, words.technical, 320, 236, 3, "center");
    ctx.fillStyle = paint.mustard;
    ctx.fillRect(0, 258, W, 92);
    ctx.fillStyle = picture.dark;
    ctx.font = font.display(800, 46);
    ctx.textAlign = "center";
    ctx.fillText(words.standBy, 320, 320);
    ctx.textAlign = "left";
    const angle = Math.floor(t) * (Math.PI / 30);
    ctx.lineWidth = 3;
    ctx.strokeStyle = picture.cream;
    ctx.beginPath();
    ctx.arc(320, 404, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = paint.tomato;
    ctx.beginPath();
    ctx.moveTo(320, 404);
    ctx.lineTo(320 + Math.sin(angle) * 24, 404 - Math.cos(angle) * 24);
    ctx.stroke();
  },
  dur: 9999,
  label: words.standBy,
});

/**
 * The off-air set warmed up: a 404 tunes through snow towards the test card (the fine tuning
 * finds it near 63 of 100), a 500 rolls until the vertical hold is set near the middle. The lamp
 * lights and the set chimes when the picture locks.
 */
export const switchOn = (
  set: HTMLElement
): { stop: () => void } | undefined => {
  const slot = set.querySelector<HTMLElement>("[data-tv]");
  const knob = set.querySelector<HTMLElement>("[data-knob]");
  const input = knob?.querySelector("input");
  const lamp = knob?.querySelector<HTMLElement>(".o-lamp");
  const locked = knob?.querySelector("[data-locked-text]")?.textContent?.trim();
  const island = set.querySelector("script[data-offair-words]")?.textContent;
  if (!(slot && knob && input && lamp && locked && island)) {
    return undefined;
  }
  const words = JSON.parse(island) as OffAirWords;
  const lost = set.dataset.offair === "404";
  let snow = 0;
  let lock = false;

  const tv = mountTelevision(slot);
  tv.play([lost ? noSignal(words, () => snow) : standBy(words)], {
    silent: true,
  });
  tv.power(true, { speed: 1.4 });

  /** The lamp lights, and assistive tech hears the knob's value as "Station found". */
  const showLock = () => {
    if (lock) {
      lamp.dataset.tone = "ok";
      input.setAttribute("aria-valuetext", locked);
    } else {
      delete lamp.dataset.tone;
      input.removeAttribute("aria-valuetext");
    }
  };

  const tune = (heard: boolean) => {
    const value = Number(input.value);
    let now = false;
    if (lost) {
      const detune = Math.min(1, Math.abs(value - 63) / 34);
      now = Math.abs(value - 63) <= 3;
      snow = now ? 0 : 0.94 * detune ** 1.2;
      tv.setSnow(snow);
      if (heard) {
        radio(now ? 0 : detune);
      }
    } else {
      now = Math.abs(value - 50) <= 4;
      tv.setHold(now ? 0 : ((value - 50) / 50) * 1.7);
    }
    if (now !== lock) {
      lock = now;
      showLock();
      if (lock) {
        chime();
      }
    }
  };
  const onInput = () => tune(true);
  input.addEventListener("input", onInput);
  knob.hidden = false;
  tune(false);

  return {
    stop: () => {
      tv.destroy();
      radioStop();
      input.removeEventListener("input", onInput);
      knob.hidden = true;
      lock = false;
      showLock();
    },
  };
};
