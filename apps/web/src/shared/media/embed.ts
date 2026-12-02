import { onPage } from "@/shared/router/page.ts";

/** A plain click on a video's facade puts the host's player in its place, playing. */
const press = (event: MouseEvent) => {
  const facade =
    event.target instanceof Element
      ? event.target.closest<HTMLAnchorElement>("a.embed-facade")
      : null;
  const player = facade?.dataset.player;
  if (
    !(facade && player) ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }
  event.preventDefault();
  const frame = document.createElement("iframe");
  frame.title = facade.dataset.title ?? "";
  frame.allow = "autoplay; encrypted-media; fullscreen; picture-in-picture";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.setAttribute(
    "sandbox",
    "allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
  );
  const src = new URL(player);
  src.searchParams.set("autoplay", "1");
  frame.src = src.href;
  facade.replaceWith(frame);
  frame.focus();
};

/**
 * A video in a post or a project is a link until pressed (`a.embed-facade`, drawn by the renderer);
 * pressing it puts the host's player in its place, so nothing reaches YouTube or Vimeo before
 * (docs/flows/visitor-privacy.md). A modified click still opens the video's own page. The words
 * for its label come from the body's `data-play`, translated on the server.
 */
onPage(() => {
  for (const facade of document.querySelectorAll<HTMLAnchorElement>(
    "a.embed-facade"
  )) {
    const { provider = "", title = "" } = facade.dataset;
    const play = facade.closest<HTMLElement>("[data-play]")?.dataset.play;
    facade.setAttribute("aria-label", `${play ?? ""}: ${title} (${provider})`);
  }
  // Capture, before the router's own click handler takes the link for a page change.
  document.addEventListener("click", press, { capture: true });
  return () => document.removeEventListener("click", press, { capture: true });
});
