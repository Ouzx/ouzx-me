import {
  cover,
  drawMark,
  ease,
  font,
  H,
  paint,
  picture,
  rgba,
  seg,
  spaced,
  W,
  wrap,
} from "./tv.ts";
import type { Scene } from "./tv.ts";

/**
 * Ouzx.me's station: the programmes its television plays. The page hands over the words (Paraglide
 * messages, so the runtime stays off the client) and the content as a JSON island
 * (`script[type="application/json"][data-station]`).
 */
export interface Station {
  readonly owner: string;
  readonly projects: readonly {
    readonly title: string;
    readonly line: string;
    /** A cover image (same origin), or none: the set shows itself. */
    readonly cover: string | null;
    /** The sleeve's colourway on the shelf: its accent on screen. */
    readonly colourway: number;
    /** "On tape · 1 of 2", translated. */
    readonly onTape: string;
  }[];
  readonly posts: readonly { readonly title: string }[];
  readonly text: {
    readonly ident: string;
    readonly blogAndPortfolio: string;
    readonly channel: string;
    readonly writing: string;
    readonly writingHead: string;
    readonly tonight: string;
    readonly tonightHead: string;
    readonly channelShort: string;
    readonly sideA: string;
    readonly testcard: string;
    readonly lines: string;
    readonly snow: string;
  };
}

/** Reads the station's JSON island, or undefined when the page has none. */
export const readStation = (): Station | undefined => {
  const island = document.querySelector("script[data-station]");
  return island?.textContent
    ? (JSON.parse(island.textContent) as Station)
    : undefined;
};

const { mustard } = paint;
const { tomato } = paint;

/** The channel number in the corner, as stations burned it in. */
const bug = (ctx: CanvasRenderingContext2D, channel = "2") => {
  ctx.save();
  ctx.strokeStyle = picture.bug;
  ctx.fillStyle = picture.bug;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(40, 40, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = font.display(800, 16);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(channel, 40, 41);
  ctx.restore();
};

/** Mark units to canvas units: the ident draws the mark at ×2 from (88, 148). */
const at = (points: [number, number][]) =>
  points.map(([x, y]): [number, number] => [88 + x * 2, 148 + y * 2]);

/** The mark's strokes as polylines, in canvas units. */
const MARK = (() => {
  const ring = Array.from({ length: 65 }, (_, index): [number, number] => {
    const angle = -Math.PI / 2 + (index / 64) * Math.PI * 2;
    return [27 + Math.cos(angle) * 18, 33 + Math.sin(angle) * 18];
  });
  const u: [number, number][] = [
    [58, 10.5],
    [58, 33],
  ];
  for (let index = 1; index <= 24; index += 1) {
    const angle = Math.PI - (index / 24) * Math.PI;
    u.push([76 + Math.cos(angle) * 18, 33 + Math.sin(angle) * 18]);
  }
  u.push([94, 10.5]);
  return [
    at(ring),
    at(u),
    at([
      [106, 15],
      [140, 15],
      [106, 51],
      [140, 51],
    ]),
    at([
      [152, 15],
      [188, 51],
    ]),
    at([
      [188, 15],
      [152, 51],
    ]),
  ];
})();

const lengthOf = (points: readonly [number, number][]) => {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) {
    const [x0, y0] = points[index - 1] ?? [0, 0];
    const [x1, y1] = points[index] ?? [0, 0];
    total += Math.hypot(x1 - x0, y1 - y0);
  }
  return total;
};

/** Strokes `fraction` of a polyline; returns where the pen is. */
const strokePart = (
  ctx: CanvasRenderingContext2D,
  points: readonly [number, number][],
  fraction: number
): [number, number] => {
  const budget = lengthOf(points) * fraction;
  let done = 0;
  let head = points[0] ?? [0, 0];
  ctx.beginPath();
  ctx.moveTo(head[0], head[1]);
  for (let index = 1; index < points.length; index += 1) {
    const [x0, y0] = points[index - 1] ?? [0, 0];
    const [x1, y1] = points[index] ?? [0, 0];
    const length = Math.hypot(x1 - x0, y1 - y0);
    if (done + length >= budget) {
      const k = (budget - done) / length;
      head = [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k];
      ctx.lineTo(head[0], head[1]);
      break;
    }
    done += length;
    head = [x1, y1];
    ctx.lineTo(x1, y1);
  }
  ctx.stroke();
  return head;
};

/** The station ident: an oscilloscope trace that settles into the mark, then the owner's name. */
const ident = (station: Station): Scene => {
  const trail = document.createElement("canvas");
  trail.width = W;
  trail.height = H;
  const tg = trail.getContext("2d");
  const letters = [
    ...station.owner.toLocaleUpperCase(document.documentElement.lang),
  ];
  const strokes = MARK.slice(1).reduce((sum, part) => sum + lengthOf(part), 0);
  return {
    draw: (ctx, t) => {
      if (tg) {
        tg.globalCompositeOperation = "source-over";
        tg.fillStyle = rgba(picture.black, 0.19);
        tg.fillRect(0, 0, W, H);
        tg.globalCompositeOperation = "lighter";
        tg.lineCap = "round";
        tg.lineJoin = "round";
        if (t < 3.1) {
          const m1 = ease.inOut(seg(t, 0.7, 1.7));
          const m2 = ease.inOut(seg(t, 2.25, 3.05));
          let a = 1 + 2 * m1;
          let b = 1 + m1;
          let d = (Math.PI / 2) * seg(t, 0, 0.7) + t * 1.6 * m1;
          a += (1 - a) * m2;
          b += (1 - b) * m2;
          d += (Math.PI / 2 - d) * m2;
          const rx = 160 + (36 - 160) * m2;
          const ry = 130 + (36 - 130) * m2;
          const ox = 320 + (142 - 320) * m2;
          const oy = 224 + (214 - 224) * m2;
          const trace = new Path2D();
          const span = Math.PI * 2 * (m1 > 0.01 && m2 < 0.99 ? 2 : 1);
          const rise = t < 0.7 ? seg(t, 0, 0.7) : 1;
          for (let index = 0; index <= 520; index += 1) {
            const theta = (index / 520) * span;
            const x = ox + Math.sin(a * theta + d) * rx;
            const y = oy + Math.sin(b * theta) * ry * rise;
            if (index) {
              trace.lineTo(x, y);
            } else {
              trace.moveTo(x, y);
            }
          }
          tg.strokeStyle = rgba(picture["trace-glow"], 0.19);
          tg.lineWidth = 6.6;
          tg.stroke(trace);
          tg.strokeStyle = rgba(picture.trace, 0.55);
          tg.lineWidth = 2.2;
          tg.stroke(trace);
        }
      }
      ctx.fillStyle = picture.black;
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(trail, 0, 0);
      ctx.save();
      ctx.lineCap = "butt";
      ctx.lineJoin = "miter";
      ctx.shadowColor = rgba(picture["phosphor-glow"], 0.85);
      ctx.shadowBlur = 22;
      ctx.strokeStyle = picture.phosphor;
      ctx.lineWidth = 18;
      if (t >= 3) {
        const [ring, ...rest] = MARK;
        if (ring) {
          strokePart(ctx, ring, 1);
        }
        let left = seg(t, 3, 5.2) * strokes;
        let head: [number, number] | undefined;
        for (const part of rest) {
          if (left <= 0) {
            break;
          }
          const length = lengthOf(part);
          head = strokePart(ctx, part, Math.min(1, left / length));
          left -= length;
        }
        if (head && t < 5.2 && tg) {
          tg.fillStyle = rgba(picture.phosphor, 0.9);
          tg.beginPath();
          tg.arc(head[0], head[1], 7, 0, Math.PI * 2);
          tg.fill();
        }
      }
      ctx.restore();
      if (t > 5) {
        ctx.save();
        ctx.shadowColor = rgba(picture["phosphor-glow"], 0.8);
        ctx.shadowBlur = 14;
        ctx.fillStyle = picture.phosphor;
        ctx.globalAlpha = ease.out(seg(t, 5, 5.6));
        ctx.font = font.label(30);
        ctx.fillText(".me", 490, 258);
        const typed = Math.floor(seg(t, 5.5, 6.9) * letters.length);
        ctx.globalAlpha = 1;
        ctx.font = font.label(15);
        const width =
          letters.reduce(
            (sum, letter) => sum + ctx.measureText(letter).width,
            0
          ) +
          7 * (letters.length - 1);
        const x0 = 320 - width / 2;
        const written = spaced(
          ctx,
          letters.slice(0, typed).join(""),
          x0,
          352,
          7
        );
        if (typed < letters.length && Math.floor(t * 8) % 2) {
          ctx.fillRect(x0 + written + (typed ? 7 : 0), 340, 10, 14);
        }
        const rule = ease.inOut(seg(t, 6.8, 7.6));
        ctx.fillRect(320 - 160 * rule, 372, 320 * rule, 2);
        ctx.restore();
      }
      if (t > 8.2) {
        ctx.fillStyle = rgba(picture.black, seg(t, 8.2, 8.6));
        ctx.fillRect(0, 0, W, H);
      }
    },
    dur: 8.6,
    enter: () => {
      if (tg) {
        tg.globalCompositeOperation = "source-over";
        tg.fillStyle = picture.black;
        tg.fillRect(0, 0, W, H);
      }
    },
    label: station.text.ident,
  };
};

/** The owner's name in cut-paper bars that slide in and out. */
const nameCard = (station: Station): Scene => {
  const [first = "", ...others] = station.owner.split(" ");
  const last = others.join(" ");
  const bars = [
    [mustard, 0, 150, -1, 0],
    [tomato, 150, 186, 1, 0.12],
    [picture.teal, 336, 144, -1, 0.24],
  ] as const;
  return {
    draw: (ctx, t) => {
      ctx.fillStyle = picture.dark;
      ctx.fillRect(0, 0, W, H);
      const out = ease.in(seg(t, 5.9, 6.5));
      for (const [colour, y, height, direction, start] of bars) {
        const p = ease.out(seg(t, start, start + 0.6));
        ctx.fillStyle = colour;
        ctx.fillRect(
          (1 - p) * W * direction - out * W * direction,
          y,
          W,
          height
        );
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 150, W, 186);
      ctx.clip();
      ctx.fillStyle = picture.cream;
      ctx.font = font.display(800, 118);
      ctx.fillText(
        first,
        -480 + 528 * ease.back(seg(t, 0.45, 1.15)) + out * 700,
        290
      );
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 336, W, 144);
      ctx.clip();
      ctx.fillStyle = mustard;
      ctx.font = font.display(800, 86);
      ctx.textAlign = "right";
      ctx.fillText(
        last,
        1120 - 528 * ease.back(seg(t, 0.7, 1.4)) - out * 700,
        440
      );
      ctx.restore();
      const roll = ease.out(seg(t, 1.2, 2.4));
      ctx.save();
      ctx.strokeStyle = picture.dark;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(700 - 132 * roll - out * 800, 76, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = seg(t, 1.6, 2.2) * (1 - out);
      ctx.fillStyle = picture.dark;
      ctx.font = font.label(15);
      spaced(ctx, station.text.blogAndPortfolio, 40, 70, 4);
      ctx.font = font.label(11);
      spaced(ctx, station.text.channel, 40, 98, 4);
      ctx.restore();
    },
    dur: 6.6,
    label: station.owner,
  };
};

/** A set showing a set showing a set: the picture for a project without a cover. */
const drawSetInSet = (ctx: CanvasRenderingContext2D, t: number) => {
  let [x, y, w, h] = [0, 0, W, H];
  const sway = Math.sin(t * 0.5) * 6;
  for (let depth = 0; depth < 6; depth += 1) {
    ctx.fillStyle = depth % 2 ? paint["wall-3"] : paint.wall;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = paint.floor;
    ctx.fillRect(x, y + h * 0.84, w, h * 0.16);
    const tw = w * 0.78;
    const th = h * 0.62;
    const tx = x + (w - tw) / 2 + (depth ? 0 : sway);
    const ty = y + h * 0.13;
    ctx.fillStyle = paint.wood;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, tw * 0.07);
    ctx.fill();
    ctx.fillStyle = paint.chrome;
    ctx.beginPath();
    ctx.arc(tx + tw * 0.9, ty + th * 0.25, tw * 0.035, 0, Math.PI * 2);
    ctx.fill();
    [x, y, w, h] = [tx + tw * 0.06, ty + th * 0.09, tw * 0.74, th * 0.82];
  }
  ctx.fillStyle = rgba(picture.white, 0.85);
  ctx.fillRect(x, y, w, h);
};

/** A project's preview: its cover, slowly panned, with the title on a lower third. */
const preview = (
  project: Station["projects"][number],
  index: number
): Scene => {
  let image: HTMLImageElement | undefined;
  if (project.cover) {
    image = new Image();
    image.decoding = "async";
    image.src = `${project.cover}?w=640`;
  }
  // The sleeve's colour as the lower third's stripe; the midnight sleeve's is mustard.
  const accent =
    [paint["sleeve-1"], paint["sleeve-2"], paint["sleeve-3"]][
      project.colourway - 1
    ] ?? paint.mustard;
  return {
    draw: (ctx, t) => {
      ctx.fillStyle = picture.black;
      ctx.fillRect(0, 0, W, H);
      if (image) {
        cover(
          ctx,
          image,
          [0, 0, W, H],
          1.06 + t * 0.03,
          0.5 + 0.08 * Math.sin(t * 0.4 + index),
          0.15
        );
      } else {
        drawSetInSet(ctx, t);
      }
      const shade = ctx.createLinearGradient(0, 170, 0, H);
      shade.addColorStop(0, rgba(picture.black, 0));
      shade.addColorStop(0.42, rgba(picture.black, 0.82));
      shade.addColorStop(1, rgba(picture.black, 0.95));
      ctx.fillStyle = shade;
      ctx.fillRect(0, 170, W, H - 170);
      const rise = ease.out(seg(t, 0.15, 0.7));
      const fall = ease.in(seg(t, 4.35, 4.8));
      ctx.save();
      ctx.translate(0, (1 - rise) * 40 + fall * 30);
      ctx.globalAlpha = rise * (1 - fall);
      ctx.fillStyle = accent;
      ctx.fillRect(40, 312, 6, 118);
      ctx.fillStyle = picture.white;
      ctx.font = font.label(11);
      spaced(ctx, project.onTape, 62, 330, 3);
      ctx.font = font.display(800, 60);
      ctx.fillText(project.title, 60, 390);
      ctx.font = font.display(500, 19);
      ctx.fillStyle = rgba(picture.white, 0.86);
      for (const [row, line] of wrap(ctx, project.line, 520)
        .slice(0, 2)
        .entries()) {
        ctx.fillText(line, 62, 420 + row * 24);
      }
      ctx.restore();
      bug(ctx);
    },
    dur: 4.8,
    label: project.title,
  };
};

/** The latest posts typed onto a cassette's J-card. */
const writing = (station: Station): Scene => ({
  draw: (ctx, t) => {
    ctx.fillStyle = picture["card-ink"];
    ctx.fillRect(0, 0, W, H);
    const rise = ease.out(seg(t, 0, 0.5));
    ctx.save();
    ctx.translate(0, (1 - rise) * 30);
    ctx.globalAlpha = rise;
    ctx.beginPath();
    ctx.roundRect(44, 44, 552, 392, 10);
    ctx.fillStyle = picture.card;
    ctx.fill();
    ctx.fillStyle = tomato;
    ctx.fillRect(44, 92, 552, 10);
    ctx.fillStyle = picture["card-ink"];
    ctx.font = font.label(13);
    spaced(ctx, station.text.writingHead, 68, 78, 4);
    ctx.font = font.display(800, 22);
    ctx.textAlign = "right";
    ctx.fillText("C-60", 572, 80);
    ctx.textAlign = "left";
    let y = 140;
    let budget = seg(t, 0.5, 5.6) * 200;
    for (const [index, post] of station.posts.entries()) {
      ctx.fillStyle = tomato;
      ctx.font = font.display(800, 18);
      ctx.fillText(`A${index + 1}`, 68, y);
      ctx.fillStyle = picture["card-ink"];
      ctx.font = font.mono(21);
      for (const line of wrap(ctx, post.title, 470)) {
        ctx.fillText(
          line.slice(0, Math.max(0, Math.min(line.length, Math.floor(budget)))),
          110,
          y
        );
        budget -= line.length;
        y += 27;
      }
      y += 26;
    }
    ctx.restore();
    bug(ctx);
    if (t > 6.8) {
      ctx.fillStyle = rgba(picture.black, seg(t, 6.8, 7.2));
      ctx.fillRect(0, 0, W, H);
    }
  },
  dur: 7.2,
  label: station.text.writing,
});

/** Tonight's listings: every tape and cassette, one highlighted at a time. */
const tonight = (station: Station): Scene => {
  const rows = [
    ...station.projects.map((project) => ["VHS", project.title] as const),
    ...station.posts.map((post) => [station.text.sideA, post.title] as const),
  ];
  return {
    draw: (ctx, t) => {
      ctx.fillStyle = picture.listing;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = mustard;
      ctx.fillRect(0, 0, W, 74);
      ctx.fillStyle = picture.dark;
      ctx.font = font.label(16);
      spaced(ctx, station.text.tonightHead, 40, 46, 5);
      ctx.font = font.display(800, 24);
      ctx.textAlign = "right";
      ctx.fillText(station.text.channelShort, 600, 47);
      ctx.textAlign = "left";
      const lit = Math.floor(t / 1.4) % Math.max(1, rows.length);
      for (const [index, [format, title]] of rows.slice(0, 8).entries()) {
        const y = 94 + index * 48;
        const rise = ease.out(seg(t, 0.1 + index * 0.08, 0.5 + index * 0.08));
        ctx.save();
        ctx.globalAlpha = rise;
        ctx.translate((1 - rise) * 40, 0);
        if (index === lit) {
          ctx.fillStyle = rgba(mustard, 0.16);
          ctx.fillRect(28, y, 584, 42);
        }
        ctx.fillStyle = format === "VHS" ? mustard : picture["listing-2"];
        ctx.font = font.label(11);
        spaced(ctx, format, 44, y + 29, 2);
        ctx.fillStyle = picture["listing-ink"];
        ctx.font = font.display(600, 21);
        let shown = title;
        while (ctx.measureText(shown).width > 470 && shown.length > 4) {
          shown = shown.slice(0, -2);
        }
        ctx.fillText(shown === title ? shown : `${shown.trim()}…`, 130, y + 30);
        ctx.restore();
      }
    },
    dur: 9999,
    label: station.text.tonight,
  };
};

/** The station's test card, drawn once, with the time in the box (the off-air 404 tunes to it). */
export const testcard = (station: {
  readonly text: Pick<Station["text"], "lines" | "testcard">;
}): Scene => {
  const base = document.createElement("canvas");
  base.width = W;
  base.height = H;
  let painted = false;
  const paintCard = () => {
    const c = base.getContext("2d");
    if (!c) {
      return;
    }
    c.fillStyle = picture.grey;
    c.fillRect(0, 0, W, H);
    c.fillStyle = picture.white;
    for (let x = 32; x < W; x += 64) {
      c.fillRect(x, 0, 32, 18);
      c.fillRect(x, H - 18, 32, 18);
    }
    for (let y = 32; y < H; y += 64) {
      c.fillRect(0, y, 18, 32);
      c.fillRect(W - 18, y, 18, 32);
    }
    c.strokeStyle = rgba(picture.white, 0.55);
    c.lineWidth = 1.5;
    for (let x = 58; x < W - 18; x += 40) {
      c.beginPath();
      c.moveTo(x, 18);
      c.lineTo(x, H - 18);
      c.stroke();
    }
    for (let y = 58; y < H - 18; y += 40) {
      c.beginPath();
      c.moveTo(18, y);
      c.lineTo(W - 18, y);
      c.stroke();
    }
    c.save();
    c.beginPath();
    c.arc(320, 240, 190, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = picture.circle;
    c.fillRect(0, 0, W, H);
    const bars = [
      picture["bar-white"],
      picture["bar-yellow"],
      picture["bar-cyan"],
      picture["bar-green"],
      picture["bar-magenta"],
      picture["bar-red"],
      picture["bar-blue"],
      picture["bar-black"],
    ];
    for (const [index, colour] of bars.entries()) {
      c.fillStyle = colour;
      c.fillRect(130 + index * 47.5, 60, 48, 92);
    }
    for (let index = 0; index < 6; index += 1) {
      c.fillStyle = rgba(picture.white, index / 5);
      c.fillRect(130 + index * 63.3, 300, 64, 70);
    }
    c.font = font.led(17);
    c.textAlign = "center";
    for (const [index, mhz] of [1.5, 2.5, 3.5, 4, 4.5, 5.25].entries()) {
      const x0 = 140 + index * 60;
      const period = 12 / mhz;
      c.fillStyle = picture.white;
      for (let x = 0; x < 50; x += period) {
        c.fillRect(x0 + x, 160, period / 2, 60);
      }
      c.fillText(String(mhz), x0 + 25, 240);
    }
    c.restore();
    c.strokeStyle = picture.white;
    c.lineWidth = 4;
    c.beginPath();
    c.arc(320, 240, 190, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(320, 50);
    c.lineTo(320, 430);
    c.moveTo(130, 240);
    c.lineTo(510, 240);
    c.stroke();
    c.fillStyle = picture.dark;
    c.fillRect(220, 244, 200, 48);
    c.strokeRect(220, 244, 200, 48);
  };
  return {
    draw: (ctx) => {
      if (!painted) {
        paintCard();
        painted = true;
      }
      ctx.drawImage(base, 0, 0);
      drawMark(ctx, 252, 252, 0.36, picture.white);
      ctx.fillStyle = picture.white;
      ctx.font = font.led(26);
      ctx.fillText(
        new Date().toLocaleTimeString("en-GB", { hour12: false }),
        336,
        279
      );
      ctx.fillStyle = picture.dark;
      ctx.fillRect(215, 396, 210, 22);
      ctx.fillStyle = picture.white;
      ctx.font = font.label(9);
      ctx.textAlign = "center";
      ctx.fillText(station.text.lines, 320, 411);
      ctx.textAlign = "left";
    },
    dur: 9999,
    label: station.text.testcard,
  };
};

/** Snow: a channel with nothing on it. */
const snow = (station: Station): Scene => {
  const frames = Array.from({ length: 4 }, () => {
    const frame = document.createElement("canvas");
    frame.width = 160;
    frame.height = 120;
    const c = frame.getContext("2d");
    if (c) {
      const image = c.createImageData(160, 120);
      for (let index = 0; index < image.data.length; index += 4) {
        const grey = Math.random() * 255;
        image.data[index] = grey;
        image.data[index + 1] = grey;
        image.data[index + 2] = grey;
        image.data[index + 3] = 255;
      }
      c.putImageData(image, 0, 0);
    }
    return frame;
  });
  return {
    draw: (ctx) => {
      const frame = frames[Math.floor(Math.random() * frames.length)];
      if (frame) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(frame, 0, 0, W, H);
        ctx.imageSmoothingEnabled = true;
      }
    },
    dur: 9999,
    label: station.text.snow,
  };
};

/** The programmes the home page's set can be turned to, in channel order. */
export const programmes = (station: Station) => {
  const showreel = [
    ident(station),
    nameCard(station),
    ...station.projects.map((project, index) => preview(project, index)),
    ...(station.posts.length > 0 ? [writing(station)] : []),
  ];
  return {
    showreel,
    snow: [snow(station)],
    testcard: [testcard(station)],
    tonight: [tonight(station)],
  };
};
