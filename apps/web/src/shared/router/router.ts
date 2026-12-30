import { sendPageview } from "@/shared/analytics/beacon.ts";
import { motionAllowed } from "@/shared/motion/motion.ts";
import { clearNames, nameNew, nameOld } from "@/shared/transitions/names.ts";

import { enterPage, leavePage } from "./page.ts";
import { isHome } from "./paths.ts";

/**
 * Changes pages in place, so the masthead (and its radio) never reloads: a click on a link to
 * another page of the same language fetches it and, inside a view transition, swaps the page's
 * content (`<main>`), the masthead's navigation, the footer's language switch, the title and meta,
 * and any style the page needs; the page's scripts (`onPage`) clean up and run again. Astro's
 * `<ClientRouter />` does this too but does not support the hashed CSP: here the new page's CSS
 * goes in as constructed style sheets (CSSOM, which the CSP does not govern) and its scripts are
 * imported from `/_astro` ('self'). Anything else (another language, an error, a file, a failure)
 * is a normal page load, with the cross-document transition of `transition-script.ts`.
 */

interface State {
  readonly index: number;
  readonly scroll?: number;
}

/** The elements a page change replaces; everything else stays. */
const SWAPPED = ["#main", ".o-head nav"];
/** The head's page-specific elements. */
const HEAD =
  'meta[name="description"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], link[rel="alternate"], script[type="application/ld+json"]';
const KINDS: Record<string, string> = { cassette: "post", tape: "project" };

const locale = document.documentElement.dataset.locale ?? "";
/** Paths that are not pages of the site: the API, the admin app, the records' static copies. */
const ELSEWHERE = /^\/(?:api|admin|records|_astro)(?:\/|$)/u;
/** Module scripts already run on this visit, and the style text already applied. */
const scripts = new Set(
  [
    ...document.querySelectorAll<HTMLScriptElement>(
      'script[type="module"][src]'
    ),
  ].map((script) => script.src)
);
const styles = new Set(
  [...document.querySelectorAll("style")].map((style) => style.textContent)
);
/** Where the reader was on each history entry of this visit, by its index. */
const positions = new Map<number, number>();
let index = (history.state as State | null)?.index ?? 0;
let shown = new URL(location.href);
/** The latest page change: an earlier one that is still loading gives way to it. */
let latest = 0;
let running: ViewTransition | undefined;

interface Fetched {
  readonly url: string;
  readonly ok: boolean;
  readonly type: string;
  readonly html: string;
}

interface Ahead {
  readonly at: number;
  readonly controller: AbortController;
  readonly page: Promise<Fetched>;
}

/**
 * Pages asked for ahead of a click (a pointer resting on a link or pressing it), by address
 * without the fragment, for a short while; the click then takes the same request. An entry leaves
 * the map when the page change takes it, when it is stale, or when a press turns into a swipe.
 */
const ahead = new Map<string, Ahead>();
const AHEAD_MS = 30_000;

const keyOf = (url: URL) => url.href.split("#")[0] ?? url.href;

const request = async (
  key: string,
  controller: AbortController
): Promise<Fetched> => {
  try {
    // oxlint-disable-next-line react-doctor/no-fetch-response-used-without-status-check -- the status travels on as `ok`.
    const response = await fetch(key, {
      headers: { accept: "text/html" },
      signal: controller.signal,
    });
    return {
      html: await response.text(),
      ok: response.ok,
      type: response.headers.get("content-type") ?? "",
      url: response.url,
    };
  } catch (error) {
    // A failed request is not kept: the click asks again.
    if (ahead.get(key)?.controller === controller) {
      ahead.delete(key);
    }
    throw error;
  }
};

/** The page at `url`: the request asked ahead while it is fresh, or a new one. */
const fetchPage = (url: URL): Ahead => {
  const now = performance.now();
  for (const [key, entry] of ahead) {
    if (now - entry.at >= AHEAD_MS) {
      ahead.delete(key);
    }
  }
  const key = keyOf(url);
  const kept = ahead.get(key);
  if (kept) {
    return kept;
  }
  const controller = new AbortController();
  const entry = { at: now, controller, page: request(key, controller) };
  ahead.set(key, entry);
  return entry;
};

const quietly = async (page: Promise<Fetched>) => {
  try {
    await page;
  } catch {
    // Nothing to do until the click.
  }
};

/** A page of the site: not a file, a feed or another app. */
const swappable = (url: URL) =>
  url.origin === location.origin &&
  !ELSEWHERE.test(url.pathname) &&
  !/\.[a-z\d]+$/iu.test(url.pathname);

/** The house, a project (its VCR), a post (its deck) or another page. */
const kind = (doc: Document, url: URL) =>
  isHome(url.pathname)
    ? "home"
    : (KINDS[
        doc.querySelector<HTMLElement>("[data-piece]")?.dataset.piece ?? ""
      ] ?? "page");

/**
 * A page's `<style>` elements, taken out of its HTML before parsing: parsed, they would break the
 * CSP of this page (DOMParser documents inherit it) for every hash it does not list.
 */
const STYLE = /<style\b[^>]*>(?<css>[\s\S]*?)<\/style>/giu;

/** Where a token that may hold braces ends: an escape, a string, a comment or a bare address. */
const tokenEnd = (css: string, at: number): number => {
  const char = css[at];
  if (char === "\\") {
    return at + 1;
  }
  if (char === '"' || char === "'") {
    let end = at + 1;
    while (end < css.length && css[end] !== char) {
      end += css[end] === "\\" ? 2 : 1;
    }
    return end;
  }
  if (char === "/" && css[at + 1] === "*") {
    const end = css.indexOf("*/", at + 2);
    return end === -1 ? css.length : end + 1;
  }
  if (
    char === "u" &&
    css.startsWith("url(", at) &&
    !/["'\s]/u.test(css[at + 4] ?? "")
  ) {
    const end = css.indexOf(")", at);
    return end === -1 ? css.length : end;
  }
  return at;
};

/** A named layer's block: each anonymous one is a layer of its own, so it stays whole. */
const LAYER = /^@layer\s+(?<name>[^\s{;][^{;]*)\{/u;

/**
 * The top-level rules of a style sheet's text, as written: a rule ends at the brace that closes
 * it or, outside any block, at a semicolon (`@layer a, b;`). A named `@layer` block is split into
 * its own rules, each kept as `@layer name{rule}`, so a layer two pages share in part adds only
 * what is new.
 */
const rulesIn = (css: string): string[] => {
  const rules: string[] = [];
  let depth = 0;
  let start = 0;
  for (let at = 0; at < css.length; at += 1) {
    const end = tokenEnd(css, at);
    const char = css[at];
    if (end !== at) {
      at = end;
    } else if (char === "{") {
      depth += 1;
    } else if (char === "}" || (char === ";" && depth === 0)) {
      depth -= char === "}" ? 1 : 0;
      if (depth === 0) {
        rules.push(css.slice(start, at + 1).trim());
        start = at + 1;
      }
    }
  }
  return rules.flatMap((rule) => {
    const layer = LAYER.exec(rule);
    const name = layer?.groups?.name?.trim();
    return layer && name
      ? rulesIn(rule.slice(layer[0].length, -1)).map(
          (inner) => `@layer ${name}{${inner}}`
        )
      : [rule].filter(Boolean);
  });
};
/** Every rule this document already has, by its text, read on the first page change. */
let known: Set<string> | undefined;

/**
 * Adds only the rules this document lacks, as they were written: a page's inlined CSS is mostly
 * the house's own, and adopting it whole would restyle every element (its keyframes and
 * properties included) for nothing. Rules are compared and copied by their source text, never
 * re-serialized: the CSSOM writes a shorthand with `var()` that a longhand then overrides as empty
 * longhands, which would come back broken.
 */
const addStyles = (css: string[]) => {
  known ??= new Set(
    [...document.querySelectorAll("style")].flatMap((style) =>
      rulesIn(style.textContent ?? "")
    )
  );
  const fresh: string[] = [];
  for (const text of css) {
    if (styles.has(text)) {
      continue;
    }
    styles.add(text);
    for (const rule of rulesIn(text)) {
      if (!known.has(rule)) {
        known.add(rule);
        fresh.push(rule);
      }
    }
  }
  if (fresh.length > 0) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(fresh.join("\n"));
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }
};

/**
 * The styles only some pages link to (the charts'), as text for `addStyles`: left as a link, they
 * would arrive after the page is shown.
 */
const linkedStyles = (doc: Document, base: URL) =>
  Promise.all(
    [
      ...doc.querySelectorAll<HTMLLinkElement>('#main link[rel="stylesheet"]'),
    ].map(async (link) => {
      const response = await fetch(
        new URL(link.getAttribute("href") ?? "", base),
        // The dev server answers with a script unless asked for CSS.
        { headers: { accept: "text/css" } }
      );
      if (!response.ok) {
        return "";
      }
      link.remove();
      return response.text();
    })
  );

const swap = (doc: Document) => {
  document.title = doc.title;
  for (const old of document.head.querySelectorAll(HEAD)) {
    old.remove();
  }
  document.head.append(
    ...[...doc.head.querySelectorAll(HEAD)].map((node) =>
      document.adoptNode(node)
    )
  );
  for (const selector of SWAPPED) {
    const next = doc.querySelector(selector);
    if (next) {
      document.querySelector(selector)?.replaceWith(document.adoptNode(next));
    }
  }
};

/** Back or forward: where the reader was; otherwise the link's target, or the top. */
const place = (url: URL, scroll: number | undefined) => {
  const target = url.hash
    ? document.querySelector(
        `#${CSS.escape(decodeURIComponent(url.hash.slice(1)))}`
      )
    : null;
  if (scroll !== undefined) {
    scrollTo({ behavior: "instant", left: 0, top: scroll });
  } else if (target) {
    target.scrollIntoView({ behavior: "instant" });
  } else {
    scrollTo({ behavior: "instant", left: 0, top: 0 });
  }
};

const load = async (src: string) => {
  try {
    await import(
      // A built page's own script, under /_astro ('self' in the CSP).
      /* @vite-ignore */
      src
    );
  } catch (error) {
    reportError(error);
  }
};

/** Once the transition settles, the pieces lose their names: the next change names its own. */
const settle = async (transition: ViewTransition) => {
  try {
    await transition.finished;
  } catch {
    // The update failed and was reported: there is nothing to animate.
  }
  clearNames();
};

/** The page's module scripts, read before its content moves into this document. */
const sources = (doc: Document, base: URL) =>
  [
    ...doc.querySelectorAll<HTMLScriptElement>('script[type="module"][src]'),
  ].map((script) => new URL(script.getAttribute("src") ?? "", base).href);

/** The scripts new to this visit run once; they register through `onPage` as they load. */
const runScripts = (srcs: string[]) => {
  for (const src of srcs) {
    if (!scripts.has(src)) {
      scripts.add(src);
      void load(src);
    }
  }
};

interface Options {
  /** Back in history: the transition runs the other way. */
  readonly back?: boolean;
  /** A history traversal: the address bar already shows `url`. */
  readonly pop?: boolean;
  readonly scroll?: number;
}

const navigate = async (
  url: URL,
  { back = false, pop = false, scroll }: Options
) => {
  latest += 1;
  const mine = latest;
  const fallback = () => (pop ? location.reload() : location.assign(url));
  let doc: Document;
  let css: string[];
  let to: URL;
  try {
    const { page } = fetchPage(url);
    // Taken: the page change holds the request now, and the map lets it go.
    ahead.delete(keyOf(url));
    const response = await page;
    if (mine !== latest) {
      return;
    }
    to = new URL(response.url);
    to.hash = url.hash;
    if (
      !(response.ok && swappable(to)) ||
      !response.type.includes("text/html")
    ) {
      fallback();
      return;
    }
    css = [...response.html.matchAll(STYLE)].map(
      (match) => match.groups?.css ?? ""
    );
    doc = new DOMParser().parseFromString(
      response.html.replaceAll(STYLE, ""),
      "text/html"
    );
    css.push(...(await linkedStyles(doc, to)));
    if (mine !== latest) {
      return;
    }
  } catch {
    if (mine === latest) {
      fallback();
    }
    return;
  }
  if (
    doc.documentElement.dataset.locale !== locale ||
    !doc.querySelector("#main")
  ) {
    fallback();
    return;
  }
  const from = shown;
  const srcs = sources(doc, to);
  const types = [
    back ? "back" : "forward",
    `to-${kind(doc, to)}`,
    `from-${kind(document, from)}`,
  ];
  const update = () => {
    if (!pop) {
      index += 1;
      history.pushState({ index } satisfies State, "", to);
    }
    shown = new URL(location.href);
    leavePage();
    addStyles(css);
    swap(doc);
    place(to, scroll);
    nameNew(from, to, back);
    enterPage();
  };
  running?.skipTransition();
  let settled: Promise<void> | undefined;
  if ("startViewTransition" in document && motionAllowed()) {
    nameOld(from, to, back);
    try {
      running = document.startViewTransition({ types, update });
    } catch {
      // A browser without transition types takes the update alone.
      running = document.startViewTransition(update);
    }
    settled = settle(running);
    await running.updateCallbackDone;
  } else {
    update();
  }
  document.querySelector<HTMLElement>("#main")?.focus({ preventScroll: true });
  sendPageview(locale);
  // Modules new to this visit load once the transition has played: their first setup (the house's
  // rooms, about half a second on a phone) would otherwise stall it.
  if (settled) {
    await settled;
  }
  runScripts(srcs);
};

history.scrollRestoration = "manual";
history.replaceState(
  { ...(history.state as State | null), index } satisfies State,
  ""
);
// A reload or a return from another site lands where the reader was.
const [entry] = performance.getEntriesByType(
  "navigation"
) as PerformanceNavigationTiming[];
const saved = (history.state as State | null)?.scroll;
if (entry?.type !== "navigate" && saved !== undefined && !location.hash) {
  scrollTo({ behavior: "instant", left: 0, top: saved });
}

/** A link the router would take: same origin, a page, not the one shown. */
const pageLink = (target: EventTarget | null) => {
  const link = (target as Element | null)?.closest?.("a[href]");
  if (
    !(link instanceof HTMLAnchorElement) ||
    (link.target && link.target !== "_self") ||
    link.hasAttribute("download")
  ) {
    return;
  }
  const url = new URL(link.href);
  return swappable(url) &&
    !(url.pathname === location.pathname && url.search === location.search)
    ? url
    : undefined;
};

// Ask for the page as soon as a mouse rests on its link or a pointer presses it: by the click it is
// often here. A press by a finger or a pen that turns into a pan or a swipe (a shelf scrolled
// sideways) is cancelled, and so is its request. Astro's own prefetch is off (it never fires on
// touch, and its copy varies on `accept`, so the router could not use it).
let hover = 0;
document.addEventListener("pointerover", (event) => {
  clearTimeout(hover);
  const url = pageLink(event.target);
  if (url && event.pointerType === "mouse") {
    hover = window.setTimeout(() => {
      void quietly(fetchPage(url).page);
    }, 80);
  }
});
let pressed: { readonly key: string; readonly entry: Ahead } | undefined;
document.addEventListener(
  "pointerdown",
  (event) => {
    pressed = undefined;
    const url = pageLink(event.target);
    if (!url) {
      return;
    }
    const key = keyOf(url);
    const fresh = !ahead.has(key);
    const asked = fetchPage(url);
    void quietly(asked.page);
    if (fresh && event.pointerType !== "mouse") {
      pressed = { entry: asked, key };
    }
  },
  { passive: true }
);
document.addEventListener("pointercancel", () => {
  if (pressed && ahead.get(pressed.key) === pressed.entry) {
    pressed.entry.controller.abort();
    ahead.delete(pressed.key);
  }
  pressed = undefined;
});

document.addEventListener("click", (event) => {
  const link = (event.target as Element | null)?.closest("a[href]");
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(link instanceof HTMLAnchorElement) ||
    (link.target && link.target !== "_self") ||
    link.hasAttribute("download")
  ) {
    return;
  }
  const url = new URL(link.href);
  if (!swappable(url)) {
    return;
  }
  if (url.pathname === location.pathname && url.search === location.search) {
    // The same page: a fragment is the browser's to scroll to; the page itself goes back to the top.
    if (!url.hash) {
      event.preventDefault();
      scrollTo({ behavior: motionAllowed() ? "smooth" : "instant", top: 0 });
    }
    return;
  }
  event.preventDefault();
  positions.set(index, scrollY);
  void navigate(url, {});
});

addEventListener("popstate", (event) => {
  const state = event.state as State | null;
  const url = new URL(location.href);
  const next = state?.index ?? 0;
  if (url.pathname === shown.pathname && url.search === shown.search) {
    // Only the fragment changed: the browser scrolls, the page stays.
    index = next;
    shown = url;
    return;
  }
  positions.set(index, scrollY);
  const back = next < index;
  index = next;
  void navigate(url, {
    back,
    pop: true,
    scroll: positions.get(next) ?? state?.scroll,
  });
});

// A jump to a fragment on the page makes a history entry the router has not numbered yet.
addEventListener("hashchange", () => {
  if (history.state === null) {
    index += 1;
    history.replaceState({ index } satisfies State, "");
  }
  shown = new URL(location.href);
});

// For a reload or a later return to this entry from another site.
addEventListener("pagehide", () => {
  history.replaceState({ index, scroll: scrollY } satisfies State, "");
});
