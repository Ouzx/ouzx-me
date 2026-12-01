import { onPage } from "@/shared/router/page.ts";

/**
 * The house's VCR clocks (`[data-vcr-clock]`; the test card has its own `data-clock`): without
 * JavaScript they blink 12:00, the clock nobody set. Here they keep the visitor's own time, HH:MM
 * with the colon blinking (`data-set`, CSS), so the cached page stays the same for everyone.
 */
onPage(() => {
  const clocks = document.querySelectorAll<HTMLElement | SVGElement>(
    "[data-vcr-clock]"
  );
  if (clocks.length === 0) {
    return;
  }
  const tick = () => {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, "0");
    const minutes = now.getMinutes().toString().padStart(2, "0");
    for (const clock of clocks) {
      const [hh, mm] = clock.querySelectorAll("[data-hh], [data-mm]");
      if (hh && mm) {
        hh.textContent = hours;
        mm.textContent = minutes;
      }
      clock.dataset.set = "";
    }
  };
  tick();
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
});
