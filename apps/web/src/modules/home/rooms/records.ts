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
 * One record in the record room: a design prototype the owner made and didn't use. Its page is a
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
  readonly art: "bars" | "dial" | "dither" | "wave";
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

/** Newest first: the record room shows the first three face out and plays the first one. */
export const records: readonly DesignRecord[] = [
  {
    art: "wave",
    date: "2026-11-12",
    for: "ouzx.me",
    note: {
      en: "Every picture is a dark screen, and the wall around it glows in the colours of its edges.",
      tr: "Her görsel karanlık bir ekran; çevresindeki duvar, ekranın kenarlarındaki renklerle parlıyor.",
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
];
