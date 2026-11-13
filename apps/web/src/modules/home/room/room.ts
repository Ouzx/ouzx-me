import { afterFirstPaint, motionAllowed } from "@/shared/motion/motion.ts";

import type { LiveSet } from "./room-tv.ts";

/**
 * The room at rest: the clock shows the visitor's time, and the television is a slider of
 * programmes every visitor can turn: the set's keys, the arrow keys while it has focus, a swipe or
 * a drag across the screen. The dial, the lamps under the screen and the words under the title
 * follow the programme. After first paint, while motion is allowed, the live picture arrives
 * (`room-tv.ts`) and moves on by itself until the visitor takes the controls, then never again.
 */
const room = document.querySelector<HTMLElement>("[data-room]");
const list = room?.querySelector<HTMLElement>("[data-slides]");

/** The channel dial's angle for channel `n` (2 to 13 across 270°). */
const dial = (n: number) => -135 + (n - 2) * (270 / 11);
/** Arrow keys step through the programmes; Home and End go to the first and the last. */
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

if (room && list) {
  const hands = [...room.querySelectorAll<SVGElement>("[data-hand]")];
  const setClock = () => {
    const time = new Date();
    const seconds = time.getSeconds();
    const minutes = time.getMinutes() + seconds / 60;
    const angles: Record<string, number> = {
      h: ((time.getHours() % 12) + minutes / 60) * 30,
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

  const slides = [...list.children] as HTMLElement[];
  const keys = room.querySelector<HTMLElement>("[data-keys]");
  const lamps = [...(room.querySelector("[data-lamps]")?.children ?? [])];
  const status = room.querySelector<HTMLElement>("[data-now]");
  const title = status?.querySelector("b");
  const count = room.querySelector<HTMLElement>("[data-count]");
  const badge = room.querySelector<HTMLElement>("[data-channel-number]");
  const knob = room.querySelector<SVGGElement>("[data-tv-body] .tv-knob");
  const screen = room.querySelector<HTMLElement>("[data-tv]");
  let current = 0;
  let taken = false;
  let hovered = false;
  let resting = false;
  let heading: number | undefined;
  let dwell: ReturnType<typeof setTimeout> | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;
  let drag: { id: number; left: number; moved: boolean; x: number } | undefined;
  let dragged = false;
  let set: LiveSet | undefined;

  /** The programme the list is scrolled to. */
  const onScreen = () =>
    Math.round(list.scrollLeft / Math.max(1, list.clientWidth));

  /** Puts programme `index` on: the slider, the lamps, the dial and the words follow. */
  const show = (index: number, behavior: ScrollBehavior = "auto") => {
    const next = (index + slides.length) % slides.length;
    const changed = next !== current;
    current = next;
    for (const [at, slide] of slides.entries()) {
      slide.inert = at !== current;
    }
    for (const [at, lamp] of lamps.entries()) {
      lamp.toggleAttribute("data-on", at === current);
    }
    knob?.style.setProperty("transform", `rotate(${dial(current + 2)}deg)`);
    if (badge) {
      badge.textContent = String(current + 2);
    }
    if (title) {
      title.textContent = slides[current]?.dataset.label ?? "";
    }
    if (count) {
      count.textContent = `${current + 1}/${slides.length}`;
    }
    const left = current * list.clientWidth;
    if (Math.abs(list.scrollLeft - left) > 1) {
      heading = current;
      list.scrollTo({ behavior, left });
    }
    const slide = slides[current];
    if (changed && set && slide) {
      resting = false;
      clearTimeout(dwell);
      set.tune(current, slide);
    }
  };

  /** The visitor took the controls: the set never moves on by itself again. */
  const take = () => {
    taken = true;
    clearTimeout(dwell);
    status?.setAttribute("aria-live", "polite");
  };

  /** One programme on or back, round the dial; the next one slides in while motion is allowed. */
  const step = (by: number) => {
    const to = current + by;
    show(
      to,
      motionAllowed() && to >= 0 && to < slides.length ? "smooth" : "auto"
    );
  };

  /** While the live picture plays on its own, it moves on a while after each programme rests. */
  const wait = () => {
    clearTimeout(dwell);
    if (set && resting && !taken && !hovered) {
      dwell = setTimeout(() => step(1), 3000);
    }
  };

  keys?.addEventListener("click", (event) => {
    const key = (event.target as Element).closest<HTMLElement>("[data-step]");
    if (key) {
      take();
      step(Number(key.dataset.step));
    }
  });
  const press = (event: KeyboardEvent) => {
    const by = STEPS[event.key];
    const ends: Record<string, number> = { End: slides.length - 1, Home: 0 };
    const to = ends[event.key];
    if (by === undefined && to === undefined) {
      return;
    }
    event.preventDefault();
    take();
    if (by === undefined) {
      show(to ?? 0);
    } else {
      step(by);
    }
  };
  for (const part of [list, keys]) {
    part?.addEventListener("keydown", press);
    part?.addEventListener("focusin", take);
  }

  // A swipe (or a trackpad) scrolls the list itself; when it settles, that programme is on.
  list.addEventListener(
    "scroll",
    () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        if (drag) {
          return;
        }
        delete list.dataset.dragging;
        const index = onScreen();
        const ours = heading === index;
        heading = undefined;
        if (!ours && index !== current) {
          take();
          show(index);
        }
      }, 110);
    },
    { passive: true }
  );

  // A mouse drags the picture across; let go past an eighth of the screen for the next one.
  list.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button === 0) {
      drag = {
        id: event.pointerId,
        left: list.scrollLeft,
        moved: false,
        x: event.clientX,
      };
    }
  });
  list.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) {
      return;
    }
    if (event.buttons % 2 === 0) {
      drag = undefined;
      return;
    }
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
      list.setPointerCapture(event.pointerId);
      list.dataset.dragging = "";
      take();
    }
    if (drag.moved) {
      list.scrollLeft = drag.left - dx;
    }
  });
  const release = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId) {
      return;
    }
    const { moved, x } = drag;
    drag = undefined;
    if (!moved) {
      return;
    }
    dragged = true;
    setTimeout(() => {
      dragged = false;
    }, 0);
    const dx = event.clientX - x;
    const by = Math.abs(dx) > list.clientWidth / 8 ? -Math.sign(dx) : 0;
    show(
      Math.min(slides.length - 1, Math.max(0, current + by)),
      motionAllowed() ? "smooth" : "auto"
    );
    if (heading === undefined) {
      delete list.dataset.dragging;
    }
  };
  list.addEventListener("pointerup", release);
  list.addEventListener("pointercancel", release);
  list.addEventListener(
    "click",
    (event) => {
      if (dragged) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
    true
  );

  screen?.addEventListener("pointerenter", () => {
    hovered = true;
    clearTimeout(dwell);
  });
  screen?.addEventListener("pointerleave", () => {
    hovered = false;
    wait();
  });

  if (slides.length > 1) {
    for (const part of [keys, count, lamps[0]?.parentElement]) {
      if (part instanceof HTMLElement) {
        part.hidden = false;
      }
    }
  }
  show(onScreen());

  let loading = false;
  const switchOn = async () => {
    if (set || loading || !motionAllowed()) {
      return;
    }
    loading = true;
    const tv = await import("./room-tv.ts");
    loading = false;
    if (!set && motionAllowed()) {
      set = tv.switchOn(room, () => {
        resting = true;
        wait();
      });
      const slide = slides[current];
      if (set && slide) {
        set.tune(current, slide);
      }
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
      clearTimeout(dwell);
    }
  });
}
