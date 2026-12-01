import type { Locale } from "@orkide/i18n";

/** Paint for a record's sleeve and label: the name of a `c-<paint>` class (packages/ui paint.css). */
export type RecordPaint =
  | "bar-2"
  | "bar-7"
  | "ink"
  | "ivory"
  | "label2"
  | "mustard"
  | "paper"
  | "pic-black"
  | "pot"
  | "rug3"
  | "steel"
  | "tomato"
  | "wood";

/**
 * One record in the record room: a design the owner made, liked and later replaced with a better
 * one, from any of their projects. Its page is a
 * copy under `public/records/<slug>/` (`node scripts/records.ts <slug> <file>` imports one), served
 * sandboxed. The sleeve and its label are drawn from `art`, in the record's paint.
 */
export interface DesignRecord {
  readonly slug: string;
  /** The day the design was made (ISO date). */
  readonly date: string;
  /** What it was designed for, printed on the sleeve. */
  readonly for: string;
  readonly title: Readonly<Record<Locale, string>>;
  /** One line about what the design is. */
  readonly note: Readonly<Record<Locale, string>>;
  /** The label's drawing (`RecordArt.astro`), after the prototype's own look. */
  readonly art: "bars" | "dial" | "dither" | "panel" | "wave";
  readonly paint: {
    /** The sleeve's card. */
    readonly sleeve: RecordPaint;
    /** The label's paper. */
    readonly label: RecordPaint;
    /** What the label and the sleeve are printed in. */
    readonly ink: RecordPaint;
    /** The one bright thing: the trace, the needle, the spot. */
    readonly accent: RecordPaint;
  };
}

/**
 * The record room shows the first three face out and plays the first one: Edge to Pixel, then the
 * rest newest first.
 */
export const records: readonly DesignRecord[] = [
  {
    art: "dither",
    date: "2026-10-21",
    for: "Orkide",
    note: {
      en: "Orkide printed in one bit: a dithered globe of edge locations that sharpens, pass by pass.",
      tr: "Tek bitlik baskıda Orkide: uç konumlarından taranmış bir küre, geçiş geçiş netleşiyor.",
    },
    paint: {
      accent: "bar-7",
      ink: "ink",
      label: "paper",
      sleeve: "paper",
    },
    slug: "edge-to-pixel",
    title: { en: "Edge to Pixel", tr: "Edge to Pixel" },
  },
  {
    art: "wave",
    date: "2026-11-12",
    for: "ouzx.me",
    note: {
      en: "The site is a screen in a dark room: 65 LEDs behind it light the wall in the colours of its edges, and my name glows in their light.",
      tr: "Site karanlık bir odada bir ekran: arkasındaki 65 LED duvarı ekranın kenarlarındaki renklerle aydınlatıyor, adım da bu ışıkta parlıyor.",
    },
    paint: {
      accent: "bar-2",
      ink: "ink",
      label: "pic-black",
      sleeve: "pot",
    },
    slug: "bias-light",
    title: { en: "Bias Light", tr: "Bias Light" },
  },
  {
    art: "dial",
    date: "2026-11-12",
    for: "ouzx.me",
    note: {
      en: "A walnut television radio: the header is an FM dial that tunes to each section as you scroll.",
      tr: "Ceviz kasalı bir televizyonlu radyo: başlık, sen kaydırdıkça her bölüme ayarlanan bir FM skalası.",
    },
    paint: {
      accent: "tomato",
      ink: "ink",
      label: "ivory",
      sleeve: "rug3",
    },
    slug: "receiver",
    title: { en: "Receiver", tr: "Receiver" },
  },
  {
    art: "bars",
    date: "2026-11-12",
    for: "ouzx.me",
    note: {
      en: "A television on the wall with teletext and a test card; work on VHS, writing on cassette.",
      tr: "Duvarda teletekstli, test kartlı bir televizyon; işler VHS’te, yazılar kasette.",
    },
    paint: {
      accent: "label2",
      ink: "ink",
      label: "pic-black",
      sleeve: "steel",
    },
    slug: "playback",
    title: { en: "Playback", tr: "Playback" },
  },
  {
    art: "panel",
    date: "2026-10-18",
    for: "Orkide",
    note: {
      en: "Orkide as a hand-built device: a front panel with an LED display, knobs that click into place, and posts as pages of its manual.",
      tr: "Elde yapılmış bir cihaz olarak Orkide: LED ekranlı bir ön panel, yerine oturan düğmeler ve kılavuzunun sayfaları olan yazılar.",
    },
    paint: {
      accent: "label2",
      ink: "ink",
      label: "ivory",
      sleeve: "ivory",
    },
    slug: "instrument",
    title: { en: "Instrument", tr: "Instrument" },
  },
];
