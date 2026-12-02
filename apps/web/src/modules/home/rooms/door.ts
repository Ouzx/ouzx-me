import { onPage } from "@/shared/router/page.ts";

/*
 * What the doors' CSS cannot do alone (`door.css`). A door holds the room behind it, and the
 * front door the garden, with `position: sticky`, so:
 * - keyboard focus in the garden puts the front door's stage away (`data-garden` on the door: the
 *   garden is the page's footer, after `#main`, and no selector reaches back from it);
 * - a focused element of a held room or of the garden that the browser's own focus scroll leaves
 *   off the screen is brought in: the page scrolls to where it shows, the hold worked out, and the
 *   room itself never moves (a clicked element is on screen already, so a mouse changes nothing);
 *   so is a tape or a cassette back in its room after a page change (`house:reveal`);
 * - turning a phone keeps the reader in the room they were in, at the same point of its passage
 *   or past it: the passages are measured in svh and lvh, and the browser's scroll anchoring finds
 *   nothing to hold on to in a held room.
 * It runs on every page the router swaps in (`onPage`) and listens only where there are doors.
 */

interface Hold {
  /** The sticky room (or the garden). */
  readonly room: HTMLElement;
  /** Where its top is on the page while it is not held. */
  readonly top: number;
  /** How long the scroll holds it. */
  readonly length: number;
  /** The line it sticks to (the masthead's height). */
  readonly line: number;
}

const pageTop = (element: Element) =>
  element.getBoundingClientRect().top + scrollY;

/** A length in pixels as CSS gives it ("60px"). */
const px = (value: string) => Number(value.trim().replace(/px$/u, ""));

/** A room's box (`.door-next`) or the garden (`.od`): its hold, while the doors move. */
const holdOf = (place: HTMLElement): Hold | undefined => {
  const garden = place.classList.contains("od");
  const room = garden ? place : (place.firstElementChild as HTMLElement);
  const style = room && getComputedStyle(room);
  if (!style || style.position !== "sticky") {
    return undefined;
  }
  const line = px(style.top);
  if (!garden) {
    return {
      length: place.offsetHeight - room.offsetHeight,
      line,
      room,
      top: pageTop(place),
    };
  }
  const door = document.querySelector(".door-out");
  const after = document.querySelector<HTMLElement>(".od-after");
  return door && after
    ? { length: after.offsetHeight, line, room, top: pageTop(door) }
    : undefined;
};

const placeOf = (element: Element) =>
  element.closest<HTMLElement>(".door-next, .od");

/**
 * Scrolls the page so `element` shows between the masthead and the screen's foot, at the scroll
 * position nearest to the present one: before its room is held it moves with the page, while
 * held it stays put, once let go it moves again. With `whenOff`, only an element wholly off the
 * screen moves the page.
 */
const reveal = (element: HTMLElement, whenOff = false) => {
  const place = placeOf(element);
  const hold = place && holdOf(place);
  if (!hold) {
    return;
  }
  const box = element.getBoundingClientRect();
  const low = hold.line + 8;
  const high = innerHeight - 8;
  const offScreen = box.bottom <= hold.line || box.top >= innerHeight;
  if ((box.top >= low && box.bottom <= high) || (whenOff && !offScreen)) {
    return;
  }
  const height = Math.min(box.height, high - low);
  const y = box.top - hold.room.getBoundingClientRect().top;
  const start = hold.top - hold.line;
  const end = start + hold.length;
  const spans: (readonly [number, number])[] = [
    [hold.top + y + height - high, Math.min(start, hold.top + y - low)],
    [
      Math.max(end, end + hold.line + y + height - high),
      end + hold.line + y - low,
    ],
  ];
  if (hold.line + y >= low && hold.line + y + height <= high) {
    spans.push([start, end]);
  }
  let best: number | undefined;
  for (const [from, to] of spans) {
    if (from <= to) {
      const top = Math.min(Math.max(scrollY, from), to);
      if (
        best === undefined ||
        Math.abs(top - scrollY) < Math.abs(best - scrollY)
      ) {
        best = top;
      }
    }
  }
  if (best !== undefined) {
    scrollTo({ behavior: "instant", top: best });
  }
};

/** Keyboard focus in the garden puts the front door away; what takes focus is brought on screen. */
const focused = (event: FocusEvent) => {
  const { target } = event;
  if (!(target instanceof HTMLElement)) {
    return;
  }
  document
    .querySelector(".door-out")
    ?.toggleAttribute(
      "data-garden",
      Boolean(target.closest(".od")) && target.matches(":focus-visible")
    );
  // After the browser's own focus scroll; a click's target is on screen, so a mouse moves nothing.
  requestAnimationFrame(() => {
    if (document.activeElement === target) {
      reveal(target, !target.matches(":focus-visible"));
    }
  });
};

/*
 * A tape or a cassette back in its room after a page change (`shared/transitions/names.ts`): the
 * router asks before this page's scripts run again, so this one listener stays for the visit.
 */
document.addEventListener("house:reveal", (event) => {
  const { detail } = event as CustomEvent<unknown>;
  if (detail instanceof HTMLElement) {
    reveal(detail);
  }
});

const left = (event: FocusEvent) => {
  if (!event.relatedTarget) {
    delete document.querySelector<HTMLElement>(".door-out")?.dataset.garden;
  }
};

/** The room the reader is in, and where: the share of its hold, or how far past it. */
let where:
  | {
      readonly place: HTMLElement;
      readonly share: number;
      readonly past: number;
    }
  | undefined;

const remember = () => {
  where = undefined;
  for (const place of document.querySelectorAll<HTMLElement>(
    ".door-next, .od"
  )) {
    const hold = holdOf(place);
    if (hold) {
      const start = hold.top - hold.line;
      const end = start + hold.length;
      if (scrollY >= start && scrollY < end + hold.room.offsetHeight) {
        where = {
          past: Math.max(0, scrollY - end),
          place,
          share: Math.min(1, (scrollY - start) / Math.max(1, hold.length)),
        };
      }
    }
  }
};

let settling = 0;
// Once the scroll has settled, in a frame: its reads share the frame's own style and layout.
const scrolled = () => {
  clearTimeout(settling);
  settling = window.setTimeout(() => requestAnimationFrame(remember), 200);
};

let wide = innerWidth > innerHeight;
/** A turned phone: back to the same point of the room the reader was in. */
const turned = () => {
  if (innerWidth > innerHeight === wide) {
    return;
  }
  wide = !wide;
  const was = where;
  requestAnimationFrame(() => {
    const hold = was && was.place.isConnected && holdOf(was.place);
    if (was && hold) {
      const start = hold.top - hold.line;
      scrollTo({
        behavior: "instant",
        top: start + hold.length * was.share + was.past,
      });
    }
  });
};

onPage(() => {
  if (!document.querySelector(".door")) {
    return;
  }
  wide = innerWidth > innerHeight;
  document.addEventListener("focusin", focused);
  document.addEventListener("focusout", left);
  addEventListener("scroll", scrolled, { passive: true });
  addEventListener("resize", turned);
  return () => {
    document.removeEventListener("focusin", focused);
    document.removeEventListener("focusout", left);
    removeEventListener("scroll", scrolled);
    removeEventListener("resize", turned);
    clearTimeout(settling);
    where = undefined;
  };
});
