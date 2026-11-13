import { motionAllowed } from "@/shared/motion/motion.ts";

/**
 * The record room: previous and next keys for the records inside the sideboard (shown only when
 * they overflow), and the turntable's little show. Picking a record needs no script (records.css);
 * this plays its arrival again each time one is put on (the record drops, the arm swings over),
 * and when the visitor first reaches the room, since the first record went on while the page
 * loaded. The record stops turning while the room is out of view.
 */
const room = document.querySelector<HTMLElement>("[data-records]");
const bin = room?.querySelector<HTMLElement>("[data-records-bin]");
const keys = room?.querySelector<HTMLElement>("[data-records-keys]");
const [previous, next] = keys?.querySelectorAll("button") ?? [];

if (room && bin && keys && previous && next) {
  const update = () => {
    const end = bin.scrollWidth - bin.clientWidth;
    keys.hidden = end <= 1;
    previous.setAttribute("aria-disabled", String(bin.scrollLeft <= 1));
    next.setAttribute("aria-disabled", String(bin.scrollLeft >= end - 1));
  };
  const step = (direction: number) =>
    bin.scrollBy({
      behavior: motionAllowed() ? "smooth" : "auto",
      left: direction * bin.clientWidth * 0.8,
    });
  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  bin.addEventListener("scroll", update, { passive: true });
  new ResizeObserver(update).observe(bin);

  const replay = () => {
    const playing = room.querySelectorAll(
      ".rr-pick:checked ~ .rr-disc, .rr-arm"
    );
    for (const piece of playing) {
      for (const animation of piece.getAnimations({ subtree: true })) {
        animation.currentTime = 0;
      }
    }
  };
  room.addEventListener("change", replay);
  new IntersectionObserver(([entry]) => {
    room.toggleAttribute("data-away", !entry?.isIntersecting);
  }).observe(room);
  const arrival = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting) {
        arrival.disconnect();
        replay();
      }
    },
    { threshold: 0.5 }
  );
  arrival.observe(room.querySelector(".rr-set") ?? room);
}
