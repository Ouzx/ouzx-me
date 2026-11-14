import { motionAllowed } from "@/shared/motion/motion.ts";
import { onPage } from "@/shared/router/page.ts";

/**
 * The house's things that notice the pointer, moved by one small physics. A piece is any element
 * with `data-near="<kind>"`; its body is its box, or a `[data-near-at]` inside it. The pointer
 * pushes what it passes through: its velocity drags the piece the way it moves, from any side,
 * harder the faster it goes and the more of it touches (`data-reach` widens the touch, default 1).
 * Each piece is a damped spring and writes one property, `--a` (degrees), which its CSS turns into
 * a rotation about its own pivot:
 *
 * - `swing`: a hanging thing (a lamp, a chain, a pencil on a string): a slow pendulum from its top,
 *   pushed both ways, swinging out and back until it settles.
 * - `spring`: a springy thing fixed at its foot (an aerial, a lamp's dome on its stem): a quick
 *   wobble.
 * - `bend`: a plant or a piece of fabric: it leans away from a pointer close by, bends with one
 *   passing through and springs back with a little overshoot. `data-pivot="top"` hangs it from its
 *   top (a curtain, a scarf); `data-follow` leans it toward the pointer instead (the cat's tail).
 * - `roll`: a wheel, a reel, a ball: spun by the pointer passing over it (the way it passes,
 *   above or below its middle), slowing to a stop. `data-axis="x"` spins it about its upright axis
 *   (a globe); `data-home` rolls it back where it lay (a ball of yarn); `data-span="<lo> <hi>"`
 *   keeps it between two turns (degrees), bouncing softly off either end (the ball stays in its
 *   corridor).
 * - `stir`: a one-off answer in CSS when the pointer comes close (`data-stirred`, cleared at its
 *   last `animationend`): the telephone rings, the mouse looks out.
 *
 * `data-hz` (how quick), `data-max` (how far, in degrees) tune a piece. One passive listener, a
 * frame at a time only while something moves, only pieces on screen, only with a fine pointer and
 * while motion is allowed (`motionAllowed()`); touch and keyboards keep their pokes (`poke.ts`).
 */
type Kind = "bend" | "roll" | "spring" | "stir" | "swing";
type Element_ = HTMLElement | SVGElement;

interface Piece {
  readonly element: Element_;
  readonly kind: Kind;
  /** The body's centre and half size, in page pixels; the pivot's height. */
  x: number;
  y: number;
  halfW: number;
  halfH: number;
  pivot: number;
  measured: boolean;
  /** Angle (deg) and its speed (deg/s). */
  a: number;
  v: number;
  written: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly max: number;
  readonly reach: number;
  /** +1 when a push to the right turns it clockwise (a foot pivot), −1 from the top. */
  readonly sign: number;
  readonly follow: boolean;
  readonly axis: boolean;
  readonly home: boolean;
  /** How far a roll may turn either way (degrees), or none. */
  readonly span: readonly [number, number] | undefined;
}

const DEFAULTS: Record<
  Exclude<Kind, "stir">,
  { hz: number; max: number; zeta: number }
> = {
  bend: { hz: 1.5, max: 8, zeta: 0.3 },
  // A roll's `max` caps its speed (nine times it, in degrees a second).
  roll: { hz: 0, max: 120, zeta: 0 },
  spring: { hz: 2.4, max: 9, zeta: 0.1 },
  swing: { hz: 0.8, max: 10, zeta: 0.09 },
};
/** How strongly a touching pointer drags a piece toward its own speed (1/s). */
const GRIP = 3;
/** A rolling thing's friction (1/s). */
const FRICTION = 1.2;

const number = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return value !== undefined && Number.isFinite(parsed) ? parsed : fallback;
};

const make = (element: Element_): Piece => {
  const kind = (element.dataset.near || "stir") as Kind;
  const defaults = DEFAULTS[kind === "stir" ? "bend" : kind];
  const hz = number(element.dataset.hz, defaults.hz);
  const omega = 2 * Math.PI * hz;
  const top =
    kind === "swing" || (kind === "bend" && element.dataset.pivot === "top");
  const home = Object.hasOwn(element.dataset, "home");
  // A roll spins freely, unless it rolls back home (a ball on its thread).
  let stiffness = omega ** 2;
  const [lo, hi] = (element.dataset.span ?? "").split(" ").map(Number);
  if (kind === "roll") {
    stiffness = home ? 6 : 0;
  }
  return {
    a: 0,
    axis: element.dataset.axis === "x",
    damping: kind === "roll" ? FRICTION : 2 * defaults.zeta * omega,
    element,
    follow: Object.hasOwn(element.dataset, "follow"),
    halfH: 0,
    halfW: 0,
    home,
    kind,
    max: number(element.dataset.max, defaults.max),
    measured: false,
    pivot: 0,
    reach: number(element.dataset.reach, 1),
    sign: top ? -1 : 1,
    span:
      lo !== undefined && hi !== undefined && lo < hi ? [lo, hi] : undefined,
    stiffness,
    v: 0,
    written: 0,
    x: 0,
    y: 0,
  };
};

interface Pointer {
  at: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
}

/**
 * Where the pointer drives a piece: the speed it drags it toward (deg/s) and, for a plant or the
 * cat's tail, the angle it leans to while the pointer is close by (`near`, 0 to 1).
 */
const aim = (
  piece: Piece,
  pointer: Pointer,
  dx: number,
  dy: number,
  near: number
): [number, number] => {
  if (piece.kind === "roll") {
    // Spun the way the pointer passes: over its top to the right turns it clockwise.
    const radius = Math.max(8, Math.min(piece.halfW, piece.halfH));
    const turn = piece.axis
      ? pointer.vx / radius
      : (dx * pointer.vy - dy * pointer.vx) /
        Math.max(dx * dx + dy * dy, radius * radius);
    return [(turn * 180) / Math.PI, 0];
  }
  // The lever: from the pivot to where the pointer touches it.
  const touchY = Math.min(
    Math.max(pointer.y, piece.y - piece.halfH),
    piece.y + piece.halfH
  );
  const lever = Math.max(piece.halfH, Math.abs(touchY - piece.pivot));
  const drive = ((piece.sign * pointer.vx) / lever) * (180 / Math.PI);
  if (piece.kind !== "bend") {
    return [drive, 0];
  }
  // Close by, a plant leans away (or the tail toward), more the closer the pointer is.
  const side = Math.max(-1, Math.min(1, dx / Math.max(1, piece.halfW)));
  const lean = (piece.follow ? 1 : -1) * piece.sign * side * near;
  return [drive, lean * piece.max * 0.6];
};

/** Starts a one-off answer (`data-stirred`) unless one is playing. */
const stir = (element: Element_) => {
  if (Object.hasOwn(element.dataset, "stirred")) {
    return;
  }
  element.dataset.stirred = "";
  // Over when its last finite animation ends (a piece's parts may be staggered); what sways
  // forever inside it doesn't count.
  const clear = () => {
    const playing = element
      .getAnimations({ subtree: true })
      .some(
        (animation) =>
          animation.playState === "running" &&
          Number.isFinite(
            animation.effect?.getComputedTiming().endTime ?? Number.NaN
          )
      );
    if (!playing) {
      delete element.dataset.stirred;
      element.removeEventListener("animationend", clear);
    }
  };
  element.addEventListener("animationend", clear);
};

onPage(() => {
  const all = [...document.querySelectorAll<Element_>("[data-near]")];
  if (all.length === 0 || !matchMedia("(any-pointer: fine)").matches) {
    return;
  }
  const pieces = new Map(all.map((element) => [element, make(element)]));
  const onScreen = new Set<Piece>();
  /** The pointer in page pixels, its speed (px/s) and when it last moved. */
  const pointer: Pointer = { at: 0, vx: 0, vy: 0, x: -1e5, y: -1e5 };
  let frame = 0;
  let last = 0;

  const measure = (piece: Piece) => {
    const body = (
      piece.element.querySelector<Element_>("[data-near-at]") ?? piece.element
    ).getBoundingClientRect();
    const box = piece.element.getBoundingClientRect();
    piece.halfW = body.width / 2;
    piece.halfH = body.height / 2;
    piece.x = body.left + piece.halfW + scrollX;
    piece.y = body.top + piece.halfH + scrollY;
    piece.pivot = (piece.sign < 0 ? box.top : box.bottom) + scrollY;
    piece.measured = true;
  };

  const write = (piece: Piece, value: number) => {
    if (Math.abs(value - piece.written) < 0.02) {
      return;
    }
    piece.written = value;
    if (value === 0) {
      piece.element.style.removeProperty("--a");
    } else {
      piece.element.style.setProperty("--a", value.toFixed(2));
    }
  };

  const rest = (piece: Piece) => {
    piece.a = 0;
    piece.v = 0;
    write(piece, 0);
  };

  /** One step of every piece on screen; true while anything still moves. */
  const tick = (dt: number, touching: boolean) => {
    let moving = false;
    for (const piece of onScreen) {
      // The pointer's distance from the body (0 inside it) gives how much of it touches.
      const dx = pointer.x - piece.x;
      const dy = pointer.y - piece.y;
      const outX = Math.max(0, Math.abs(dx) - piece.halfW);
      const outY = Math.max(0, Math.abs(dy) - piece.halfH);
      const margin =
        Math.max(14, 0.5 * Math.min(piece.halfW, piece.halfH)) * piece.reach;
      const touch = Math.max(0, 1 - Math.hypot(outX, outY) / margin);
      if (piece.kind === "stir") {
        if (touching && touch > 0.5) {
          stir(piece.element);
        }
        continue;
      }
      const [drive, target] = aim(
        piece,
        pointer,
        dx,
        dy,
        Math.max(0, 1 - Math.hypot(outX, outY) / (margin * 2.4))
      );
      const grip = touching ? GRIP * touch : 0;
      piece.v += (grip * (drive - piece.v) - piece.damping * piece.v) * dt;
      piece.v -= piece.stiffness * (piece.a - target) * dt;
      // A soft limit: past its reach a piece is held back harder.
      const reach = piece.kind === "roll" ? 1e9 : piece.max * 1.3;
      if (Math.abs(piece.a) > reach) {
        piece.v -=
          (piece.a - Math.sign(piece.a) * reach) * piece.stiffness * 3 * dt;
      }
      // Never faster than a swing out to its reach (a roll: nine times its max a second).
      const fastest =
        piece.kind === "roll"
          ? piece.max * 9
          : piece.max * Math.sqrt(piece.stiffness) * 1.25;
      piece.v = Math.max(-fastest, Math.min(fastest, piece.v));
      piece.a += piece.v * dt;
      if (piece.span) {
        const [lo, hi] = piece.span;
        if (piece.a < lo || piece.a > hi) {
          // It meets the end of its way and bounces back, softly.
          piece.a = Math.min(hi, Math.max(lo, piece.a));
          piece.v *= -0.35;
        }
      } else if (piece.kind === "roll" && !piece.home) {
        piece.a %= 3600;
      }
      const still =
        Math.abs(piece.v) < 0.6 && Math.abs(piece.a - target) < 0.05;
      if (still && target === 0 && (piece.kind !== "roll" || piece.home)) {
        rest(piece);
      } else {
        write(piece, piece.a);
      }
      moving ||= !still;
    }
    return moving;
  };

  const loop = (now: number) => {
    frame = 0;
    const dt = Math.min(1 / 30, Math.max(0.001, (now - last) / 1000));
    last = now;
    // Every read before any write, so the frame lays out once.
    for (const piece of onScreen) {
      if (!piece.measured) {
        measure(piece);
      }
    }
    // The pointer's speed fades once it stops moving.
    const touching = now - pointer.at < 120;
    if (!touching) {
      pointer.vx *= Math.exp(-dt * 18);
      pointer.vy *= Math.exp(-dt * 18);
    }
    // Two half steps keep the stiffer springs steady (both always run).
    const first = tick(dt / 2, touching);
    const moving = tick(dt / 2, touching) || first;
    if (moving || touching) {
      frame = requestAnimationFrame(loop);
    }
  };
  const wake = () => {
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(loop);
    }
  };

  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch" || !motionAllowed()) {
      return;
    }
    const x = event.clientX + scrollX;
    const y = event.clientY + scrollY;
    const dt = (event.timeStamp - pointer.at) / 1000;
    if (dt > 0.004 && dt < 0.2 && pointer.x > -1e4) {
      // Smoothed, so one jumpy event doesn't fling anything.
      pointer.vx += ((x - pointer.x) / dt - pointer.vx) * 0.5;
      pointer.vy += ((y - pointer.y) / dt - pointer.vy) * 0.5;
    } else if (dt >= 0.2) {
      pointer.vx = 0;
      pointer.vy = 0;
    }
    pointer.x = x;
    pointer.y = y;
    pointer.at = event.timeStamp;
    wake();
  };
  const leave = () => {
    pointer.x = -1e5;
    pointer.y = -1e5;
    wake();
  };
  // Layout moved (a resize, a shelf scrolled sideways): measure the pieces again.
  const remeasure = (event?: Event) => {
    const scroller = event?.target;
    for (const piece of pieces.values()) {
      if (!(scroller instanceof Element) || scroller.contains(piece.element)) {
        piece.measured = false;
      }
    }
    wake();
  };
  /*
   * The page scrolled: a pointer holding still moves through the page, so what passes under it is
   * pushed as if the pointer moved; the corridors' things grow with their door, so everything on
   * screen is measured again.
   */
  let sx = scrollX;
  let sy = scrollY;
  const scrolled = (event: Event) => {
    if (event.target !== document) {
      remeasure(event);
      return;
    }
    const dx = scrollX - sx;
    const dy = scrollY - sy;
    sx = scrollX;
    sy = scrollY;
    for (const piece of onScreen) {
      piece.measured = false;
    }
    if (pointer.x < -1e4 || !motionAllowed()) {
      return;
    }
    const dt = (event.timeStamp - pointer.at) / 1000;
    if (dt > 0.004 && dt < 0.2) {
      pointer.vx += (dx / dt - pointer.vx) * 0.5;
      pointer.vy += (dy / dt - pointer.vy) * 0.5;
    }
    pointer.x += dx;
    pointer.y += dy;
    pointer.at = event.timeStamp;
    wake();
  };
  const motion = () => {
    if (!motionAllowed()) {
      for (const piece of pieces.values()) {
        rest(piece);
      }
    }
  };

  const watch = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        const piece = pieces.get(target as Element_);
        if (!piece) {
          continue;
        }
        if (isIntersecting) {
          piece.measured = false;
          onScreen.add(piece);
        } else {
          onScreen.delete(piece);
          rest(piece);
        }
      }
    },
    { rootMargin: "64px" }
  );
  for (const element of pieces.keys()) {
    watch.observe(element);
  }
  document.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  document.addEventListener("scroll", scrolled, {
    capture: true,
    passive: true,
  });
  addEventListener("resize", remeasure, { passive: true });
  document.addEventListener("motionchange", motion);

  return () => {
    cancelAnimationFrame(frame);
    watch.disconnect();
    document.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    document.removeEventListener("scroll", scrolled, { capture: true });
    removeEventListener("resize", remeasure);
    document.removeEventListener("motionchange", motion);
  };
});
