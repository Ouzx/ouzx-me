import { afterFirstPaint, motionAllowed } from "@/shared/motion/motion.ts";

/**
 * The room at rest: the clock shows the visitor's time. The set's motion (the television) arrives
 * after first paint from `room-tv.ts`, only while motion is allowed, and stops when the visitor
 * switches the set off.
 */
const room = document.querySelector<HTMLElement>("[data-room]");

if (room) {
  const hands = [...room.querySelectorAll<SVGElement>("[data-hand]")];
  const setClock = () => {
    const now = new Date();
    const seconds = now.getSeconds();
    const minutes = now.getMinutes() + seconds / 60;
    const angles: Record<string, number> = {
      h: ((now.getHours() % 12) + minutes / 60) * 30,
      m: minutes * 6,
      s: seconds * 6,
    };
    for (const hand of hands) {
      hand.setAttribute(
        "transform",
        `rotate(${angles[hand.dataset.hand ?? "s"]})`
      );
    }
  };
  setClock();
  let ticking: ReturnType<typeof setInterval> | undefined;
  new IntersectionObserver(([entry]) => {
    clearInterval(ticking);
    if (entry?.isIntersecting && motionAllowed()) {
      ticking = setInterval(setClock, 1000);
    }
  }).observe(room);

  let set: { stop: () => void } | undefined;
  let loading = false;
  const switchOn = async () => {
    if (set || loading || !motionAllowed()) {
      return;
    }
    loading = true;
    const tv = await import("./room-tv.ts");
    loading = false;
    if (!set && motionAllowed()) {
      set = tv.switchOn(room);
    }
  };
  afterFirstPaint(() => {
    void switchOn();
  });
  document.addEventListener("motionchange", () => {
    if (motionAllowed()) {
      void switchOn();
    } else {
      set?.stop();
      set = undefined;
    }
  });
}
