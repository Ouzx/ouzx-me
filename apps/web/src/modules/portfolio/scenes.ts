import {
  drawLogo,
  ease,
  font,
  H,
  picture,
  rgba,
  seg,
  SLEEVES,
  spaced,
  W,
  wrap,
} from "@/shared/tv/tv.ts";
import type { Scene } from "@/shared/tv/tv.ts";

import type { Programme } from "./programme.ts";

/* The pictures a tape plays on the VCR page's set: a title card, then one per chapter. */

/** The largest size, down to 22 px, at which `text` fits `width`. */
const fit = (
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  width: number
): void => {
  let current = size;
  ctx.font = font.display(weight, current);
  while (current > 22 && ctx.measureText(text).width > width) {
    current -= 2;
    ctx.font = font.display(weight, current);
  }
};

/** `text` in at most `max` lines of `width`, the last one ending in "…" when it runs over. */
export const lines = (
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  max: number
): string[] => {
  const all = wrap(ctx, text, width);
  if (all.length <= max) {
    return all;
  }
  let last = all[max - 1] ?? "";
  while (last && ctx.measureText(`${last}…`).width > width) {
    last = last.slice(0, last.lastIndexOf(" "));
  }
  return [...all.slice(0, max - 1), `${last}…`];
};

/** A blue screen: the deck is loading the tape. */
export const blue: Scene = {
  draw: (ctx) => {
    ctx.fillStyle = picture.blue;
    ctx.fillRect(0, 0, W, H);
  },
  dur: 9999,
  label: "",
};

/** The scenes of a tape: its title card, then one per chapter, in order. */
export const scenesOf = (programme: Programme): Scene[] => {
  const sleeve = SLEEVES[programme.colourway - 1] ?? SLEEVES[0];
  let image: HTMLImageElement | undefined;
  if (programme.logo) {
    image = new Image();
    image.decoding = "async";
    image.src = `${programme.logo}?w=640`;
  }

  /** The logo on the sleeve's paper, breathing; without one, the title's first letter. */
  const backdrop = (ctx: CanvasRenderingContext2D, t: number) => {
    const zoom = 1 + 0.02 * Math.sin(t * 0.4);
    ctx.fillStyle = sleeve.light;
    ctx.fillRect(0, 0, W, H);
    drawLogo(
      ctx,
      image,
      programme.title,
      [320 - 240 * zoom, 150 - 90 * zoom, 480 * zoom, 180 * zoom],
      sleeve.dark
    );
  };

  const titleCard: Scene = {
    draw: (ctx, t) => {
      backdrop(ctx, t);
      const shade = ctx.createLinearGradient(0, 200, 0, H);
      shade.addColorStop(0, rgba(picture.black, 0));
      shade.addColorStop(1, rgba(picture.black, 0.92));
      ctx.fillStyle = shade;
      ctx.fillRect(0, 200, W, H - 200);
      const rise = ease.out(seg(t, 0.1, 0.7));
      ctx.save();
      ctx.globalAlpha = rise;
      ctx.translate(0, (1 - rise) * 24);
      ctx.fillStyle = picture.white;
      fit(ctx, programme.title, 800, 68, 540);
      ctx.fillText(programme.title, 48, 352);
      ctx.font = font.display(500, 20);
      ctx.fillStyle = rgba(picture.white, 0.86);
      for (const [row, text] of lines(ctx, programme.line, 540, 2).entries()) {
        ctx.fillText(text, 50, 388 + row * 24);
      }
      ctx.restore();
    },
    dur: 9999,
    label: programme.title,
  };

  const chapterCard = (chapter: Programme["chapters"][number]): Scene => ({
    draw: (ctx, t) => {
      backdrop(ctx, t);
      const pin = ease.out(seg(t, 0.05, 0.5));
      ctx.fillStyle = sleeve.band;
      ctx.fillRect(0, 300, W * pin, 112);
      ctx.fillStyle = sleeve.dark;
      ctx.fillRect(0, 300, 10, 112);
      ctx.save();
      ctx.globalAlpha = seg(t, 0.25, 0.6);
      ctx.fillStyle = sleeve.ink;
      ctx.font = font.label(11);
      spaced(ctx, chapter.label, 40, 334, 4);
      ctx.fillStyle = sleeve.title;
      fit(ctx, chapter.title, 800, 40, 560);
      ctx.fillText(chapter.title, 40, 384);
      ctx.restore();
    },
    dur: 9999,
    label: chapter.title,
  });

  return [titleCard, ...programme.chapters.map(chapterCard)];
};
