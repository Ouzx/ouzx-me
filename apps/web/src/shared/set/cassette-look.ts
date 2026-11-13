const shells = ["smoke", "white", "teal", "amber"] as const;
const stripes = ["tomato", "mustard", "orange"] as const;

/**
 * A post's cassette: its shell and label stripe, picked from its id so the same post wears the
 * same cassette in every rack, in the deck and in both languages.
 */
export const cassetteLook = (
  id: string
): {
  shell: (typeof shells)[number];
  stripe: (typeof stripes)[number];
} => {
  // A polynomial hash of the id, kept under 2³¹ − 1.
  let hash = 7;
  for (const char of id) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 2_147_483_647;
  }
  return {
    shell: shells[hash % shells.length] ?? "smoke",
    stripe:
      stripes[Math.floor(hash / shells.length) % stripes.length] ?? "tomato",
  };
};
