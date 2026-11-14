import { motionAllowed } from "@/shared/motion/motion.ts";

/**
 * The house's pokeable things (the lamp, the plant, the cat's tail, a book): a `<button>` with
 * `data-poke`. `data-poke="toggle"` flips `aria-pressed` (a lamp on or off), with or without
 * motion, and with it every other switch of the same light (`data-light`: a hall lamp and the
 * switch by its door); any other value replays the piece's CSS animation through `data-poked`,
 * only while motion is allowed. One delegated listener for the whole page.
 */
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
  if (!motionAllowed()) {
    return;
  }
  delete piece.dataset.poked;
  // Reading layout restarts the animation when the same piece is poked again.
  void piece.offsetWidth;
  piece.dataset.poked = "";
  piece.addEventListener(
    "animationend",
    () => {
      delete piece.dataset.poked;
    },
    { once: true }
  );
});
