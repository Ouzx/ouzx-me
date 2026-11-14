/**
 * What a page script does once its page is in place. It returns, when it added anything to
 * `window` or `document` (listeners, timers, observers, frames), the function that takes it away.
 */
export type PageInit = () => (() => void) | undefined;

const inits: PageInit[] = [];
const cleanups: (() => void)[] = [];

/** One init at a time: a script that throws is reported and the others still run. */
const run = (init: PageInit) => {
  try {
    const cleanup = init();
    if (cleanup) {
      cleanups.push(cleanup);
    }
  } catch (error) {
    reportError(error);
  }
};

/**
 * Every script of a page's content registers through here instead of running at the top of its
 * module, so the router can change pages in place (the radio keeps playing): the script runs now,
 * and again for each page swapped in, with its clean-up called before that page leaves. An init
 * runs on every page, so it returns early where its elements are absent. Scripts of the masthead
 * and the footer, which stay, run once as plain modules.
 */
export const onPage = (init: PageInit): void => {
  inits.push(init);
  run(init);
};

/** The router, before a page leaves: every registered script cleans up after itself. */
export const leavePage = (): void => {
  for (const cleanup of cleanups.splice(0)) {
    try {
      cleanup();
    } catch (error) {
      reportError(error);
    }
  }
};

/** The router, once a new page is in place: every registered script runs again. */
export const enterPage = (): void => {
  for (const init of inits) {
    run(init);
  }
};
