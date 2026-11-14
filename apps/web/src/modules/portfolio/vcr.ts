import { afterFirstPaint, motionAllowed } from "@/shared/motion/motion.ts";
import { onPage } from "@/shared/router/page.ts";

import { readProgramme } from "./programme.ts";
import type { Programme } from "./programme.ts";
import { counter } from "./tape.ts";
import type { Reading, TapeSet } from "./vcr-tv.ts";

/**
 * The VCR's deck, for every visitor with JavaScript. The tape plays from the moment the page opens
 * (while motion is allowed): the counter runs a second a second and the set plays the chapter the
 * tape is in. PLAY stops the tape and plays it on from where it stopped (`aria-pressed`). The
 * chapter keys (and the channel dial) wind it to the chapter before or after the one playing and
 * bring that chapter into view. The tape keeps its own time: reading and scrolling leave it be. The
 * set itself (`vcr-tv.ts`) warms up after first paint, only while motion is allowed.
 */

const LABEL = { PLAY: "▶ PLAY", STOP: "■ STOP" } as const;
/** Further into a chapter than this (seconds), the previous key winds back to its start. */
const REWIND = 3;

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
  const { chapters, runtime } = programme;
  /** The chapter the tape is in at `seconds`; -1 before the first (the title card). */
  const chapterAt = (seconds: number) =>
    chapters.filter((chapter) => chapter.start <= seconds).length - 1;

  /* ── The tape ────────────────────────────────────────────────────────────── */
  let at = 0;
  let playing = false;
  let frame = 0;
  let last = 0;
  let set: TapeSet | undefined;

  const play = (on: boolean) => {
    playing = on && at < runtime;
    for (const key of playKeys) {
      key.setAttribute("aria-pressed", String(playing));
    }
  };

  const show = () => {
    const state = playing ? "PLAY" : "STOP";
    const chapter = chapterAt(at);
    const reading: Reading = {
      chapter,
      counter: counter(at),
      mode: state,
    };
    if (mode) {
      mode.textContent = LABEL[state];
    }
    for (const count of counts) {
      count.textContent = reading.counter;
    }
    if (title) {
      title.textContent = chapters[chapter]?.title ?? programme.title;
    }
    set?.update(reading);
  };
  const tick = (now: number) => {
    frame = 0;
    if (playing) {
      // A frame's time can precede the moment the tape started: never run it backwards.
      at = Math.min(
        runtime,
        at + Math.min(0.25, Math.max(0, (now - last) / 1000))
      );
    }
    last = now;
    if (at >= runtime && playing) {
      play(false);
    }
    show();
    if (playing) {
      frame = requestAnimationFrame(tick);
    }
  };
  const schedule = () => {
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };

  /* ── The chapter keys: wind the tape, and bring its place into view ────────── */
  const wind = (direction: number) => {
    const current = chapterAt(at);
    const start = chapters[current]?.start ?? 0;
    const target =
      direction < 0 && at - start > REWIND ? current : current + direction;
    const behavior = motionAllowed() ? "smooth" : "instant";
    if (target >= chapters.length) {
      at = runtime;
      play(false);
      schedule();
      end?.scrollIntoView({ behavior, block: "start" });
      return;
    }
    const mark = target < 0 ? undefined : marks[target];
    at = target < 0 ? 0 : (chapters[target]?.start ?? 0);
    if (mark) {
      mark.scrollIntoView({ behavior, block: "start" });
    } else {
      scrollTo({ behavior, top: 0 });
    }
    schedule();
  };

  /* ── On phones, a bar keeps the keys once the set has scrolled away ──────── */
  const mini = page.querySelector<HTMLElement>("[data-mini]");
  const player = page.querySelector<HTMLElement>(".vcr-player");
  if (mini && player) {
    const narrow = matchMedia("(width < 62rem)");
    let away = false;
    let inDoc = false;
    const showMini = () => {
      mini.hidden = !(narrow.matches && away && inDoc);
    };
    const awayWatch = new IntersectionObserver(([entry]) => {
      away = !entry?.isIntersecting;
      showMini();
    });
    awayWatch.observe(player);
    const docWatch = new IntersectionObserver(([entry]) => {
      inDoc = entry?.isIntersecting ?? false;
      showMini();
    });
    docWatch.observe(doc);
    narrow.addEventListener("change", showMini);
    undo.push(
      () => awayWatch.disconnect(),
      () => docWatch.disconnect(),
      () => narrow.removeEventListener("change", showMini)
    );
  }

  const press = (event: Event) => {
    const { key } = (event.currentTarget as HTMLElement).dataset;
    if (key === "play") {
      if (at >= runtime) {
        at = 0;
      }
      play(!playing);
      schedule();
    } else {
      wind(key === "prev" ? -1 : 1);
    }
  };
  for (const key of page.querySelectorAll<HTMLButtonElement>("[data-key]")) {
    key.hidden = false;
    key.addEventListener("click", press);
  }
  play(motionAllowed());
  schedule();

  /* ── The set ─────────────────────────────────────────────────────────────── */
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
      show();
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
