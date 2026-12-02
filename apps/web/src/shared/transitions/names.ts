import { isHome } from "@/shared/router/paths.ts";

/**
 * The names of an in-place page change (`shared/router/router.ts`), set through the CSSOM so the
 * HTML stays the same for every visitor. Leaving the house through a tape or a cassette on screen,
 * that piece flies into the VCR or the deck (`[data-piece]`); coming back, it flies to its place in
 * its room, scrolled into view along its shelf. From one tape or post to the next, the player
 * (`[data-player]`, `player`) stays where it is: it ejects its piece (`eject-tape`,
 * `eject-cassette`) and takes the next (`insert-*`), the set's picture folds away and comes back
 * (`screen`), and the sheet is put away (`sheet-out`) as the next one is laid down
 * (`sheet-in`). The page itself moves by the transition's types (`motion.css`): into a room
 * through its door, back to the house out of it. The cross-document `transition-script.ts` names
 * the house's pieces the same way.
 */
let named: HTMLElement[] = [];

const home = (url: URL) => isHome(url.pathname);

/** Only a piece on screen flies: one scrolled away would cross the page. */
const name = (found: [HTMLElement, string] | undefined) => {
  if (!found) {
    return;
  }
  const [element, label] = found;
  const box = element.getBoundingClientRect();
  if (
    box.width &&
    box.bottom > 0 &&
    box.right > 0 &&
    box.top < innerHeight &&
    box.left < innerWidth
  ) {
    element.style.viewTransitionName = label;
    named.push(element);
  }
};

/** The tape or the cassette in the house that links to `url`. */
const piece = (url: URL): [HTMLElement, string] | undefined => {
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    if (link.pathname !== url.pathname) {
      continue;
    }
    const tape = link.classList.contains("o-tape");
    const element = tape
      ? (link.querySelector<HTMLElement>(".o-sleeve-tape") ?? link)
      : link.querySelector<HTMLElement>(".o-cassette");
    if (element) {
      return [element, tape ? "tape" : "cassette"];
    }
  }
  return undefined;
};

/** The VCR's slot or the deck's window on a project's or a post's page. */
const player = (): [HTMLElement, string] | undefined => {
  const element = document.querySelector<HTMLElement>("[data-piece]");
  return element?.dataset.piece ? [element, element.dataset.piece] : undefined;
};

/** From one tape or post to the next: what goes out (`out`) or comes in (`in`) on this page. */
const change = (side: "in" | "out") => {
  const found = player();
  if (found) {
    name([found[0], `${side === "out" ? "eject" : "insert"}-${found[1]}`]);
  }
  for (const [selector, label] of [
    ["[data-player]", "player"],
    [".vcr-screen", "screen"],
    [".o-sheet", `sheet-${side}`],
  ] as const) {
    const element = document.querySelector<HTMLElement>(selector);
    if (element) {
      name([element, label]);
    }
  }
};

/** Every name given goes: the router calls this when a transition ends and before the next. */
export const clearNames = (): void => {
  for (const element of named) {
    element.style.viewTransitionName = "";
  }
  named = [];
};

/** On the old page, before its snapshot: the piece leaving the house, or the player leaving. */
export const nameOld = (from: URL, to: URL, _back: boolean): void => {
  clearNames();
  if (home(from) && !home(to)) {
    name(piece(to));
  } else if (!home(from) && home(to)) {
    name(player());
  } else if (!home(from)) {
    change("out");
  }
};

/** On the new page, in place and scrolled: where the piece lands. */
export const nameNew = (from: URL, to: URL, _back: boolean): void => {
  clearNames();
  if (home(to) && !home(from)) {
    const found = piece(from);
    const room = to.hash
      ? document.querySelector(
          `#${CSS.escape(decodeURIComponent(to.hash.slice(1)))}`
        )
      : null;
    // Back into its own room it is brought into view along its shelf; a link to another room
    // leaves it where it is. A room held by its door does not follow the page's scroll, so the
    // piece is still off the screen: the page goes back to where it was, and the house scrolls
    // it to where the piece shows (`house:reveal`, `modules/home/rooms/door.ts`).
    if (found && room?.contains(found[0])) {
      const top = scrollY;
      found[0].scrollIntoView({
        behavior: "instant",
        block: "nearest",
        inline: "center",
      });
      const box = found[0].getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight + 1) {
        scrollTo({ behavior: "instant", top });
        document.dispatchEvent(
          new CustomEvent("house:reveal", { detail: found[0] })
        );
      }
      name(found);
    } else if (!room) {
      name(found);
    }
  } else if (!home(to) && home(from)) {
    name(player());
  } else if (!home(to)) {
    change("in");
  }
};
