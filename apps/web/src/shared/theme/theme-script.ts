import { MOTION_STORAGE_KEY } from "../motion/motion.ts";
import { THEME_STORAGE_KEY } from "./theme.ts";

/**
 * Pre-paint bootstrap of the visitor's choices, inlined in <head> so the page never flashes the
 * wrong palette or starts motion the visitor switched off (`html.calm`). The site is day (light)
 * unless the visitor chose night. It is a constant string (not `define:vars`): `astro.config.ts`
 * hashes it into the CSP at build time.
 */
export const themeScript = `try {
  const root = document.documentElement;
  root.classList.toggle("dark", localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}) === "dark");
  root.classList.toggle("calm", localStorage.getItem(${JSON.stringify(MOTION_STORAGE_KEY)}) === "off");
} catch {}`;
