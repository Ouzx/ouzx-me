import type { Locale } from "@orkide/i18n";
import { m } from "@orkide/i18n/messages";

/** What the off-air set writes on its picture, rendered on the server for its JSON island. */
export const offAirWords = (locale: Locale) => {
  const options = { locale };
  return {
    channel: m.offair_channel({}, options),
    lines: m.testcard_lines({}, options),
    noSignal: m.offair_no_signal({}, options),
    standBy: m.offair_stand_by({}, options),
    technical: m.offair_technical({}, options),
    testcard: m.tv_testcard({}, options),
  };
};

export type OffAirWords = ReturnType<typeof offAirWords>;
