import { afterFirstPaint, motionAllowed } from "@/shared/motion/motion.ts";
import { motor, play as cue } from "@/shared/sound/sound.ts";

import { readProgramme } from "./programme.ts";
import type { Programme } from "./programme.ts";
import { counter } from "./tape.ts";
import type { Reading, TapeSet } from "./vcr-tv.ts";

/**
 * The VCR's deck, for every visitor with JavaScript: the keys move between chapters (the counter
 * readings above each H2) and PLAY scrolls at reading speed, so the counter runs one second a
 * second; the display shows the counter and the transport's mode. The set itself (`vcr-tv.ts`)
 * warms up after first paint, only while motion is allowed.
 */

/**
 * The reading line, just under the masthead where a chapter key brings a counter reading (the
 * page's scroll padding): a chapter plays once its reading passes it, and the counter reads what
 * is at the line.
 */
const line = () =>
  Number(
    getComputedStyle(document.documentElement).scrollPaddingTop.replace(
      "px",
      ""
    )
  ) + 8;
const pageTop = (element: HTMLElement) =>
  element.getBoundingClientRect().top + scrollY;
const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
/** Scrolling faster than this (px/s) winds the tape: FF or REW. */
const WINDING = 1500;

const LABEL: Record<Reading["mode"], string> = {
  FF: "▶▶ FF",
  LOAD: "LOAD",
  PAUSE: "‖ PAUSE",
  PLAY: "▶ PLAY",
  REW: "◀◀ REW",
  STOP: "■ STOP",
};

const deck = (page: HTMLElement, doc: HTMLElement, programme: Programme) => {
  const marks = [...doc.querySelectorAll<HTMLElement>(".vcr-tc")];
  const end = page.querySelector<HTMLElement>("[data-tape-end]");
  const mode = page.querySelector<HTMLElement>("[data-mode]");
  const counts = page.querySelectorAll<HTMLElement>("[data-counter]");
  const title = page.querySelector<HTMLElement>("[data-chapter-title]");
  const playKeys = page.querySelectorAll<HTMLElement>('[data-key="play"]');
  const pressPlay = (on: boolean) => {
    for (const key of playKeys) {
      key.setAttribute("aria-pressed", String(on));
    }
  };
  const { runtime } = programme;
  /** Where the reading line is on the tape in seconds, and how many px a second pass there. */
  const position = (): { seconds: number; pace: number } => {
    // The tape's stops in page pixels and seconds: the body's start, each chapter, its end.
    const stops: [number, number][] = [
      [pageTop(doc), 0],
      ...marks.map((mark, index): [number, number] => [
        pageTop(mark),
        programme.chapters[index]?.start ?? 0,
      ]),
      [pageTop(doc) + doc.offsetHeight, runtime],
    ];
    const y = scrollY + line();
    let index = 1;
    while (index < stops.length - 1 && y >= (stops[index]?.[0] ?? 0)) {
      index += 1;
    }
    const [y0, s0] = stops[index - 1] ?? [0, 0];
    const [y1, s1] = stops[index] ?? [0, 0];
    return {
      pace: (y1 - y0) / Math.max(1, s1 - s0),
      seconds: s0 + (s1 - s0) * clamp01((y - y0) / Math.max(1, y1 - y0)),
    };
  };

  const chapter = () =>
    marks.filter((mark) => mark.getBoundingClientRect().top < line()).length -
    1;

  /* ── PLAY: the page scrolls at reading speed ─────────────────────────────── */
  let rolling = 0;
  let rolled = 0;
  let rollAt = 0;
  const stopRolling = () => {
    cancelAnimationFrame(rolling);
    rolling = 0;
    pressPlay(false);
  };
  const roll = (now: number) => {
    const dt = Math.min(0.1, (now - rollAt) / 1000);
    rollAt = now;
    rolled += dt * Math.min(80, Math.max(8, position().pace));
    const step = Math.floor(rolled);
    if (step > 0) {
      rolled -= step;
      scrollBy({ behavior: "instant", top: step });
    }
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) {
      stopRolling();
    } else {
      rolling = requestAnimationFrame(roll);
    }
  };
  const toggleRolling = () => {
    cue("key");
    if (rolling) {
      stopRolling();
      return;
    }
    rollAt = performance.now();
    rolled = 0;
    rolling = requestAnimationFrame(roll);
    pressPlay(true);
    motor(1);
  };
  // Any other hand on the page stops the tape.
  const interrupt = (event: Event) => {
    if (
      rolling &&
      !(
        event.target instanceof Element &&
        event.target.closest("[data-key='play']")
      )
    ) {
      stopRolling();
    }
  };
  for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) {
    addEventListener(type, interrupt, { passive: true });
  }

  /* ── The chapter keys ────────────────────────────────────────────────────── */
  const jump = (direction: number) => {
    stopRolling();
    cue("key");
    const at = line() + 6;
    const target =
      direction > 0
        ? [...marks, ...(end ? [end] : [])].find(
            (stop) => stop.getBoundingClientRect().top > at
          )
        : marks.filter((mark) => mark.getBoundingClientRect().top <= at).at(-2);
    const behavior = motionAllowed() ? "smooth" : "instant";
    if (target) {
      target.scrollIntoView({ behavior, block: "start" });
    } else if (direction < 0) {
      scrollTo({ behavior, top: 0 });
    }
  };
  const press = (event: Event) => {
    const { key } = (event.currentTarget as HTMLElement).dataset;
    if (key === "play") {
      toggleRolling();
    } else {
      jump(key === "prev" ? -1 : 1);
    }
  };
  for (const key of page.querySelectorAll<HTMLButtonElement>("[data-key]")) {
    key.hidden = false;
    key.addEventListener("click", press);
  }

  /* ── On phones, a bar keeps the keys once the set has scrolled away ──────── */
  const mini = page.querySelector<HTMLElement>("[data-mini]");
  const player = page.querySelector<HTMLElement>(".vcr-player");
  if (mini && player) {
    const narrow = matchMedia("(width < 62rem)");
    let away = false;
    let reading = false;
    const show = () => {
      mini.hidden = !(narrow.matches && away && reading);
    };
    new IntersectionObserver(([entry]) => {
      away = !entry?.isIntersecting;
      show();
    }).observe(player);
    new IntersectionObserver(([entry]) => {
      reading = entry?.isIntersecting ?? false;
      show();
    }).observe(doc);
    narrow.addEventListener("change", show);
  }

  /* ── The display, and the set ────────────────────────────────────────────── */
  let set: TapeSet | undefined;
  let frame = 0;
  let lastY = scrollY;
  let lastAt = performance.now();
  let speed = 0;

  const tick = (now: number) => {
    const dt = Math.max(0.001, (now - lastAt) / 1000);
    lastAt = now;
    speed += ((scrollY - lastY) / dt - speed) * 0.3;
    lastY = scrollY;
    const { seconds } = position();
    const winding = !rolling && Math.abs(speed) > WINDING;
    let state: Reading["mode"] = seconds >= runtime ? "STOP" : "PLAY";
    if (winding) {
      state = speed > 0 ? "FF" : "REW";
    }
    const reading: Reading = {
      chapter: chapter(),
      counter: counter(seconds),
      mode: state,
      track: winding
        ? Math.min(1, Math.max(0.3, (Math.abs(speed) - WINDING) / 2600))
        : 0,
    };
    if (mode) {
      mode.textContent = LABEL[state];
    }
    for (const count of counts) {
      count.textContent = reading.counter;
    }
    if (title) {
      title.textContent =
        programme.chapters[reading.chapter]?.title ?? programme.title;
    }
    set?.update(reading);
    // Keep reading while the tape winds down, so FF and REW settle back to PLAY.
    frame = Math.abs(speed) > 40 ? requestAnimationFrame(tick) : 0;
  };
  const schedule = () => {
    if (!frame) {
      frame = requestAnimationFrame(tick);
    }
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  schedule();

  let loading = false;
  const switchOn = async () => {
    if (set || loading || !motionAllowed()) {
      return;
    }
    loading = true;
    const tv = await import("./vcr-tv.ts");
    loading = false;
    if (!set && motionAllowed()) {
      set = tv.switchOn(page, programme);
      schedule();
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
};

const page = document.querySelector<HTMLElement>("[data-vcr]");
const doc = page?.querySelector<HTMLElement>("[data-tape-doc]");
const programme = readProgramme();
if (page && doc && programme) {
  deck(page, doc, programme);
}
