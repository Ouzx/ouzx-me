const shells = ["smoke", "white", "teal", "amber"] as const;
const stripes = ["tomato", "mustard", "orange", "leaf"] as const;

export type Shell = (typeof shells)[number];
export type Stripe = (typeof stripes)[number];

export interface CassetteLook {
  shell: Shell;
  stripe: Stripe;
}

/**
 * The blog's kinds of post, each a tape of its own make: its shell and the stripe on its label,
 * by the category's English slug. Learnings are the everyday smoke tape with the red stripe,
 * experiments teal with mustard, discoveries white with orange, project notes amber with green.
 */
export const KINDS: Readonly<Record<string, CassetteLook>> = {
  discoveries: { shell: "white", stripe: "orange" },
  experiments: { shell: "teal", stripe: "mustard" },
  learnings: { shell: "smoke", stripe: "tomato" },
  "project-notes": { shell: "amber", stripe: "leaf" },
};

/**
 * A post's cassette: the tape of its kind, so a rack reads by colour; a post of another category,
 * or of none, wears a tape picked from its id, so the same post wears the same cassette in every
 * rack, in the deck and in both languages.
 */
export const cassetteLook = ({
  id,
  category,
}: {
  id: string;
  category?: { slug: string } | null;
}): CassetteLook => {
  const kind = category && KINDS[category.slug];
  if (kind) {
    return kind;
  }
  // A polynomial hash of the id, kept under 2³¹ − 1.
  let hash = 7;
  for (const char of id) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 2_147_483_647;
  }
  return {
    shell: shells[hash % shells.length] ?? "smoke",
    // The three stripes the tapes had before the kinds: a kindless post keeps its old cassette.
    stripe: stripes[Math.floor(hash / shells.length) % 3] ?? "tomato",
  };
};
