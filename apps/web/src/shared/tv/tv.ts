import { tokens } from "@orkide/ui/tokens/tokens";

/**
 * The television (packages/ui/components.md · Television). Programmes draw on a 640 × 480 canvas,
 * the signal; a WebGL pass turns it into a picture on glass (curvature, scanlines, shadow mask,
 * bloom, snow, tracking, the power-on line). Without WebGL the signal is drawn as it is. The set
 * mounts into a picture tube (`TvScreen.astro`, `[data-tv]`) over its still frame, and only runs
 * while it is on screen and the tab is visible. Pages load it after first paint, and only when
 * `motionAllowed()`.
 */
export const W = 640;
export const H = 480;

/** One programme item: drawn every frame at `t` seconds since it started. */
export interface Scene {
  /** What is on the set now, in words. */
  readonly label: string;
  /** Seconds before the programme moves on (ignored when it has one scene). */
  readonly dur: number;
  /** When its picture is complete: a programme played `once` stops there (default `dur`). */
  readonly rest?: number;
  readonly enter?: () => void;
  readonly draw: (ctx: CanvasRenderingContext2D, t: number) => void;
}

/** The on-screen display of a tape being played (the VCR page). */
export interface Osd {
  readonly mode: "FF" | "LOAD" | "PAUSE" | "PLAY" | "REW" | "STOP";
  readonly counter?: string;
  readonly sticky?: boolean;
}

export interface Television {
  readonly canvas: HTMLCanvasElement;
  /**
   * Plays scenes in a loop, from `at` seconds, after a burst of snow (unless `silent`); `once`
   * plays them through and holds the last one at its rest.
   */
  play: (
    scenes: readonly Scene[],
    options?: { at?: number; burst?: number; once?: boolean; silent?: boolean }
  ) => void;
  /** Snow and a rolling picture for `ms`, as when the channel is turned. */
  burst: (ms?: number) => void;
  /** Warms the tube up (the picture opens from a line) or switches it off. */
  power: (on: boolean, options?: { instant?: boolean; speed?: number }) => void;
  /** Snow that stays (0–1): a channel with no station. */
  setSnow: (level: number) => void;
  /** Vertical roll in screens a second: a set that has lost its hold. */
  setHold: (speed: number) => void;
  /** Tape faults: tracking noise and the head-switching band (0–1 each). */
  setFx: (fx: { readonly track?: number; readonly vhs?: number }) => void;
  setOsd: (osd: Osd | undefined) => void;
  destroy: () => void;
}

export interface TelevisionOptions {
  /** The picture's average colour (0–255, scaled by power), about 15 times a second. */
  readonly onGlow?: (rgb: readonly [number, number, number]) => void;
  /** Called with the label of each scene as it starts. */
  readonly onScene?: (label: string) => void;
  /** Called when a programme played `once` comes to rest. */
  readonly onRest?: () => void;
}

/* ── Drawing helpers for scenes ──────────────────────────────────────────────────────── */

export const clamp01 = (value: number): number =>
  Math.min(1, Math.max(0, value));

/** Progress of `t` through the span `from`–`to`, 0 to 1. */
export const seg = (t: number, from: number, to: number): number =>
  clamp01((t - from) / (to - from));

export const ease = {
  back: (t: number): number => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  in: (t: number): number => t ** 3,
  inOut: (t: number): number =>
    t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
  out: (t: number): number => 1 - (1 - t) ** 3,
};

/** A token colour (`#rrggbb`) at `alpha`. */
export const rgba = (hex: string, alpha: number): string => {
  const [r, g, b] = [1, 3, 5].map((at) =>
    Number.parseInt(hex.slice(at, at + 2), 16)
  );
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const { paint, picture } = tokens;

/** A sleeve's print on screen, by colourway (1 blue, 2 rose, 3 mustard, 4 midnight). */
interface Sleeve {
  readonly band: string;
  readonly title: string;
  readonly ink: string;
  readonly dark: string;
  readonly light: string;
}

export const SLEEVES = [
  {
    band: paint["sleeve-1"],
    dark: paint["sleeve-1-dark"],
    ink: paint["sleeve-1-ink"],
    light: paint["sleeve-1-light"],
    title: paint["sleeve-1-title"],
  },
  {
    band: paint["sleeve-2"],
    dark: paint["sleeve-2-dark"],
    ink: paint["sleeve-2-ink"],
    light: paint["sleeve-2-light"],
    title: paint["sleeve-2-title"],
  },
  {
    band: paint["sleeve-3"],
    dark: paint["sleeve-3-dark"],
    ink: paint["sleeve-3-ink"],
    light: paint["sleeve-3-light"],
    title: paint["sleeve-3-title"],
  },
  {
    band: paint["sleeve-4"],
    dark: paint["sleeve-4-dark"],
    ink: paint["sleeve-4-ink"],
    light: paint["sleeve-4-light"],
    title: paint["sleeve-4-title"],
  },
] as const satisfies readonly Sleeve[];

const families = new Map<string, string>();
/** A family the Fonts API registered (its names are hashed; the CSS variable holds them). */
const family = (name: string): string => {
  let value = families.get(name);
  if (!value) {
    value =
      getComputedStyle(document.documentElement)
        .getPropertyValue(`--font-${name}`)
        .trim() || "sans-serif";
    families.set(name, value);
  }
  return value;
};

/** Canvas fonts in the skin's families. */
export const font = {
  display: (weight: number, size: number): string =>
    `${weight} ${size}px ${family("jost")}`,
  label: (size: number): string => `400 ${size}px ${family("michroma")}`,
  led: (size: number): string => `400 ${size}px ${family("vt323")}`,
  mono: (size: number): string => `400 ${size}px ${family("courier")}`,
};

/** Draws `text` with `spacing` px between letters; returns its width. */
export const spaced = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: "center" | "left" | "right" = "left"
): number => {
  const letters = [...text];
  const widths = letters.map((letter) => ctx.measureText(letter).width);
  const total =
    widths.reduce((sum, width) => sum + width, 0) +
    spacing * Math.max(0, letters.length - 1);
  let cursor = x;
  if (align === "center") {
    cursor = x - total / 2;
  } else if (align === "right") {
    cursor = x - total;
  }
  const previous = ctx.textAlign;
  ctx.textAlign = "left";
  for (const [index, letter] of letters.entries()) {
    ctx.fillText(letter, cursor, y);
    cursor += (widths[index] ?? 0) + spacing;
  }
  ctx.textAlign = previous;
  return total;
};

/** Breaks `text` into lines no wider than `width`. */
export const wrap = (
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number
): string[] => {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) {
    lines.push(line);
  }
  return lines;
};

/**
 * A project's logo, contained in the box. Without one (`image` undefined), the first letter of its
 * `title` in `ink`; a logo still loading draws nothing.
 */
export const drawLogo = (
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | undefined,
  title: string,
  box: readonly [x: number, y: number, w: number, h: number],
  ink: string
): void => {
  const [x, y, w, h] = box;
  if (!image) {
    ctx.save();
    ctx.fillStyle = ink;
    ctx.font = font.display(800, h);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText([...title][0] ?? "", x + w / 2, y + h / 2);
    ctx.restore();
    return;
  }
  if (!image.complete || image.naturalWidth === 0) {
    return;
  }
  const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
  const [dw, dh] = [image.naturalWidth * scale, image.naturalHeight * scale];
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
};

/** The station mark (196 × 62 units) at (`x`, `y`), `scale` times, stroked in `colour`. */
export const drawMark = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  colour: string
): void => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 9;
  ctx.lineJoin = "miter";
  ctx.stroke(new Path2D("M45 33a18 18 0 1 1-36 0a18 18 0 1 1 36 0"));
  ctx.stroke(new Path2D("M58 10.5V33a18 18 0 0 0 36 0V10.5"));
  ctx.stroke(new Path2D("M106 15h34l-34 36h34"));
  ctx.stroke(new Path2D("M152 15l36 36M188 15l-36 36"));
  ctx.restore();
};

const canvasOf = (width: number, height: number): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
};

const context2d = (
  canvas: HTMLCanvasElement,
  options?: CanvasRenderingContext2DSettings
): CanvasRenderingContext2D => {
  const ctx = canvas.getContext("2d", options);
  if (!ctx) {
    throw new Error("2D canvas unavailable");
  }
  return ctx;
};

/** Six frames of snow, drawn once. */
const snowFrames = (): HTMLCanvasElement[] =>
  Array.from({ length: 6 }, () => {
    const frame = canvasOf(320, 240);
    const ctx = context2d(frame);
    const image = ctx.createImageData(320, 240);
    for (let index = 0; index < image.data.length; index += 4) {
      const grey =
        Math.random() < 0.5 ? Math.random() * 90 : 120 + Math.random() * 135;
      image.data[index] = grey;
      image.data[index + 1] = grey;
      image.data[index + 2] = grey;
      image.data[index + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return frame;
  });

/* ── The picture tube (WebGL) ────────────────────────────────────────────────────────── */

const VERTEX = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
/* highp: the noise hash overflows half floats, and phones run mediump as half floats (a black picture). */
const FRAGMENT = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v; uniform sampler2D tx; uniform float time, power, snow, track, vhs, roll, vroll, vhold;
float h(vec2 p){ p = fract(p*vec2(443.897,441.423)); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }
vec3 tap(vec2 p){ return texture2D(tx, p).rgb; }
void main(){
  vec2 uv = v*2.-1.; vec2 o = abs(uv.yx)/vec2(5.2,4.4); uv = uv + uv*o*o; uv = uv*.5+.5;
  float sx = clamp(power*2.4,0.,1.); float sy = clamp((power-.36)/.64,0.,1.); sy = sy*sy*(3.-2.*sy); sy = max(sy,.004);
  vec2 p = (uv-.5)/vec2(max(sx,.002), sy) + .5;
  p.y += roll*(.5-h(vec2(floor(time*24.),3.)))*.2;
  vec2 q0 = p; p.y = fract(p.y + vroll); p.x += vhold*.014*sin(p.y*38.+time*24.);
  float line = floor(p.y*240.);
  float band = step(.78, h(vec2(floor(p.y*7.+time*2.3), floor(time*14.))));
  p.x += track*band*(h(vec2(line, floor(time*50.)))-.5)*.09 + track*.012*sin(p.y*36.+time*31.);
  float hsw = 1.-smoothstep(.012,.04,p.y);
  p.x += vhs*hsw*(h(vec2(line, floor(time*30.)))*.05);
  float ca = .0016 + vhs*.0016 + track*.004;
  vec3 col = vec3(tap(p+vec2(ca,0.)).r, tap(p).g, tap(p-vec2(ca,0.)).b);
  vec3 b = tap(p+vec2(.006,.0))+tap(p-vec2(.006,.0))+tap(p+vec2(0.,.008))+tap(p-vec2(0.,.008))+tap(p+vec2(.012,.012))+tap(p-vec2(.012,.012));
  col += max(b/6.-.45,0.)*.55;
  float sl = .5+.5*cos(p.y*480.*3.14159);
  col *= mix(1., .74+.26*sl, .75);
  float m = mod(gl_FragCoord.x, 3.);
  vec3 mask = m<1. ? vec3(1.,.84,.84) : m<2. ? vec3(.84,1.,.84) : vec3(.84,.84,1.);
  col *= mix(vec3(1.), mask, .28) * 1.12;
  col *= 1. + .045*sin(p.y*6.283 - time*1.4);
  col *= 1. - .06*h(vec2(floor(time*30.),7.));
  float n = h(gl_FragCoord.xy*.37 + fract(time*7.31)*vec2(311.,173.));
  col = mix(col, vec3(n*n*1.15), clamp(snow,0.,1.));
  float streak = step(.993-track*.03, h(vec2(floor(p.y*300.), floor(time*40.))));
  col += streak*track*.8*h(vec2(p.x*9., time));
  col += (1.-sy)*1.6*(1.-smoothstep(0.,.5,abs(p.y-.5)));
  col *= 1. - vhold*(1. - smoothstep(0.,.05,p.y)*(1.-smoothstep(.95,1.,p.y)));
  float inside = step(0.,q0.x)*step(q0.x,1.)*step(0.,q0.y)*step(q0.y,1.);
  vec2 q = uv*(1.-uv); float vig = pow(clamp(q.x*q.y*16.,0.,1.), .22);
  col *= vig*inside;
  float edge = smoothstep(0.,.006,uv.x)*smoothstep(0.,.006,1.-uv.x)*smoothstep(0.,.006,uv.y)*smoothstep(0.,.006,1.-uv.y);
  col *= edge*smoothstep(0.,.03,power);
  gl_FragColor = vec4(col, 1.);
}`;
const UNIFORMS = [
  "tx",
  "time",
  "power",
  "snow",
  "track",
  "vhs",
  "roll",
  "vroll",
  "vhold",
] as const;

interface Tube {
  readonly gl: WebGLRenderingContext;
  readonly texture: WebGLTexture;
  readonly uniforms: Record<
    (typeof UNIFORMS)[number],
    WebGLUniformLocation | null
  >;
}

/** Compiles the picture-tube pass, or nothing (the 2D fallback draws the signal as it is). */
const tube = (canvas: HTMLCanvasElement): Tube | undefined => {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    premultipliedAlpha: false,
  });
  if (!gl) {
    return undefined;
  }
  const shader = (type: number, source: string) => {
    const compiled = gl.createShader(type);
    if (!compiled) {
      return;
    }
    gl.shaderSource(compiled, source);
    gl.compileShader(compiled);
    return gl.getShaderParameter(compiled, gl.COMPILE_STATUS)
      ? compiled
      : undefined;
  };
  const vertex = shader(gl.VERTEX_SHADER, VERTEX);
  const fragment = shader(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  const texture = gl.createTexture();
  if (!(vertex && fragment && program && texture)) {
    return undefined;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return undefined;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const uniforms = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])
  ) as Tube["uniforms"];
  return { gl, texture, uniforms };
};

const OSD_LABEL: Record<Osd["mode"], string> = {
  FF: "▶▶",
  LOAD: "LOADING",
  PAUSE: "PAUSE ‖",
  PLAY: "PLAY ▶",
  REW: "◀◀",
  STOP: "STOP ■",
};

/* ── The set ─────────────────────────────────────────────────────────────────────────── */

/** Switches a television on in `slot` (a `[data-tv]` tube): mounts its canvas over the still. */
export const mountTelevision = (
  slot: HTMLElement,
  { onGlow, onRest, onScene }: TelevisionOptions = {}
): Television => {
  const signal = canvasOf(W, H);
  const g = context2d(signal);
  const probe = context2d(canvasOf(32, 24), { willReadFrequently: true });
  const snow = snowFrames();
  const out = canvasOf(W, H);
  out.setAttribute("aria-hidden", "true");
  const gl = tube(out);
  const flat = gl ? undefined : context2d(out);

  const state = {
    burstUntil: 0,
    frame: 0,
    hold: 0,
    index: 0,
    last: performance.now(),
    once: false,
    osd: undefined as (Osd & { since: number }) | undefined,
    power: 0,
    powerSpeed: 1.5,
    powerTo: 0,
    rested: false,
    roll: 0,
    running: true,
    scenes: [] as readonly Scene[],
    snow: 1,
    snowBase: 0,
    t: 0,
    track: 0,
    vhold: 0,
    vhs: 0,
    visible: true,
    vroll: 0,
  };
  const glow = [0, 0, 0] as [number, number, number];

  const burst = (ms = 260) => {
    state.snow = 1;
    state.roll = 1;
    state.burstUntil = performance.now() + ms;
  };

  const enter = () => {
    const scene = state.scenes[state.index];
    if (scene) {
      scene.enter?.();
      onScene?.(scene.label);
    }
  };

  /** Matches the canvas to the tube's size. */
  const resize = () => {
    const box = slot.getBoundingClientRect();
    const width = Math.max(
      64,
      Math.min(1600, Math.round(box.width * Math.min(2, devicePixelRatio || 1)))
    );
    const height = Math.round((width * 3) / 4);
    if (out.width !== width || out.height !== height) {
      out.width = width;
      out.height = height;
    }
  };

  const drawOsd = (now: number) => {
    const { osd } = state;
    if (!osd) {
      return;
    }
    g.save();
    g.font = font.led(40);
    g.fillStyle = picture.white;
    g.shadowColor = rgba(picture.black, 0.9);
    g.shadowOffsetX = 3;
    g.shadowOffsetY = 3;
    const blink = Math.floor(now / 500) % 2 === 0;
    const fresh = now - osd.since < 3200 || osd.sticky;
    if ((osd.mode !== "PLAY" || fresh) && (osd.mode !== "LOAD" || blink)) {
      g.fillText(OSD_LABEL[osd.mode], 42, 62);
    }
    g.textAlign = "right";
    g.fillText(`SP ${osd.counter ?? "0:00:00"}`, 598, 448);
    if (osd.mode === "FF" || osd.mode === "REW") {
      g.textAlign = "left";
      g.font = font.led(28);
      g.fillText(
        `TRACKING ${"▮".repeat(3 + (Math.floor(now / 90) % 5))}`,
        42,
        448
      );
    }
    g.restore();
  };

  const picture2d = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = picture.black;
    ctx.fillRect(0, 0, out.width, out.height);
    if (state.power > 0.02) {
      const size = Math.max(0.01, state.power);
      ctx.drawImage(
        signal,
        (out.width * (1 - size)) / 2,
        (out.height * (1 - size)) / 2,
        out.width * size,
        out.height * size
      );
    }
    const frame = snow[Math.floor(Math.random() * snow.length)];
    if (state.snow > 0.01 && frame) {
      ctx.globalAlpha = state.snow;
      ctx.drawImage(frame, 0, 0, out.width, out.height);
      ctx.globalAlpha = 1;
    }
  };

  const pictureGl = ({ gl: context, texture, uniforms }: Tube, now: number) => {
    context.viewport(0, 0, out.width, out.height);
    context.bindTexture(context.TEXTURE_2D, texture);
    context.texImage2D(
      context.TEXTURE_2D,
      0,
      context.RGB,
      context.RGB,
      context.UNSIGNED_BYTE,
      signal
    );
    context.uniform1i(uniforms.tx, 0);
    context.uniform1f(uniforms.time, (now / 1000) % 1000);
    context.uniform1f(uniforms.power, state.power);
    context.uniform1f(uniforms.snow, state.snow);
    context.uniform1f(uniforms.track, state.track);
    context.uniform1f(uniforms.vhs, state.vhs);
    context.uniform1f(uniforms.roll, state.roll);
    context.uniform1f(uniforms.vroll, state.vroll);
    context.uniform1f(uniforms.vhold, state.vhold);
    context.drawArrays(context.TRIANGLE_STRIP, 0, 4);
  };

  const sampleGlow = () => {
    probe.drawImage(signal, 0, 0, 32, 24);
    const { data } = probe.getImageData(0, 0, 32, 24);
    const sums = [0, 0, 0];
    for (let index = 0; index < data.length; index += 4) {
      sums[0] = (sums[0] ?? 0) + (data[index] ?? 0);
      sums[1] = (sums[1] ?? 0) + (data[index + 1] ?? 0);
      sums[2] = (sums[2] ?? 0) + (data[index + 2] ?? 0);
    }
    const pixels = data.length / 4;
    for (const channel of [0, 1, 2] as const) {
      const target = ((sums[channel] ?? 0) / pixels) * state.power;
      glow[channel] += (target - glow[channel]) * 0.35;
    }
    onGlow?.(glow);
  };

  /** The tube's own physics: power, snow after a burst, the vertical roll. */
  const settle = (now: number, dt: number) => {
    if (state.power !== state.powerTo) {
      const step = state.powerSpeed * dt;
      state.power =
        state.powerTo > state.power
          ? Math.min(state.powerTo, state.power + step)
          : Math.max(state.powerTo, state.power - step * 1.6);
    }
    if (state.burstUntil && now > state.burstUntil) {
      state.snow = Math.max(state.snowBase, state.snow - dt * 7);
      state.roll = Math.max(0, state.roll - dt * 6);
      if (state.snow <= state.snowBase && state.roll === 0) {
        state.burstUntil = 0;
      }
    }
    if (!state.burstUntil) {
      state.snow += (state.snowBase - state.snow) * Math.min(1, dt * 12);
    }
    if (state.hold) {
      state.vroll = (state.vroll + state.hold * dt) % 1;
    } else {
      state.vroll +=
        ((state.vroll > 0.5 ? 1 : 0) - state.vroll) * Math.min(1, dt * 7);
    }
    state.vhold += ((state.hold ? 1 : 0) - state.vhold) * Math.min(1, dt * 4);
  };

  /** The programme: the current scene, moving on to the next when its time is up. */
  const broadcast = (dt: number) => {
    const scene = state.scenes[state.index];
    if (!scene) {
      return;
    }
    state.t += dt;
    const rest = scene.rest ?? scene.dur;
    if (state.once && state.index === state.scenes.length - 1) {
      if (state.t >= rest) {
        state.t = rest;
        if (!state.rested) {
          state.rested = true;
          onRest?.();
        }
      }
    } else if (state.t > scene.dur && state.scenes.length > 1) {
      state.index = (state.index + 1) % state.scenes.length;
      state.t = 0;
      enter();
      burst(120);
    }
    g.save();
    state.scenes[state.index]?.draw(g, state.t);
    g.restore();
  };

  const loop = (now: number) => {
    if (!state.running) {
      return;
    }
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - state.last) / 1000);
    state.last = now;
    if (!state.visible || document.hidden) {
      return;
    }
    state.frame += 1;
    settle(now, dt);
    broadcast(dt);
    drawOsd(now);
    if (state.frame % 4 === 0 && onGlow) {
      sampleGlow();
    }
    if (gl) {
      pictureGl(gl, now);
    } else if (flat) {
      picture2d(flat);
    }
  };

  const visibility = new IntersectionObserver(([entry]) => {
    state.visible = entry?.isIntersecting ?? true;
  });

  slot.prepend(out);
  resize();
  visibility.observe(slot);
  addEventListener("resize", resize);
  requestAnimationFrame(loop);

  return {
    burst,
    canvas: out,
    destroy: () => {
      state.running = false;
      visibility.disconnect();
      removeEventListener("resize", resize);
      gl?.gl.getExtension("WEBGL_lose_context")?.loseContext();
      out.remove();
    },
    play: (
      scenes,
      { at = 0, burst: ms = 260, once = false, silent = false } = {}
    ) => {
      state.scenes = scenes;
      state.index = 0;
      state.t = at;
      state.once = once;
      state.rested = false;
      enter();
      if (!silent) {
        burst(ms);
      }
    },
    power: (on, { instant = false, speed = 1.5 } = {}) => {
      state.powerTo = on ? 1 : 0;
      state.powerSpeed = speed;
      if (instant) {
        state.power = state.powerTo;
      }
    },
    setFx: ({ track, vhs }) => {
      if (track !== undefined) {
        state.track = clamp01(track);
      }
      if (vhs !== undefined) {
        state.vhs = clamp01(vhs);
      }
    },
    setHold: (speed) => {
      state.hold = speed;
    },
    setOsd: (osd) => {
      state.osd = osd && {
        ...osd,
        since:
          state.osd && state.osd.mode === osd.mode
            ? state.osd.since
            : performance.now(),
      };
    },
    setSnow: (level) => {
      state.snowBase = clamp01(level);
    },
  };
};
