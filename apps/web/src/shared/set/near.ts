import { motionAllowed } from "@/shared/motion/motion.ts";

/**
 * The house's things that notice the pointer: a plant leans away from it, a lamp swings when it
 * passes, the cat's tail follows it. A piece is any element with `data-near`; while a mouse or a
 * pen moves within its reach it gets `--near` (0 at the edge of its reach, 1 on its centre) and
 * `--nx`, `--ny` (−1 … 1: where the pointer is from its centre, in reaches), which its own CSS
 * turns into a lean, a turn or a glance, easing with a transition. Its reach is its box (or that
 * of a `[data-near-at]` inside it) times `data-reach` (default 1), at least 48 px.
 *
 * `data-near="swing"` also sets `data-swing="left|right"` when the pointer sweeps across it, the
 * way it went, and `data-near="stir"` sets `data-stirred` when the pointer comes close (`--near`
 * past a half): a one-off answer in CSS, cleared at its `animationend`.
 *
 * One passive listener and one frame at a time, only for pieces on screen, only with a fine
 * pointer and while motion is allowed (`motionAllowed()`); touch and keyboards keep their pokes
 * (`poke.ts`).
 */
type Piece = HTMLElement | SVGElement;

const pieces = [...document.querySelectorAll<Piece>("[data-near]")];
const onScreen = new Set<Piece>();
/** What each piece was last given, so an unchanged value is not written again. */
const given = new WeakMap<Piece, { near: number; nx: number; ny: number }>();
const settled = { near: 0, nx: 0, ny: 0 };
let x = -1e4;
let y = -1e4;
let vx = 0;
let frame = 0;

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

/** Starts a one-off answer (`data-stirred`, `data-swing`) unless one is playing. */
const replay = (
  piece: Piece,
  name: "data-stirred" | "data-swing",
  value = ""
) => {
  if (piece.hasAttribute(name)) {
    return;
  }
  piece.setAttribute(name, value);
  // Over when its last finite animation ends (a piece's parts may be staggered); what sways
  // forever inside it doesn't count.
  const clear = () => {
    const playing = piece
      .getAnimations({ subtree: true })
      .some(
        (animation) =>
          animation.playState === "running" &&
          Number.isFinite(
            animation.effect?.getComputedTiming().endTime ?? Number.NaN
          )
      );
    if (!playing) {
      piece.removeAttribute(name);
      piece.removeEventListener("animationend", clear);
    }
  };
  piece.addEventListener("animationend", clear);
};

const write = (piece: Piece, near: number, nx: number, ny: number) => {
  const last = given.get(piece) ?? settled;
  if (
    Math.abs(last.near - near) < 0.01 &&
    Math.abs(last.nx - nx) < 0.01 &&
    Math.abs(last.ny - ny) < 0.01
  ) {
    return;
  }
  given.set(piece, { near, nx, ny });
  piece.style.setProperty("--near", near.toFixed(3));
  piece.style.setProperty("--nx", nx.toFixed(3));
  piece.style.setProperty("--ny", ny.toFixed(3));
};

const update = () => {
  frame = 0;
  for (const piece of onScreen) {
    const box = (
      piece.querySelector<Piece>("[data-near-at]") ?? piece
    ).getBoundingClientRect();
    const reach = Math.max(
      48,
      (Math.max(box.width, box.height) / 2) * Number(piece.dataset.reach ?? 1)
    );
    const dx = (x - (box.left + box.width / 2)) / reach;
    const dy = (y - (box.top + box.height / 2)) / reach;
    const near = Math.max(0, 1 - Math.hypot(dx, dy) / 2);
    if (near === 0) {
      write(piece, 0, 0, 0);
      continue;
    }
    write(piece, near, clamp(dx), clamp(dy));
    const kind = piece.dataset.near;
    if (kind === "stir" && near > 0.5) {
      replay(piece, "data-stirred");
    } else if (kind === "swing" && near > 0.45 && Math.abs(vx) > 3) {
      replay(piece, "data-swing", vx > 0 ? "right" : "left");
    }
  }
  vx = 0;
};

/** Everything back at rest: the switch went to calm, or the pointer left the page. */
const rest = () => {
  for (const piece of pieces) {
    given.delete(piece);
    for (const property of ["--near", "--nx", "--ny"]) {
      piece.style.removeProperty(property);
    }
  }
};

if (pieces.length > 0 && matchMedia("(any-pointer: fine)").matches) {
  const watch = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) {
          onScreen.add(target as Piece);
        } else {
          onScreen.delete(target as Piece);
          write(target as Piece, 0, 0, 0);
        }
      }
    },
    { rootMargin: "64px" }
  );
  for (const piece of pieces) {
    watch.observe(piece);
  }
  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || !motionAllowed()) {
        return;
      }
      x = event.clientX;
      y = event.clientY;
      vx += event.movementX;
      frame ||= requestAnimationFrame(update);
    },
    { passive: true }
  );
  // Scrolling moves the pieces under a pointer that holds still.
  addEventListener(
    "scroll",
    () => {
      if (motionAllowed() && x > -1e4) {
        frame ||= requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  document.documentElement.addEventListener("pointerleave", () => {
    x = -1e4;
    y = -1e4;
    frame ||= requestAnimationFrame(update);
  });
  document.addEventListener("motionchange", () => {
    if (!motionAllowed()) {
      rest();
    }
  });
}
