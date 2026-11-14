/** The house: the home page's path (one per language). */
export const isHome = (path: string): boolean => /^\/[a-z]{2}$/u.test(path);
