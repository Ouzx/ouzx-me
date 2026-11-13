import { motionAllowed } from "@/shared/motion/motion.ts";
import { chime, click, radio, radioStop } from "@/shared/sound/sound.ts";

/**
 * The radio's tuning: the needle across the scale (drag, arrow keys, the tune buttons or a station
 * name), the band keys, the tuning eye closing on a station, and static between stations when
 * sound is on. A station's frequency is the centre of its column on the scale.
 */
interface Station {
  readonly link: HTMLAnchorElement;
  readonly f: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const tuneRadio = (root: HTMLElement) => {
  const glass = root.querySelector<HTMLElement>("[data-glass]");
  const needle = root.querySelector<HTMLElement>("[data-needle]");
  const controls = root.querySelector<HTMLElement>("[data-controls]");
  const eye = root.querySelector<HTMLElement>("[data-eye]");
  const name = root.querySelector<HTMLElement>("[data-readout-name]");
  const desc = root.querySelector<HTMLElement>("[data-readout-desc]");
  const visit = root.querySelector<HTMLAnchorElement>("[data-readout-visit]");
  if (!(glass && needle && controls && name && desc && visit)) {
    return;
  }
  const words = root.dataset;
  const stations = (band: string): Station[] => {
    const links = [
      ...root.querySelectorAll<HTMLAnchorElement>(
        `[data-band="${band}"] .radio-station`
      ),
    ];
    return links.map((link, index) => ({
      f: (index + 0.5) / links.length,
      link,
    }));
  };
  const keys = [...root.querySelectorAll<HTMLButtonElement>("[data-band-key]")];
  let band = "live";
  let f = stations(band)[0]?.f ?? 0.5;
  let target: number | undefined;
  let locked: HTMLAnchorElement | undefined;
  let heard = false;

  /** The station nearest the needle on the selected band, and how far it is. */
  const nearest = (): [Station | undefined, number] => {
    let found: Station | undefined;
    let distance = 1;
    for (const station of stations(band)) {
      const d = Math.abs(station.f - f);
      if (d < distance) {
        distance = d;
        found = station;
      }
    }
    return [found, distance];
  };

  /** The readout under the radio: the station's name and its link, or static. */
  const announce = (lock: HTMLAnchorElement | undefined) => {
    if (!lock) {
      name.textContent = words.sayBetween ?? "";
      desc.textContent = words.sayStatic ?? "";
      visit.hidden = true;
      return;
    }
    const here = lock.dataset.here !== undefined;
    name.textContent = lock.textContent?.trim() ?? "";
    desc.textContent = lock.dataset.desc ?? "";
    visit.href = lock.href;
    visit.hidden = false;
    visit.textContent = (here ? words.sayBack : words.sayVisit) ?? "";
    visit.target = here ? "" : "_blank";
    visit.rel = here ? "" : "noopener";
  };

  const render = () => {
    const [station, distance] = nearest();
    const lock = distance < 0.022 ? station?.link : undefined;
    const detune = clamp(distance / 0.1);
    needle.style.left = `${4 + f * 92}%`;
    needle.setAttribute("aria-valuenow", Math.round(f * 100).toString());
    needle.setAttribute(
      "aria-valuetext",
      lock?.textContent?.trim() ?? words.sayBetween ?? ""
    );
    eye?.style.setProperty("--eye", `${(6 + detune * 74).toFixed(1)}deg`);
    for (const each of root.querySelectorAll(".radio-station")) {
      each.toggleAttribute("data-tuned", each === lock);
    }
    if (lock !== locked) {
      locked = lock;
      announce(lock);
      if (lock && heard) {
        chime();
      }
    }
    if (heard) {
      radio(lock ? 0 : detune);
    }
  };

  const glide = () => {
    if (target === undefined) {
      return;
    }
    const d = target - f;
    if (Math.abs(d) < 0.0015 || !motionAllowed()) {
      f = target;
      target = undefined;
    } else {
      f += d * 0.18;
      requestAnimationFrame(glide);
    }
    render();
  };
  const tuneTo = (value: number) => {
    target = value;
    requestAnimationFrame(glide);
  };

  const setBand = (next: string) => {
    band = next;
    root.dataset.tunedBand = next;
    for (const key of keys) {
      key.setAttribute("aria-pressed", String(key.dataset.bandKey === next));
    }
    locked = undefined;
    render();
  };

  // A station name tunes to it; its link is the readout's key.
  root.addEventListener("click", (event) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>(
      ".radio-station"
    );
    const bandOf = link?.closest<HTMLElement>("[data-band]")?.dataset.band;
    if (!(link && bandOf)) {
      return;
    }
    event.preventDefault();
    heard = true;
    if (bandOf !== band) {
      setBand(bandOf);
    }
    const station = stations(bandOf).find((each) => each.link === link);
    if (station) {
      click();
      tuneTo(station.f);
    }
  });

  let dragging = false;
  let startX = 0;
  let startY = 0;
  const tuneAt = (x: number) => {
    const box = glass.getBoundingClientRect();
    f = clamp((x - box.left - box.width * 0.04) / (box.width * 0.92));
    render();
  };
  // The glass lets the page scroll (`touch-action: pan-y`), so a touch tunes only once it moves
  // sideways or lifts: a scroll that starts on the dial leaves the needle where it was.
  glass.addEventListener("pointerdown", (event) => {
    if ((event.target as Element).closest(".radio-station")) {
      return;
    }
    dragging = true;
    heard = true;
    glass.setPointerCapture(event.pointerId);
    target = undefined;
    startX = event.clientX;
    startY = event.clientY;
    if (event.pointerType !== "touch") {
      tuneAt(event.clientX);
    }
  });
  glass.addEventListener("pointermove", (event) => {
    const sideways =
      Math.abs(event.clientX - startX) > Math.abs(event.clientY - startY);
    if (dragging && (event.pointerType !== "touch" || sideways)) {
      tuneAt(event.clientX);
    }
  });
  glass.addEventListener("pointerup", (event) => {
    if (dragging && event.pointerType === "touch") {
      tuneAt(event.clientX);
    }
    dragging = false;
  });
  glass.addEventListener("pointercancel", () => {
    dragging = false;
  });

  needle.addEventListener("keydown", (event) => {
    const nudge = event.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, number> = {
      ArrowDown: f - nudge,
      ArrowLeft: f - nudge,
      ArrowRight: f + nudge,
      ArrowUp: f + nudge,
      End: 1,
      Home: 0,
    };
    const next = moves[event.key];
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    heard = true;
    target = undefined;
    f = clamp(next);
    render();
  });

  const pressBand = (event: Event) => {
    heard = true;
    click();
    setBand(
      (event.currentTarget as HTMLButtonElement).dataset.bandKey ?? "live"
    );
  };
  const step = (event: Event) => {
    heard = true;
    const direction = Number(
      (event.currentTarget as HTMLButtonElement).dataset.tune
    );
    const list = stations(band);
    const next =
      direction > 0
        ? list.find((station) => station.f > f + 0.02)
        : list.findLast((station) => station.f < f - 0.02);
    if (next) {
      click();
      tuneTo(next.f);
    }
  };
  for (const key of keys) {
    key.addEventListener("click", pressBand);
  }
  for (const button of root.querySelectorAll<HTMLButtonElement>(
    "[data-tune]"
  )) {
    button.addEventListener("click", step);
  }

  new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) {
      radioStop();
    }
  }).observe(root);

  needle.hidden = false;
  controls.hidden = false;
  root.dataset.tunedBand = band;
  render();
};

const root = document.querySelector<HTMLElement>("[data-radio]");
if (root) {
  tuneRadio(root);
}
