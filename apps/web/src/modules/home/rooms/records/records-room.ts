import { motionAllowed } from "@/shared/motion/motion.ts";

/**
 * The record room's ledge: previous and next keys that scroll it a record at a time (shown only
 * when the records overflow). The turntable stops turning while the room is out of view, and the
 * first record, put on while the page loaded, is put on again when the visitor gets there.
 * Picking a record needs no script (records.css).
 */
const room = document.querySelector<HTMLElement>("[data-records]");
const scroller = room?.querySelector<HTMLElement>("[data-records-scroller]");
const keys = room?.querySelector<HTMLElement>("[data-records-keys]");
const [previous, next] = keys?.querySelectorAll("button") ?? [];

if (room && scroller && keys && previous && next) {
  const update = () => {
    const end = scroller.scrollWidth - scroller.clientWidth;
    keys.hidden = end <= 1;
    previous.setAttribute("aria-disabled", String(scroller.scrollLeft <= 1));
    next.setAttribute("aria-disabled", String(scroller.scrollLeft >= end - 1));
  };
  // A record's width with its gap: the distance from one record to the next.
  const step = (direction: number) => {
    const [first, second] = scroller.querySelectorAll("li");
    const pitch =
      first && second
        ? second.offsetLeft - first.offsetLeft
        : scroller.clientWidth;
    scroller.scrollBy({
      behavior: motionAllowed() ? "smooth" : "auto",
      left: direction * pitch,
    });
  };
  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  scroller.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(scroller);
  new IntersectionObserver(([entry]) => {
    room.toggleAttribute("data-away", !entry?.isIntersecting);
  }).observe(room);
  const shelf = room.querySelector(".rr-hifi");
  if (shelf) {
    const arrival = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          arrival.disconnect();
          const playing = room.querySelector(".rr-pick:checked ~ .rr-on");
          for (const animation of playing?.getAnimations({ subtree: true }) ??
            []) {
            animation.currentTime = 0;
          }
        }
      },
      { threshold: 0.6 }
    );
    arrival.observe(shelf);
  }
}
