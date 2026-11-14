/**
 * The names of an in-place page change (`shared/router/router.ts`), set through the CSSOM so the
 * HTML stays the same for every visitor: leaving the house through a tape or a cassette on screen,
 * that piece flies into the VCR or the deck (`[data-piece]`); coming back, it flies to its place
 * in its room. The same rules as the cross-document `transition-script.ts`.
 */
let named: HTMLElement[] = [];

const home = (path: string) => /^\/[a-z]{2}$/u.test(path);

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

/** The tape or cassette that links to `path` in the house. */
const piece = (path: string): [HTMLElement, string] | undefined => {
  for (const link of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    if (link.pathname !== path) {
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

const player = (): [HTMLElement, string] | undefined => {
  const element = document.querySelector<HTMLElement>("[data-piece]");
  return element?.dataset.piece ? [element, element.dataset.piece] : undefined;
};

export const clearNames = (): void => {
  for (const element of named) {
    element.style.viewTransitionName = "";
  }
  named = [];
};

/** On the old page, before its snapshot. */
export const nameOld = (from: URL, to: URL, _back: boolean): void => {
  clearNames();
  if (home(from.pathname) && !home(to.pathname)) {
    name(piece(to.pathname));
  } else if (!home(from.pathname) && home(to.pathname)) {
    name(player());
  }
};

/** On the new page, once it is in place and scrolled. */
export const nameNew = (from: URL, to: URL, _back: boolean): void => {
  clearNames();
  if (home(to.pathname) && !home(from.pathname)) {
    const found = piece(from.pathname);
    const room = to.hash
      ? document.querySelector(`#${CSS.escape(to.hash.slice(1))}`)
      : null;
    // Only back into its own room: a link to another room gets the channel change.
    if (found && room?.contains(found[0])) {
      found[0].scrollIntoView({
        behavior: "instant",
        block: "nearest",
        inline: "center",
      });
      name(found);
    } else if (!room) {
      name(found);
    }
  } else if (!home(to.pathname) && home(from.pathname)) {
    name(player());
  }
};
