import { baseLocale } from "@orkide/i18n";
import { localizeHref } from "@orkide/i18n/runtime";
import type { TaxonomyTerm } from "@orkide/validators/taxonomy";

/** A kind of post (a category) or a label (a tag): each has its rack in the tape library. */
export type TermKind = "category" | "tag";

/** The public taxonomy in one language, as the API lists it. */
interface Terms {
  readonly categories: readonly TaxonomyTerm[];
  readonly tags: readonly TaxonomyTerm[];
}

/**
 * The English rack of a kind or a label met under another language's slug (an old Turkish
 * address, `/tr/blog/category/muhendislik`): the same term's English slug, through its alternates,
 * as a document's move finds its English page. A term that is gone, or has no English slug, sends
 * the reader to the library itself.
 */
export const englishRack = (
  kind: TermKind,
  slug: string,
  terms: Terms
): string => {
  const term = (kind === "category" ? terms.categories : terms.tags).find(
    (each) => each.slug === slug
  );
  const english = term?.alternates.find(
    (each) => each.locale === baseLocale
  )?.slug;
  return localizeHref(english ? `/blog/${kind}/${english}` : "/blog", {
    locale: baseLocale,
  });
};
