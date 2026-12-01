import type { Locale } from "@orkide/i18n";
import type { ClientRequestOptions } from "hono/client";

import { api, orNotFound, parseResponse } from "@/shared/lib/api.ts";

export interface PostListQuery {
  readonly locale: Locale;
  readonly cursor?: string | undefined;
  /** Posts about the project with this localized slug. */
  readonly project?: string | undefined;
  readonly limit?: number;
}

export const listPosts = (
  { limit, ...query }: PostListQuery,
  options?: ClientRequestOptions
) =>
  parseResponse(
    api.api.posts.$get(
      { query: { ...query, limit: limit?.toString() } },
      options
    )
  );

/** `undefined` when no published post has this slug in this locale. */
export const getPost = (
  slug: string,
  locale: Locale,
  options?: ClientRequestOptions
) =>
  orNotFound(
    parseResponse(
      api.api.posts[":slug"].$get(
        { param: { slug }, query: { locale } },
        options
      )
    )
  );
