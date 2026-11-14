import { afterFirstPaint, motionAllowed } from "@/shared/motion/motion.ts";
import { onPage } from "@/shared/router/page.ts";

import { readProgramme } from "./programme.ts";
import type { Programme } from "./programme.ts";
import { counter } from "./tape.ts";
import type { Reading, TapeSet } from "./vcr-tv.ts";

/**
 * The VCR's deck, for every visitor with JavaScript. The tape plays from the moment the page opens
 * (while motion is allowed): the counter runs a second a second and the set plays the chapter the
 * tape is in. PLAY pauses and plays it again. Scrolling into another chapter, or the chapter keys,
 * move the tape there; scrolling fast winds it (FF, REW). A paused tape follows the reading. The
 * set itself (`vcr-tv.ts`) warms up after first paint, only while motion is allowed.
 */

/**
 * The reading line, just under the masthead where a chapter key brings a counter reading (the
 * page's scroll padding): a chapter is being read once its reading passes it.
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

const deck = (
  page: HTMLElement,
  doc: HTMLElement,
  programme: Programme
): (() => void) => {
  /** False once the page has left: late timers and imports find nothing to do. */
  let alive = true;
  /** What the deck added to the page outside its own elements, undone when the page leaves. */
  const undo: (() => void)[] = [];
  const marks = [...doc.querySelectorAll<HTMLElement>(".vcr-tc")];
  const end = page.querySelector<HTMLElement>("[data-tape-end]");
  const mode = page.querySelector<HTMLElement>("[data-mode]");
  const counts = page.querySelectorAll<HTMLElement>("[data-counter]");
  const title = page.querySelector<HTMLElement>("[data-chapter-title]");
  const playKeys = page.querySelectorAll<HTMLElement>('[data-key="play"]');
  const { runtime } = programme;
  /** Where the reading line is on the tape, in seconds. */
  const reading = (): number => {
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
    return s0 + (s1 - s0) * clamp01((y - y0) / Math.max(1, y1 - y0));
  };
  /** The chapter under the reading line; -1 before the first. */
  const readingChapter = () =>
    marks.filter((mark) => mark.getBoundingClientRect().top < line()).length -
    1;
  /** The chapter the tape is in at `seconds`; -1 before the first (the title card). */
  const chapterAt = (seconds: number) =>
    programme.chapters.filter((chapter) => chapter.start < seconds).length - 1;

  /* ── The tape ────────────────────────────────────────────────────────────── */
  let at = reading();
  let seen = readingChapter();
  let playing = false;
  const play = (on: boolean) => {
    playing = on && at < runtime;
    for (const key of playKeys) {
      key.setAttribute("aria-pressed", String(playing));
    }
  };

  /* ── The chapter keys ────────────────────────────────────────────────────── */
  const jump = (direction: number) => {
    const y = line() + 6;
    const target =
      direction > 0
        ? [...marks, ...(end ? [end] : [])].find(
            (stop) => stop.getBoundingClientRect().top > y
          )
        : marks.filter((mark) => mark.getBoundingClientRect().top <= y).at(-2);
    const behavior = motionAllowed() ? "smooth" : "instant";
    if (target) {
      target.scrollIntoView({ behavior, block: "start" });
    } else if (direction < 0) {
      scrollTo({ behavior, top: 0 });
    }
  };

  /* ── On phones, a bar keeps the keys once the set has scrolled away ──────── */
  const mini = page.querySelector<HTMLElement>("[data-mini]");
  const player = page.querySelector<HTMLElement>(".vcr-player");
  if (mini && player) {
    const narrow = matchMedia("(width < 62rem)");
    let away = false;
    let inDoc = false;
    const show = () => {
      mini.hidden = !(narrow.matches && away && inDoc);
    };
    const awayWatch = new IntersectionObserver(([entry]) => {
      away = !entry?.isIntersecting;
      show();
    });
    awayWatch.observe(player);
    const docWatch = new IntersectionObserver(([entry]) => {
      inDoc = entry?.isIntersecting ?? false;
      show();
    });
    docWatch.observe(doc);
    narrow.addEventListener("change", show);
    undo.push(
      () => awayWatch.disconnect(),
      () => docWatch.disconnect(),
      () => narrow.removeEventListener("change", show)
    );
  }

  /* ── The display, and the set ────────────────────────────────────────────── */
  let set: TapeSet | undefined;
  let frame = 0;
  let lastY = scrollY;
  let lastAt = performance.now();
  let speed = 0;

  /** Plays the tape on by `dt` seconds; a reader who scrolled into another chapter takes it along. */
  const advance = (dt: number, winding: boolean, moved: boolean) => {
    if (playing) {
      at = Math.min(runtime, at + Math.min(dt, 0.25));
    }
    if (moved) {
      // The tape keeps its own time inside a chapter; it follows the reader into another one.
      const current = readingChapter();
      if (!playing || winding || current !== seen) {
        at = reading();
      }
      seen = current;
    }
    if (at >= runtime && playing) {
      play(false);
    }
  };
  const transport = (winding: boolean): Reading["mode"] => {
    if (winding) {
      return speed > 0 ? "FF" : "REW";
    }
    if (playing) {
      return "PLAY";
    }
    return at > 0 && at < runtime ? "PAUSE" : "STOP";
  };

  const tick = (now: number) => {
    frame = 0;
    const dt = Math.max(0.001, (now - lastAt) / 1000);
    lastAt = now;
    speed += ((scrollY - lastY) / dt - speed) * 0.3;
    const moved = scrollY !== lastY;
    lastY = scrollY;
    const winding = Math.abs(speed) > WINDING;
    advance(dt, winding, moved);
    const state = transport(winding);
    const chapter = chapterAt(at);
    const shown: Reading = {
      chapter,
      counter: counter(at),
      mode: state,
      track: winding
        ? Math.min(1, Math.max(0.3, (Math.abs(speed) - WINDING) / 2600))
        : 0,
    };
    if (mode) {
      mode.textContent = LABEL[state];
    }
    for (const count of counts) {
      count.textContent = shown.counter;
    }
    if (title) {
      title.textContent = programme.chapters[chapter]?.title ?? programme.title;
    }
    set?.update(shown);
    // Keep going while the tape plays, and while it winds down so FF and REW settle.
    if (playing || Math.abs(speed) > 40) {
      frame = requestAnimationFrame(tick);
    }
  };
  const schedule = () => {
    if (!frame) {
      lastAt = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);

  const press = (event: Event) => {
    const { key } = (event.currentTarget as HTMLElement).dataset;
    if (key === "play") {
      if (at >= runtime) {
        at = 0;
      }
      play(!playing);
      schedule();
    } else {
      jump(key === "prev" ? -1 : 1);
    }
  };
  for (const key of page.querySelectorAll<HTMLButtonElement>("[data-key]")) {
    key.hidden = false;
    key.addEventListener("click", press);
  }
  play(motionAllowed());
  schedule();

  let loading = false;
  const switchOn = async () => {
    if (set || loading || !motionAllowed()) {
      return;
    }
    loading = true;
    const tv = await import("./vcr-tv.ts");
    loading = false;
    if (alive && !set && motionAllowed()) {
      set = tv.switchOn(page, programme);
      schedule();
    }
  };
  afterFirstPaint(() => {
    if (alive) {
      void switchOn();
    }
  });
  // The set's power key: switching it off stops the tape and the picture; on, they play again.
  const motion = () => {
    play(motionAllowed());
    schedule();
    if (motionAllowed()) {
      void switchOn();
    } else {
      set?.stop();
      set = undefined;
    }
  };
  document.addEventListener("motionchange", motion);

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    frame = 0;
    removeEventListener("scroll", schedule);
    removeEventListener("resize", schedule);
    document.removeEventListener("motionchange", motion);
    for (const step of undo) {
      step();
    }
    set?.stop();
    set = undefined;
  };
};

onPage(() => {
  const page = document.querySelector<HTMLElement>("[data-vcr]");
  const doc = page?.querySelector<HTMLElement>("[data-tape-doc]");
  const programme = readProgramme();
  return page && doc && programme ? deck(page, doc, programme) : undefined;
});
