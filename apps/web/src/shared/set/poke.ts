import { motionAllowed } from "@/shared/motion/motion.ts";

/**
 * The house's pokeable things (the lamp, the plant, the cat's tail, a book): a `<button>` with
 * `data-poke`. `data-poke="toggle"` flips `aria-pressed` (a lamp on or off), with or without
 * motion, and with it every other switch of the same light (`data-light`: a hall lamp and the
 * switch by its door); any other value replays the piece's CSS animation through `data-poked`,
 * only while motion is allowed. `data-poke="one"` pokes one of its `[data-part]` children instead,
 * picked at random (a book in a row). One delegated listener for the whole page.
 *
 * Now and then something in view stirs by itself, as if poked (`data-idle`, on a poke button or
 * any piece with CSS for `[data-poked]`): one thing at a time, seconds apart, only while it is on
 * screen, the tab is shown and motion is allowed. `data-idle` is the fewest seconds between two
 * stirs of the same piece (12 when empty).
 */
const turns = new WeakMap<Element, number>();

const play = (piece: HTMLElement | SVGElement) => {
  const parts =
    piece.dataset.poke === "one"
      ? [...piece.querySelectorAll<SVGElement>("[data-part]")]
      : [piece];
  const part = parts[Math.floor(Math.random() * parts.length)];
  if (!part) {
    return;
  }
  delete part.dataset.poked;
  // Reading layout restarts the animation when the same piece is poked again.
  part.getBoundingClientRect();
  part.dataset.poked = "";
  // Over when its own piece's animation ends, or, for an answer drawn elsewhere (`:has()`), after
  // the longest one; a later poke of the same piece keeps its own.
  const turn = (turns.get(part) ?? 0) + 1;
  turns.set(part, turn);
  const done = () => {
    if (turns.get(part) === turn) {
      delete part.dataset.poked;
    }
  };
  part.addEventListener("animationend", done, { once: true });
  setTimeout(done, 2800);
};

document.addEventListener("click", (event) => {
  const piece = (event.target as Element | null)?.closest<HTMLElement>(
    "[data-poke]"
  );
  if (!piece) {
    return;
  }
  if (piece.dataset.poke === "toggle") {
    const on = String(piece.getAttribute("aria-pressed") !== "true");
    const { light } = piece.dataset;
    for (const each of light
      ? document.querySelectorAll(`[data-light="${CSS.escape(light)}"]`)
      : [piece]) {
      each.setAttribute("aria-pressed", on);
    }
    return;
  }
  if (motionAllowed()) {
    play(piece);
  }
});

const stirred = new WeakMap<Element, number>();
const stir = () => {
  setTimeout(stir, 3200 + Math.random() * 5200);
  if (document.hidden || !motionAllowed()) {
    return;
  }
  const now = performance.now();
  const ready = [
    ...document.querySelectorAll<HTMLElement | SVGElement>("[data-idle]"),
  ].filter((piece) => {
    const box = piece.getBoundingClientRect();
    return (
      box.width > 0 &&
      box.bottom > 0 &&
      box.right > 0 &&
      box.top < innerHeight &&
      box.left < innerWidth &&
      now - (stirred.get(piece) ?? Number.NEGATIVE_INFINITY) >
        (Number(piece.dataset.idle) || 12) * 1000
    );
  });
  const piece = ready[Math.floor(Math.random() * ready.length)];
  if (piece) {
    stirred.set(piece, now);
    play(piece);
  }
};
setTimeout(stir, 4000);
