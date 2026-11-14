/**
 * What a page script does once its page is in place. It returns, when it added anything to
 * `window` or `document` (listeners, timers, observers, frames), the function that takes it away.
 */
export type PageInit = () => (() => void) | undefined;

/**
 * Every script of a page's content registers through here instead of running at the top of its
 * module, so the router can change pages in place (the radio keeps playing): the script runs now,
 * and again for each page swapped in, with its clean-up called before that page leaves. Scripts of
 * the masthead and the footer, which stay, run once as plain modules.
 */
export const onPage = (init: PageInit): void => {
  init();
};
