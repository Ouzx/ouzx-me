import { afterFirstPaint, motionAllowed } from "@/shared/motion/motion.ts";
import { onPage } from "@/shared/router/page.ts";

import type { LiveSet } from "./room-tv.ts";

/**
 * The room at rest: the clock shows the visitor's time, and the television is a slider of
 * programmes every visitor can turn: the set's keys, the arrow keys while it has focus, a swipe or
 * a drag across the screen. The dial, the lamps under the screen and the words under the title
 * follow the programme. While motion is allowed the set moves on by itself, round and round: the
 * live picture (`room-tv.ts`, after first paint) plays each programme and the next follows a few
 * seconds after it comes to rest. It holds while the pointer is on the screen, while the set has
 * keyboard focus and while the room is out of view, and carries on a while after the visitor last
 * drove it. Only the visitor's own changes are announced. Turning the aerial tunes the set to the
 * station's test card, through a moment of snow while motion is allowed; turning it again, the next
 * programme or a while brings the programmes back.
 */
/** The channel dial's angle for channel `n` (2 to 13 across 270°). */
const dial = (n: number) => -135 + (n - 2) * (270 / 11);
/** Arrow keys step through the programmes; Home and End go to the first and the last. */
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
/** How long a programme that came to rest stays on before the next (ms). */
const DWELL = 3000;
/** How long the set leaves the controls to the visitor after they last drove it. */
const RESUME = 7000;
/** Without the live picture (before it arrives), how long a still stays on. */
const STILL = 6500;
/** How long the test card stays on, and the snow before it. */
const CARD = 9000;
const SNOW = 480;

onPage(() => {
  const room = document.querySelector<HTMLElement>("[data-room]");
  const list = room?.querySelector<HTMLElement>("[data-slides]");
  if (!(room && list)) {
    return;
  }
  /** False once the page has left: late timers and imports find nothing to do. */
  let alive = true;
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

  const slides = [...list.children] as HTMLElement[];
  const keys = room.querySelector<HTMLElement>("[data-keys]");
  const lamps = [...(room.querySelector("[data-lamps]")?.children ?? [])];
  const status = room.querySelector<HTMLElement>("[data-now]");
  const title = status?.querySelector("b");
  const count = room.querySelector<HTMLElement>("[data-count]");
  const badge = room.querySelector<HTMLElement>("[data-channel-number]");
  const knob = room.querySelector<SVGGElement>("[data-tv-body] .tv-knob");
  const screen = room.querySelector<HTMLElement>("[data-tv]");
  const card = room.querySelector<HTMLElement>("[data-testcard]");
  const snow = room.querySelector<HTMLElement>("[data-snow]");
  const aerial = room.querySelector<HTMLButtonElement>("[data-aerial]");
  let current = 0;
  /** The test card is on, over the programmes. */
  let carded = false;
  let cardTimer: ReturnType<typeof setTimeout> | undefined;
  let snowTimer: ReturnType<typeof setTimeout> | undefined;
  let hovered = false;
  let focused = false;
  let inView = true;
  /** When the visitor last drove the set, and when the programme on now came on. */
  let drove = Number.NEGATIVE_INFINITY;
  let since = performance.now();
  /** The live picture has played the programme on now through. */
  let resting = false;
  let heading: number | undefined;
  let dwell: ReturnType<typeof setTimeout> | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;
  let ticking: ReturnType<typeof setInterval> | undefined;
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
    // Another programme comes on over the test card.
    if (changed && carded) {
      carded = false;
      clearTimeout(cardTimer);
      if (card) {
        card.hidden = true;
      }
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
    if (changed) {
      since = performance.now();
      resting = false;
      if (set && slide) {
        set.tune(current, slide);
      }
    }
  };

  /** One programme on or back, round the dial; the next one slides in while motion is allowed. */
  const step = (by: number) => {
    const to = current + by;
    show(
      to,
      motionAllowed() && to >= 0 && to < slides.length ? "smooth" : "auto"
    );
  };

  /**
   * Moves on by itself: a while after the live programme comes to rest (or, before the live
   * picture, after a still has been on a while), never sooner than a while after the visitor last
   * drove the set, and not while the pointer is on the screen, the set has keyboard focus, the
   * room is out of view or the tab is hidden.
   */
  const wait = () => {
    clearTimeout(dwell);
    if (
      slides.length < 2 ||
      !motionAllowed() ||
      hovered ||
      focused ||
      carded ||
      !inView ||
      document.hidden ||
      (set && !resting)
    ) {
      return;
    }
    const now = performance.now();
    const ready = set ? now + DWELL : Math.max(since + STILL, now + DWELL);
    dwell = setTimeout(
      () => {
        // The set's own changes are not announced; the visitor's are.
        status?.removeAttribute("aria-live");
        step(1);
        wait();
      },
      Math.max(ready, drove + RESUME) - now
    );
  };

  /** The test card on or off: the words under the title say what is on. */
  const showCard = (on: boolean) => {
    carded = on && Boolean(card);
    if (card) {
      card.hidden = !carded;
    }
    if (title) {
      title.textContent =
        (carded ? card?.dataset.label : slides[current]?.dataset.label) ?? "";
    }
    if (count) {
      count.hidden = carded || slides.length < 2;
    }
    wait();
  };

  /**
   * Turning the aerial: a moment of snow (while motion is allowed), then the card or the
   * programmes again; the card goes by itself after a while.
   */
  const tune = (on: boolean) => {
    clearTimeout(snowTimer);
    clearTimeout(cardTimer);
    const done = () => {
      showCard(on);
      if (carded) {
        cardTimer = setTimeout(() => tune(false), CARD);
      }
    };
    if (!(snow && motionAllowed())) {
      done();
      return;
    }
    snow.hidden = false;
    room.dataset.tuning = "";
    snowTimer = setTimeout(() => {
      snow.hidden = true;
      delete room.dataset.tuning;
      done();
    }, SNOW);
  };

  /** The visitor drives: the set leaves the controls to them for a while. */
  const take = () => {
    drove = performance.now();
    status?.setAttribute("aria-live", "polite");
    wait();
  };

  aerial?.addEventListener("click", () => {
    take();
    tune(!carded);
  });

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
  // Keyboard focus on the set holds it; a click's focus does not.
  const focusIn = (event: FocusEvent) => {
    focused = (event.target as Element).matches(":focus-visible");
    wait();
  };
  const focusOut = (event: FocusEvent) => {
    const to = event.relatedTarget as Node | null;
    if (!(to && (list.contains(to) || keys?.contains(to)))) {
      focused = false;
      wait();
    }
  };
  for (const part of [list, keys]) {
    part?.addEventListener("keydown", press);
    part?.addEventListener("focusin", focusIn);
    part?.addEventListener("focusout", focusOut);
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
    take();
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
    wait();
  });
  screen?.addEventListener("pointerleave", () => {
    hovered = false;
    wait();
  });
  document.addEventListener("visibilitychange", wait);

  // The clock ticks, and the set moves on, only while the room is on screen.
  const watch = new IntersectionObserver(([entry]) => {
    clearInterval(ticking);
    inView = entry?.isIntersecting ?? true;
    if (inView && motionAllowed()) {
      ticking = setInterval(setClock, 1000);
    }
    wait();
  });
  watch.observe(room);

  if (slides.length > 1) {
    for (const part of [keys, count, lamps[0]?.parentElement]) {
      if (part instanceof HTMLElement) {
        part.hidden = false;
      }
    }
  }
  if (aerial) {
    aerial.hidden = false;
  }
  show(onScreen());
  wait();

  let loading = false;
  const switchOn = async () => {
    if (set || loading || !motionAllowed()) {
      return;
    }
    loading = true;
    const tv = await import("./room-tv.ts");
    loading = false;
    if (alive && !set && motionAllowed()) {
      set = tv.switchOn(room, () => {
        resting = true;
        wait();
      });
      const slide = slides[current];
      if (set && slide) {
        resting = false;
        set.tune(current, slide);
      }
      wait();
    }
  };
  afterFirstPaint(() => {
    if (alive) {
      void switchOn();
    }
  });
  const motion = () => {
    if (motionAllowed()) {
      void switchOn();
    } else {
      set?.stop();
      set = undefined;
    }
    wait();
  };
  document.addEventListener("motionchange", motion);

  return () => {
    alive = false;
    clearTimeout(dwell);
    clearTimeout(settle);
    clearTimeout(cardTimer);
    clearTimeout(snowTimer);
    clearInterval(ticking);
    watch.disconnect();
    document.removeEventListener("visibilitychange", wait);
    document.removeEventListener("motionchange", motion);
    set?.stop();
    set = undefined;
  };
});
