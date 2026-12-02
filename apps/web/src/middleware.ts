import { baseLocale } from "@orkide/i18n";
import { localizeHref } from "@orkide/i18n/runtime";
import { paraglideMiddleware } from "@orkide/i18n/server";
import { defineMiddleware } from "astro:middleware";

import { getPost, getTaxonomy } from "@/modules/blog/blog.data.ts";
import { englishRack } from "@/modules/blog/terms.ts";
import { getProject } from "@/modules/portfolio/portfolio.data.ts";
import { asVisitor } from "@/shared/lib/forward.ts";
import { roomHref } from "@/shared/lib/i18n.ts";
import type { Room } from "@/shared/lib/i18n.ts";
import { markdownAlternate } from "@/shared/lib/markdown.ts";

/**
 * The list pages the home page's rooms replaced, by their de-localized paths. The blog's archive,
 * its kinds and its labels are pages again (`/blog`, `/blog/category/x`, `/blog/tag/x`).
 */
const MOVED: readonly (readonly [RegExp, Room])[] = [
  [/^\/portfolio$/u, "projects"],
  [/^\/contact$/u, "contact"],
];

/** The English prefix every page had until 2026-11-14 (ADR-038). */
const ENGLISH = /^\/en(?=\/|$)/u;
/** A Turkish document's de-localized path: its section and its Turkish slug. */
const DOCUMENT = /^\/(?<section>blog|portfolio)\/(?<slug>[^/]+)$/u;
/** A Turkish kind's or label's de-localized path, in the sitemaps before ADR-038. */
const TERM = /^\/blog\/(?<kind>category|tag)\/(?<slug>[^/]+)$/u;

/** A move for good: it depends on the URL alone, so it may be shared-cached. */
const moved = (location: string) =>
  new Response(null, {
    headers: { "cache-control": "public, max-age=86400", location },
    status: 301,
  });

/**
 * The English page of a Turkish address: a post or a project by its English slug, a kind or a
 * label by its English slug (or the library, when it is gone).
 */
const english = async (pathname: string, request: Request) => {
  const term = TERM.exec(pathname)?.groups;
  if (term?.kind === "category" || term?.kind === "tag") {
    return englishRack(term.kind, term.slug ?? "", await getTaxonomy("tr"));
  }
  const { section, slug } = DOCUMENT.exec(pathname)?.groups ?? {};
  if (section && slug) {
    const get = section === "blog" ? getPost : getProject;
    const document = await get(slug, "tr", asVisitor(request));
    const alternate = document?.alternates.find(
      (each) => each.locale === baseLocale
    );
    if (alternate) {
      return localizeHref(`/${section}/${alternate.slug}`, {
        locale: baseLocale,
      });
    }
  }
  return localizeHref(pathname, { locale: baseLocale });
};

/**
 * Routing (Paraglide), English only and unprefixed (ADR-038):
 * - An address under the old `/en` prefix moves to the same path without it.
 * - A Turkish address (`/tr`, `/tr/portfolyo/x`, `/tr/blog/<Turkish slug>`,
 *   `/tr/blog/category/<Turkish slug>`) moves to its English page; Turkish stays in the content
 *   and the messages but is not served.
 * - The old list pages (`/portfolio`, `/contact`) move to their room on the home page, and
 *   `/search` to the blog's archive.
 * - Every other page renders from its de-localized path, a pure function of its URL.
 *
 * Agents that ask for `text/markdown` get the Markdown alternate of a document page.
 */
export const onRequest = defineMiddleware((context, next) => {
  const { request } = context;
  const url = new URL(request.url);

  if (ENGLISH.test(url.pathname)) {
    return moved(
      `${url.pathname.replace(ENGLISH, "") || "/"}${url.search}${url.hash}`
    );
  }

  return paraglideMiddleware(
    request,
    async ({ request: delocalized, locale }) => {
      const { pathname, search } = new URL(delocalized.url);
      if (locale !== baseLocale) {
        return moved(`${await english(pathname, request)}${search}`);
      }
      // Search is an API for agents here; people browse the blog's archive.
      if (pathname === "/search") {
        return moved(localizeHref("/blog", { locale }));
      }
      const room = MOVED.find(([path]) => path.test(pathname))?.[1];
      if (room) {
        return moved(roomHref(room, locale));
      }
      context.locals.locale = locale;
      return next(markdownAlternate(delocalized) ?? delocalized);
    }
  );
});
