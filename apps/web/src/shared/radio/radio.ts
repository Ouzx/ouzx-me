import { licences, playlist } from "./playlist.ts";

/**
 * The masthead radio. Off until the visitor switches it on: the audio element and its file are
 * only made then. The tab's session remembers it (on or off, the song, how far in) so the music
 * carries on from page to page; a new visit starts with it off. A browser that blocks the resumed
 * play leaves it off, one click from on again. Until it has been played once on this browser its
 * dial breathes now and then (`data-fresh`), and on a first visit only a hint tag swings in after
 * a while and leaves again (`data-hint`); both are remembered in local storage.
 */
const KEY = "ouzx-radio";
const PLAYED = "ouzx-radio-played";
const HINTED = "ouzx-radio-hint";
const HINT_AFTER_MS = 8000;
const HINT_FOR_MS = 6000;

/** A flag in local storage, or `fallback` when storage is unavailable. */
const flag = (key: string, fallback: boolean) => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return fallback;
  }
};
const setFlag = (key: string) => {
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Without storage the hint and the breathing simply come back next time.
  }
};

interface Saved {
  readonly on: boolean;
  readonly index: number;
  readonly at: number;
}

const radio = document.querySelector<HTMLElement>("[data-radio]");
const power = radio?.querySelector<HTMLButtonElement>("[data-radio-power]");
const knob = radio?.querySelector<HTMLButtonElement>("[data-radio-next]");
const title = radio?.querySelector<HTMLAnchorElement>("[data-radio-title]");
const artist = radio?.querySelector<HTMLElement>("[data-radio-artist]");
const licence = radio?.querySelector<HTMLAnchorElement>("[data-radio-licence]");

if (radio && power && knob && title && artist && licence) {
  let audio: HTMLAudioElement | undefined;
  let index = 0;

  const hint = radio.querySelector<HTMLElement>("[data-radio-hint]");
  let hintTimer = 0;
  const unhint = () => {
    clearTimeout(hintTimer);
    delete radio.dataset.hint;
  };

  /** The set shows what the audio does: lamp, dial and credits while it plays. */
  const sync = () => {
    const on = audio !== undefined && !audio.paused;
    radio.toggleAttribute("data-on", on);
    power.setAttribute("aria-pressed", String(on));
    if (on) {
      unhint();
      if ("fresh" in radio.dataset) {
        delete radio.dataset.fresh;
        setFlag(PLAYED);
      }
    }
  };

  /** A play the browser refuses (no click on this page yet) leaves the set off. */
  const play = async () => {
    try {
      await audio?.play();
    } catch {
      sync();
    }
  };

  /** Turns the dial to a song (from `at` seconds) and credits it; `play` starts it. */
  const tune = (to: number, at = 0) => {
    index = (to + playlist.length) % playlist.length;
    const track = playlist[index];
    if (!track) {
      return;
    }
    title.textContent = track.title;
    title.href = track.source;
    artist.textContent = track.artist;
    licence.textContent = track.licence;
    licence.href = licences[track.licence];
    radio.style.setProperty(
      "--station",
      String(index / Math.max(1, playlist.length - 1))
    );
    if (!audio) {
      audio = new Audio();
      audio.addEventListener("play", sync);
      // At the end of a song the next one follows: no lamp flicker in between.
      audio.addEventListener("pause", () => {
        if (!audio?.ended) {
          sync();
        }
      });
      audio.addEventListener("ended", () => {
        tune(index + 1);
        void play();
      });
      audio.addEventListener("error", () => audio?.pause());
    }
    audio.src = at > 0 ? `${track.src}#t=${at}` : track.src;
  };

  power.addEventListener("click", () => {
    if (audio && !audio.paused) {
      audio.pause();
      return;
    }
    if (!audio) {
      tune(Math.floor(Math.random() * playlist.length));
    }
    void play();
  });
  knob.addEventListener("click", () => {
    tune(index + 1);
    void play();
  });

  addEventListener("pagehide", () => {
    if (!audio) {
      return;
    }
    const saved: Saved = { at: audio.currentTime, index, on: !audio.paused };
    try {
      sessionStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      // Without storage the radio is simply off on the next page.
    }
  });

  const resume = () => {
    let saved: Saved | null = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Saved | null;
    } catch {
      return;
    }
    if (saved?.on) {
      tune(saved.index, saved.at);
      void play();
    }
  };
  resume();

  // Never played here: the dial breathes. A first visit: the hint swings in once, a while later.
  if (!flag(PLAYED, true)) {
    radio.dataset.fresh = "";
    if (!flag(HINTED, true)) {
      // oxlint-disable-next-line react-doctor/no-unguarded-browser-global-at-module-scope -- a client script.
      hintTimer = window.setTimeout(() => {
        if ("on" in radio.dataset) {
          return;
        }
        setFlag(HINTED);
        radio.dataset.hint = "";
        hintTimer = window.setTimeout(unhint, HINT_FOR_MS);
      }, HINT_AFTER_MS);
    }
  }
  hint?.addEventListener("click", unhint);
  power.addEventListener("click", unhint);

  // Back from the page cache, the radio picks up from the page the visitor left.
  addEventListener("pageshow", (event) => {
    if (event.persisted) {
      resume();
    }
  });
}
