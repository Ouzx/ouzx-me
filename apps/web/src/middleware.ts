import {
  extractLocaleFromRequest,
  extractLocaleFromUrl,
  isExcludedByRouteStrategy,
  localizeUrl,
} from "@orkide/i18n/runtime";
import { paraglideMiddleware } from "@orkide/i18n/server";
import { defineMiddleware } from "astro:middleware";

import { roomHref } from "@/shared/lib/i18n.ts";
import type { Room } from "@/shared/lib/i18n.ts";
import { markdownAlternate } from "@/shared/lib/markdown.ts";

/** The list pages the home page's rooms replaced, by their de-localized paths. */
const MOVED: readonly (readonly [RegExp, Room])[] = [
  [/^\/portfolio$/u, "projects"],
  [/^\/blog(?:\/(?:category|tag)\/[^/]+)?$/u, "writing"],
  [/^\/contact$/u, "contact"],
];

/**
 * Locale routing (Paraglide):
 * - A page path without a locale prefix (`/`, `/blog`) redirects to the visitor's locale (cookie,
 *   then `Accept-Language`). The redirect depends on the visitor, so it is never shared-cached.
 * - A localized path (`/tr/portfolyo/x`) is de-localized (`/portfolio/x`) before routing: pages
 *   are written once, and every rendered page is a pure function of its URL — safe to cache.
 * - The old list pages (`/tr/portfolyo`, `/en/blog/tag/x`, `/tr/iletisim`…) move for good to
 *   their room on the same locale's home page. The target depends on the URL alone, so the
 *   redirect may be shared-cached.
 *
 * Agents that ask for `text/markdown` get the Markdown alternate of a document page.
 */
export const onRequest = defineMiddleware((context, next) => {
  const { request } = context;
  const url = new URL(request.url);

  if (
    !isExcludedByRouteStrategy(url.href) &&
    extractLocaleFromUrl(url) === undefined
  ) {
    const target = localizeUrl(url, {
      locale: extractLocaleFromRequest(request),
    });
    return new Response(null, {
      headers: {
        "cache-control": "private, no-store",
        location: target.href,
        vary: "accept-language, cookie",
      },
      status: 307,
    });
  }

  return paraglideMiddleware(request, ({ request: delocalized, locale }) => {
    const { pathname } = new URL(delocalized.url);
    const room = MOVED.find(([path]) => path.test(pathname))?.[1];
    if (room) {
      return new Response(null, {
        headers: {
          "cache-control": "public, max-age=86400",
          location: roomHref(room, locale),
        },
        status: 301,
      });
    }
    context.locals.locale = locale;
    return next(markdownAlternate(delocalized) ?? delocalized);
  });
});
