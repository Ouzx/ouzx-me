import { play as cue } from "@/shared/sound/sound.ts";
import {
  clamp01,
  ease,
  font,
  H,
  paint,
  picture,
  rgba,
  seg,
  spaced,
  W,
} from "@/shared/tv/tv.ts";
import type { Scene } from "@/shared/tv/tv.ts";

import type { Programme } from "./programme.ts";
import { lines } from "./scenes.ts";

/**
 * hyper-sync's tape (keyed by its slug on the page): a simulated Skydimo strip of 65 LEDs around
 * the set (17 up the right, 31 across the top, 17 down the left) lights the wall behind it, at the
 * daemon's 55 frames a second. The remote picks the effect; "Screen sync" takes each LED's colour
 * from the edge of the picture, as the daemon does from the screen. The tape's four chapters get
 * their own pictures: the strip, screen sync, a frame on the wire and the build's phases.
 */
const COUNT = 65;
const RATE = 55;

/** LED `i`'s place on the screen's edge, 0–1 from the top left. */
const placeOf = (i: number): [number, number] => {
  if (i < 17) {
    return [1, 1 - (i + 0.5) / 17];
  }
  if (i < 48) {
    return [1 - (i - 17 + 0.5) / 31, 0];
  }
  return [0, (i - 48 + 0.5) / 17];
};

type Rgb = readonly [number, number, number];

const hsv = (hue: number, saturation: number, value: number): Rgb => {
  const h = ((hue % 1) + 1) % 1;
  const sector = Math.floor(h * 6);
  const f = h * 6 - sector;
  const p = value * (1 - saturation);
  const q = value * (1 - f * saturation);
  const t = value * (1 - (1 - f) * saturation);
  const sectors: readonly Rgb[] = [
    [value, t, p],
    [q, value, p],
    [p, value, t],
    [p, q, value],
    [t, p, value],
    [value, p, q],
  ];
  const [r, g, b] = sectors[sector % 6] ?? [0, 0, 0];
  return [r * 255, g * 255, b * 255];
};

/** Smooth noise from three sines. */
const noise = (x: number) =>
  Math.sin(x) * 0.5 +
  Math.sin(x * 2.17 + 1.3) * 0.3 +
  Math.sin(x * 4.31 + 2.1) * 0.2;

/** The daemon's effects: LED `i`'s colour at `t` seconds. "screen" samples the picture instead. */
const EFFECTS: Record<string, ((i: number, t: number) => Rgb) | undefined> = {
  aurora: (i, t) => {
    const k = i / COUNT;
    return hsv(
      0.36 + 0.14 * noise(k * 6 + t * 0.5) + 0.1 * Math.sin(t * 0.21),
      0.75,
      0.45 + 0.55 * clamp01(0.5 + noise(k * 9 - t * 0.8))
    );
  },
  fire: (i, t) => {
    const k = i / COUNT;
    const f = clamp01(
      0.55 + 0.45 * noise(k * 23 + t * 7.3) * noise(k * 5 - t * 2.1 + 9)
    );
    return [255 * Math.min(1, f * 1.4), 150 * f * f, 20 * f ** 3];
  },
  knight: (i, t) => {
    const head = (Math.sin(t * 2.4) * 0.5 + 0.5) * 30 + 17;
    const distance = Math.abs(i - head);
    const trailing = Math.cos(t * 2.4) > 0 ? i < head : i > head;
    let w = Math.exp(-distance * 1.5);
    if (distance < 1) {
      w = 1;
    } else if (trailing) {
      w = Math.exp(-distance / 3.2);
    }
    return [255 * w, 8 * w, 4 * w];
  },
  lava: (i, t) => {
    const k = i / COUNT;
    const v = clamp01(
      0.5 + 0.7 * noise(k * 7 + t * 0.35) * noise(k * 3 - t * 0.2 + 4)
    );
    return [255 * (0.75 + 0.25 * v), 210 * v, 30 * v * v];
  },
  mood: (i, t) => {
    const blobs = [
      [0.12 * t, 0.83],
      [-0.09 * t + 0.4, 0.55],
      [0.07 * t + 0.7, 0.75],
    ] as const;
    const sum = [0, 0, 0];
    for (const [at, hue] of blobs) {
      let d = Math.abs((((i / COUNT - at) % 1) + 1) % 1);
      d = Math.min(d, 1 - d);
      const w = Math.exp(-(d * d) / 0.006);
      const [r, g, b] = hsv(hue, 0.85, 1);
      sum[0] = (sum[0] ?? 0) + r * w;
      sum[1] = (sum[1] ?? 0) + g * w;
      sum[2] = (sum[2] ?? 0) + b * w;
    }
    return [sum[0] ?? 0, sum[1] ?? 0, sum[2] ?? 0];
  },
  plasma: (i, t) => {
    const k = i / COUNT;
    const v =
      Math.sin(k * 12 + t) +
      Math.sin(k * 7 - t * 1.3) +
      Math.sin(k * 3 + t * 0.7);
    return hsv(0.72 + v * 0.09, 0.9, 1);
  },
  police: (i, t) => {
    const phase = (t * 2) % 2;
    const beat = phase % 1;
    const strobe = beat < 0.12 || (beat > 0.24 && beat < 0.36);
    const left = i >= 32;
    if (phase < 1 !== left) {
      return [0, 0, 0];
    }
    if (left) {
      return strobe ? [255, 20, 30] : [60, 0, 6];
    }
    return strobe ? [20, 40, 255] : [0, 6, 70];
  },
  rainbow: (i, t) => hsv(i / COUNT - t * 0.12, 0.95, 1),
};

const css = (rgb: ArrayLike<number>, at: number, alpha = 1) =>
  `rgb(${Math.round(rgb[at] ?? 0)} ${Math.round(rgb[at + 1] ?? 0)} ${Math.round(rgb[at + 2] ?? 0)} / ${alpha})`;

export const attach = (
  page: HTMLElement,
  programme: Programme,
  base: readonly Scene[]
): { scenes: Scene[]; stop: () => void } => {
  const text = programme.hyperSync;
  const remote = page.querySelector<HTMLElement>("[data-remote]");
  const wall = page.querySelector<HTMLCanvasElement>("[data-wall]");
  const set = wall?.parentElement;
  const wallCtx = wall?.getContext("2d");
  const probe = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  const rgb = new Float32Array(COUNT * 3);
  /** The frame on the wire: "Ada", two zero bytes, the LED count, then RGB with gamma 2.2. */
  const bytes = new Uint8Array(6 + COUNT * 3);
  bytes.set([0x41, 0x64, 0x61, 0, 0, COUNT]);
  const keys = [
    ...(remote?.querySelectorAll<HTMLButtonElement>("[data-fx]") ?? []),
  ];
  // The remote keeps its key down while the set is off: the strip comes back on that effect.
  let effect =
    keys.find((key) => key.getAttribute("aria-pressed") === "true")?.dataset
      .fx ?? "screen";
  let sent = 0;

  /** The strip at the daemon's rate: an effect, or the edges of the picture just drawn. */
  const refresh = (signal: HTMLCanvasElement) => {
    const now = performance.now();
    if (now - sent < 1000 / RATE - 0.5) {
      return;
    }
    sent = now;
    const run = EFFECTS[effect];
    if (run) {
      for (let i = 0; i < COUNT; i += 1) {
        rgb.set(run(i, now / 1000), i * 3);
      }
    } else if (probe) {
      probe.canvas.width = 32;
      probe.canvas.height = 24;
      probe.drawImage(signal, 0, 0, 32, 24);
      const { data } = probe.getImageData(0, 0, 32, 24);
      for (let i = 0; i < COUNT; i += 1) {
        const [x, y] = placeOf(i);
        const px = Math.min(31, Math.floor(x * 31.99));
        const py = Math.min(23, Math.floor(y * 23.99));
        const sum = [0, 0, 0];
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const at =
              (Math.max(0, Math.min(23, py + dy)) * 32 +
                Math.max(0, Math.min(31, px + dx))) *
              4;
            sum[0] = (sum[0] ?? 0) + (data[at] ?? 0);
            sum[1] = (sum[1] ?? 0) + (data[at + 1] ?? 0);
            sum[2] = (sum[2] ?? 0) + (data[at + 2] ?? 0);
          }
        }
        rgb.set(
          [(sum[0] ?? 0) / 9, (sum[1] ?? 0) / 9, (sum[2] ?? 0) / 9],
          i * 3
        );
      }
    }
    for (let i = 0; i < COUNT * 3; i += 1) {
      bytes[6 + i] = Math.round(255 * ((rgb[i] ?? 0) / 255) ** 2.2);
    }
  };

  /** The light on the wall behind the set, half resolution, blurred by CSS. */
  const light = () => {
    if (!(wall && wallCtx && set)) {
      return;
    }
    const box = wall.getBoundingClientRect();
    const tv = set.getBoundingClientRect();
    const width = Math.round(box.width / 2);
    const height = Math.round(box.height / 2);
    if (wall.width !== width || wall.height !== height) {
      wall.width = width;
      wall.height = height;
    }
    const x0 = (tv.left - box.left) / 2;
    const y0 = (tv.top - box.top) / 2;
    const tw = tv.width / 2;
    const th = tv.height / 2;
    const radius = tw * 0.17;
    wallCtx.clearRect(0, 0, width, height);
    wallCtx.globalCompositeOperation = "lighter";
    for (let i = 0; i < COUNT; i += 1) {
      const [px, py] = placeOf(i);
      const x = x0 + tw * (0.03 + px * 0.94);
      const y = y0 + th * (0.05 + py * 0.9);
      const glow = wallCtx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, css(rgb, i * 3, 0.5));
      glow.addColorStop(1, css(rgb, i * 3, 0));
      wallCtx.fillStyle = glow;
      wallCtx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
  };

  /** A monitor on the wall with the strip around it, lit as the strip is now. */
  const monitor = (
    ctx: CanvasRenderingContext2D,
    [x, y, w, h]: readonly [number, number, number, number]
  ) => {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < COUNT; i += 1) {
      const [px, py] = placeOf(i);
      const lx = x + px * w;
      const ly = y + py * h;
      const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 46);
      glow.addColorStop(0, css(rgb, i * 3, 0.32));
      glow.addColorStop(1, css(rgb, i * 3, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 46, ly - 46, 92, 92);
    }
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fillStyle = picture.dark;
    ctx.fill();
    ctx.strokeStyle = paint.char;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = paint.char;
    ctx.fillRect(x + w / 2 - 14, y + h, 28, 26);
    ctx.fillRect(x + w / 2 - 50, y + h + 26, 100, 7);
    for (let i = 0; i < COUNT; i += 1) {
      const [px, py] = placeOf(i);
      ctx.fillStyle = css(rgb, i * 3);
      ctx.fillRect(x + px * w - 3, y + py * h - 3, 6, 6);
    }
  };

  const night = paint["sleeve-4-dark"];

  const titleCard: Scene = {
    draw: (ctx, t) => {
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, W, H);
      // A slow rainbow round the edges: the strip mirrors them, so the wall lights up with it.
      const ring = ctx.createConicGradient(t * 0.4, 320, 240);
      const bars = [
        picture["bar-red"],
        picture["bar-yellow"],
        picture["bar-green"],
        picture["bar-cyan"],
        picture["bar-blue"],
        picture["bar-magenta"],
        picture["bar-red"],
      ];
      for (const [index, colour] of bars.entries()) {
        ring.addColorStop(index / 6, colour);
      }
      ctx.fillStyle = ring;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.shadowColor = night;
      ctx.shadowBlur = 70;
      ctx.fillStyle = night;
      ctx.beginPath();
      ctx.roundRect(70, 64, W - 140, H - 128, 34);
      ctx.fill();
      ctx.fill();
      ctx.restore();
      monitor(ctx, [236, 74, 168, 104]);
      const rise = ease.out(seg(t, 0.1, 0.8));
      ctx.save();
      ctx.globalAlpha = rise;
      ctx.translate(0, (1 - rise) * 24);
      ctx.textAlign = "center";
      ctx.fillStyle = picture.white;
      ctx.font = font.display(800, 76);
      ctx.fillText(programme.title, 320, 296);
      ctx.font = font.display(500, 19);
      ctx.fillStyle = paint["chrome-2"];
      for (const [row, line] of lines(ctx, programme.line, 460, 3).entries()) {
        ctx.fillText(line, 320, 332 + row * 23);
      }
      ctx.restore();
    },
    dur: 9999,
    label: programme.title,
  };

  const stripCard = (title: string): Scene => ({
    draw: (ctx) => {
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, W, H);
      monitor(ctx, [140, 96, 360, 220]);
      ctx.fillStyle = paint["chrome-2"];
      ctx.font = font.led(20);
      for (const [n, x, y] of [
        [0, 512, 300],
        [16, 512, 104],
        [32, 314, 86],
        [47, 128, 86],
        [48, 108, 104],
        [64, 108, 300],
      ] as const) {
        ctx.textAlign = x > 320 ? "left" : "right";
        ctx.fillText(n.toString(), x, y);
      }
      ctx.textAlign = "center";
      ctx.fillStyle = picture.white;
      ctx.font = font.display(700, 24);
      ctx.fillText(text?.leds ?? "", 320, 396);
      ctx.textAlign = "left";
    },
    dur: 9999,
    label: title,
  });

  const syncCard = (title: string): Scene => ({
    draw: (ctx, t) => {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, paint["sleeve-2-dark"]);
      sky.addColorStop(0.55, paint.orange);
      sky.addColorStop(1, paint["window-light"]);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      const sunY = 300 - 60 * (0.5 + 0.5 * Math.sin(t * 0.35));
      const sun = ctx.createRadialGradient(400, sunY, 0, 400, sunY, 70);
      sun.addColorStop(0, paint.bulb);
      sun.addColorStop(0.5, paint.dial);
      sun.addColorStop(1, rgba(paint.dial, 0));
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(400, sunY, 70, 0, Math.PI * 2);
      ctx.fill();
      const hills = (
        y0: number,
        amp: number,
        f: number,
        phase: number,
        colour: string
      ) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) {
          ctx.lineTo(
            x,
            y0 +
              Math.sin(x * f + phase) * amp +
              Math.sin(x * f * 2.3 + phase * 1.7) * amp * 0.4
          );
        }
        ctx.lineTo(W, H);
        ctx.fill();
      };
      hills(330, 26, 0.012, t * 0.25, paint["sleeve-2-dark"]);
      hills(372, 20, 0.016, -t * 0.4 + 2, paint["sleeve-4"]);
      hills(420, 14, 0.02, t * 0.6 + 4, night);
      ctx.fillStyle = rgba(picture.black, 0.5);
      ctx.fillRect(0, 392, W, 34);
      ctx.fillStyle = picture.white;
      ctx.font = font.label(11);
      spaced(ctx, text?.sync ?? "", 320, 414, 2.5, "center");
    },
    dur: 9999,
    label: title,
  });

  const wireCard = (title: string): Scene => ({
    draw: (ctx) => {
      ctx.fillStyle = picture.black;
      ctx.fillRect(0, 0, W, H);
      const dim = rgba(paint.vfd, 0.45);
      ctx.font = font.led(18);
      ctx.fillStyle = dim;
      ctx.fillText(text?.frame ?? "", 92, 100);
      for (let row = 0; row < 11; row += 1) {
        const y = 126 + row * 20;
        ctx.fillStyle = dim;
        ctx.fillText((row * 20).toString(16).padStart(3, "0"), 40, y);
        for (let column = 0; column < 20; column += 1) {
          const at = row * 20 + column;
          if (at >= bytes.length) {
            break;
          }
          let colour: string = paint.vfd;
          if (at < 3) {
            colour = paint.mustard;
          } else if (at < 6) {
            colour = paint.orange;
          }
          ctx.fillStyle = colour;
          ctx.fillText(
            (bytes[at] ?? 0).toString(16).padStart(2, "0"),
            92 + column * 25,
            y
          );
        }
      }
      // Each frame takes about 17.4 ms of the 18.2 ms it has on the wire.
      const period = 1000 / RATE;
      const sending = Math.min(1, (performance.now() % period) / period / 0.96);
      ctx.fillStyle = rgba(paint.vfd, 0.15);
      ctx.fillRect(40, 352, 560, 10);
      ctx.fillStyle = paint.vfd;
      ctx.fillRect(40, 352, 560 * sending, 10);
      ctx.font = font.led(21);
      ctx.fillStyle = picture.white;
      ctx.fillText(text?.wire ?? "", 40, 392);
      ctx.fillStyle = paint.mustard;
      ctx.fillText(text?.cap ?? "", 40, 416);
    },
    dur: 9999,
    label: title,
  });

  const statusCard = (title: string): Scene => ({
    draw: (ctx, t) => {
      ctx.fillStyle = picture.blue;
      ctx.fillRect(0, 0, W, H);
      ctx.font = font.led(30);
      for (const [index, phase] of (text?.phases ?? []).entries()) {
        const done = t > 0.5 + index * 0.55;
        const y = 132 + index * 44;
        ctx.fillStyle = done ? picture.white : rgba(picture.white, 0.35);
        ctx.fillText(`${index + 1}  ${phase}`, 60, y);
        if (done) {
          ctx.fillText("✓", 556, y);
        }
      }
      ctx.font = font.led(22);
      ctx.fillStyle = rgba(picture.white, 0.8);
      ctx.fillText(text?.licence ?? "", 60, 392);
    },
    dur: 9999,
    label: title,
  });

  const own = [stripCard, syncCard, wireCard, statusCard];
  /** Every picture feeds the strip, and the strip lights the wall. */
  const lit = (scene: Scene): Scene => ({
    ...scene,
    draw: (ctx, t) => {
      scene.draw(ctx, t);
      refresh(ctx.canvas);
      light();
    },
  });
  const scenes = [
    lit(titleCard),
    ...base.slice(1).map((scene, index) => {
      const card = own[index];
      return lit(card ? card(scene.label) : scene);
    }),
  ];

  const choose = (event: Event) => {
    const key = (event.currentTarget as HTMLButtonElement | null) ?? undefined;
    effect = key?.dataset.fx ?? "screen";
    for (const other of keys) {
      other.setAttribute("aria-pressed", String(other === key));
    }
    cue("click");
  };
  for (const key of keys) {
    key.addEventListener("click", choose);
  }
  if (remote) {
    remote.hidden = false;
  }
  if (wall) {
    wall.hidden = false;
  }

  return {
    scenes,
    stop: () => {
      for (const key of keys) {
        key.removeEventListener("click", choose);
      }
      if (remote) {
        remote.hidden = true;
      }
      if (wall) {
        wall.hidden = true;
      }
    },
  };
};
