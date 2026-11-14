export const THEME_STORAGE_KEY = "orkide-theme";

/** True at night (the dark theme). Without a stored choice the site is day (the light theme). */
export const isNight = (): boolean =>
  document.documentElement.classList.contains("dark");

/** Switches to night or day and keeps the choice for this browser. */
export const setNight = (night: boolean): void => {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, night ? "dark" : "light");
  } catch {
    // Storage can be unavailable (private mode, disabled cookies): the choice lasts for the page.
  }
  document.documentElement.classList.toggle("dark", night);
};
