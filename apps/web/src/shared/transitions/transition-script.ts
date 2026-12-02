/**
 * Cross-document View Transitions, for the page changes the in-place router leaves to the browser
 * (a full load, another language, an error page; styles in `packages/ui/src/styles/motion.css`).
 * Inlined in <head> as a classic script, so `pagereveal` is heard before the new page's first
 * render; a constant string, hashed into the CSP by `astro.config.ts` like the theme script. Names
 * are set through the CSSOM and cleared after the transition: the HTML stays the same for every
 * visitor.
 *
 * - Leaving the home page through a tape or a cassette on screen, that piece (`tape`: the cassette
 *   inside the sleeve of `Tape.astro`; `cassette`: `Cassette.astro`) flies into the VCR's slot or
 *   the deck (`[data-piece]` on the new page). Coming back, it flies to its place in its room.
 * - Between pages of one language the transition gets the router's types, so it moves the same
 *   way: `forward` or `back` (back in history), `to-*` and `from-*` (`home`, `project`, `post`,
 *   `page`); another language turns the channel.
 * - Without motion (`html.calm`, or the system setting, which also turns transitions off in CSS)
 *   the transition is skipped.
 */
export const transitionScript = `(() => {
  const home = (path) => path === "/";
  const kind = (path) =>
    home(path) ? "home"
    : path.startsWith("/portfolio/") ? "project"
    : path.startsWith("/blog/") ? "post"
    : "page";
  const pathOf = (url) => {
    try {
      const { origin, pathname } = new URL(url, location.href);
      return origin === location.origin ? pathname : "";
    } catch {
      return "";
    }
  };
  const still = () =>
    document.documentElement.classList.contains("calm") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  let named = [];
  const clear = () => {
    for (const element of named) element.style.viewTransitionName = "";
    named = [];
  };
  const name = (found) => {
    if (!found) return;
    const box = found[0].getBoundingClientRect();
    if (box.width && box.bottom > 0 && box.right > 0 && box.top < innerHeight && box.left < innerWidth) {
      found[0].style.viewTransitionName = found[1];
      named.push(found[0]);
    }
  };
  const piece = (path) => {
    for (const link of document.querySelectorAll("a[href]")) {
      if (link.pathname !== path) continue;
      const tape = link.classList.contains("o-tape");
      const element = tape ? link.querySelector(".o-sleeve-tape") || link : link.querySelector(".o-cassette");
      if (element) return [element, tape ? "tape" : "cassette"];
    }
  };
  const player = () => {
    const element = document.querySelector("[data-piece]");
    return element && [element, element.dataset.piece];
  };
  let clicked = "";
  addEventListener("click", (event) => {
    const link = event.target.closest && event.target.closest("a[href]");
    clicked = link ? link.href : "";
  }, true);
  addEventListener("pageswap", (event) => {
    clear();
    const transition = event.viewTransition;
    if (!transition) return;
    if (still()) return transition.skipTransition();
    const here = location.pathname;
    const there = pathOf(event.activation ? event.activation.entry.url : clicked);
    if (home(here) && there && !home(there)) name(piece(there));
    else if (!home(here) && home(there)) name(player());
  });
  addEventListener("pagereveal", (event) => {
    clear();
    const transition = event.viewTransition;
    if (!transition) return;
    if (still()) return transition.skipTransition();
    const here = location.pathname;
    const activation = self.navigation && navigation.activation;
    const from = pathOf(activation && activation.from ? activation.from.url : document.referrer);
    if (home(here) && from && !home(from)) {
      const found = piece(from);
      const room = location.hash && document.getElementById(location.hash.slice(1));
      // Only back into its own room: a link to another room gets the channel change.
      if (found && room && room.contains(found[0])) {
        room.scrollIntoView({ behavior: "instant" });
        const top = scrollY;
        found[0].scrollIntoView({ behavior: "instant", block: "nearest", inline: "center" });
        // Still off the screen: its room is held by its door and did not follow (door.ts reveals it).
        const box = found[0].getBoundingClientRect();
        if (box.top < 0 || box.bottom > innerHeight + 1) {
          scrollTo({ behavior: "instant", top });
          document.dispatchEvent(new CustomEvent("house:reveal", { detail: found[0] }));
        }
        name(found);
      } else if (!room) name(found);
    } else if (!home(here) && home(from)) name(player());
    if (transition.types && from && from.split("/")[1] === here.split("/")[1]) {
      const back = activation && activation.navigationType === "traverse" && activation.from &&
        activation.entry.index < activation.from.index;
      transition.types.add(back ? "back" : "forward");
      transition.types.add("to-" + kind(here));
      transition.types.add("from-" + kind(from));
    }
    transition.finished.then(clear, clear);
  });
})();`;
