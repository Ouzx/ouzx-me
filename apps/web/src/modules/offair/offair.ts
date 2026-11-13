import { afterFirstPaint, motionAllowed } from "@/shared/motion/motion.ts";

/**
 * The off-air set at rest shows its still. After first paint, while motion is allowed, the set
 * warms up (`offair-tv.ts`) and the knob appears; switching the set off puts it back at rest.
 */
const set = document.querySelector<HTMLElement>("[data-offair]");

if (set) {
  let tv: { stop: () => void } | undefined;
  let loading = false;
  const switchOn = async () => {
    if (tv || loading || !motionAllowed()) {
      return;
    }
    loading = true;
    const module = await import("./offair-tv.ts");
    loading = false;
    if (!tv && motionAllowed()) {
      tv = module.switchOn(set);
    }
  };
  afterFirstPaint(() => {
    void switchOn();
  });
  document.addEventListener("motionchange", () => {
    if (motionAllowed()) {
      void switchOn();
    } else {
      tv?.stop();
      tv = undefined;
    }
  });
}
