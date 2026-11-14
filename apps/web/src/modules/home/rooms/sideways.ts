import { motionAllowed } from "@/shared/motion/motion.ts";
import { onPage } from "@/shared/router/page.ts";

/*
 * The rooms' shelves scroll sideways on their own (touch, a trackpad, Shift and the wheel, the
 * keyboard as focus moves from tape to tape). The keys page through them for everyone else: a key
 * moves its shelf by most of a screen and the shelf snaps to the nearest piece. The keys show only
 * while the shelf is longer than the room; the end a shelf has reached greys its key out
 * (`aria-disabled`, so the key keeps its focus). The shelf's `data-at` ("start", "end" or both)
 * tells the stylesheet which edges have nothing more behind them.
 */
onPage(() => {
  const shelves = [
    ...document.querySelectorAll<HTMLElement>("[data-sideways]"),
  ];
  if (shelves.length === 0) {
    return;
  }
  const sized: ResizeObserver[] = [];
  const frames = new Map<HTMLElement, number>();
  for (const shelf of shelves) {
    const keys = [
      ...document.querySelectorAll<HTMLButtonElement>(
        `[data-step][aria-controls="${shelf.id}"]`
      ),
    ];
    const group = keys[0]?.parentElement;
    const update = () => {
      const end = shelf.scrollWidth - shelf.clientWidth;
      const x = shelf.scrollLeft;
      const atStart = x < 2;
      const atEnd = x > end - 2;
      shelf.dataset.at = [atStart && "start", atEnd && "end"]
        .filter(Boolean)
        .join(" ");
      if (group) {
        group.hidden = end < 2;
      }
      for (const key of keys) {
        key.ariaDisabled = String(
          Number(key.dataset.step) < 0 ? atStart : atEnd
        );
      }
    };
    for (const key of keys) {
      key.addEventListener("click", () => {
        if (key.ariaDisabled !== "true") {
          shelf.scrollBy({
            behavior: motionAllowed() ? "smooth" : "instant",
            left: Number(key.dataset.step) * shelf.clientWidth * 0.75,
          });
        }
      });
    }
    shelf.addEventListener(
      "scroll",
      () => {
        cancelAnimationFrame(frames.get(shelf) ?? 0);
        frames.set(shelf, requestAnimationFrame(update));
      },
      { passive: true }
    );
    const observer = new ResizeObserver(update);
    observer.observe(shelf);
    sized.push(observer);
  }
  return () => {
    for (const observer of sized) {
      observer.disconnect();
    }
    for (const frame of frames.values()) {
      cancelAnimationFrame(frame);
    }
  };
});
