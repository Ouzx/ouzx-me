/**
 * Imports a design prototype as a record for the record room (`modules/home/rooms/records.ts`): a
 * copy of its single-file page in `public/records/<slug>/`, served sandboxed (`public/_headers`).
 *
 * - Google Fonts would see every visitor's address, so the faces the page needs (the subsets whose
 *   `unicode-range` covers a character in the file) are downloaded once into `fonts/` next to the
 *   copy and the stylesheet link becomes local `@font-face` rules.
 * - The artifact editor's runtime (its code highlighter, its meta tags) is dropped.
 * - Any other resource from another host stops the import: the copy must not call out.
 *
 * Run: `node scripts/records.ts <slug> <prototype.html>`. Re-running replaces the copy; check the
 * copy's words afterwards (the site no longer names the owner's city, for instance).
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const [slug, source] = process.argv.slice(2);
if (!(slug && source && /^[a-z0-9-]+$/u.test(slug))) {
  throw new Error("Usage: node scripts/records.ts <slug> <prototype.html>");
}

const out = path.resolve(import.meta.dirname, "../public/records", slug);
// Google serves woff2 only to browsers that ask like one.
const headers = {
  "user-agent":
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
};

const prototype = await readFile(source, "utf-8");
let html = prototype
  .replaceAll(
    /<!--claude-hljs-runtime-begin[\s\S]*?<!--claude-hljs-runtime-end-->/gu,
    ""
  )
  .replaceAll(/<meta name="claude:[^>]*>\n?/gu, "")
  .replaceAll(
    /<link rel="preconnect" href="https:\/\/fonts\.(?:googleapis|gstatic)\.com"[^>]*>\n?/gu,
    ""
  );

/** Every character the page can show: its markup, styles and scripts, without embedded files. */
const used = [
  ...new Set(
    [...html.replaceAll(/data:[^"')\s]+/gu, "")].map(
      (char) => char.codePointAt(0) ?? 0
    )
  ),
];
const covers = (range: string) =>
  range.split(",").some((part) => {
    const [from = "", to = from] = part.trim().replace("U+", "").split("-");
    const start = Number.parseInt(from.replace("?", "0"), 16);
    const end = Number.parseInt(to.replace("?", "F"), 16);
    return used.some((point) => point >= start && point <= end);
  });

/** A face's local file name, from its family, style, weight and subset. */
const fileName = (face: string, subset: string) => {
  const family = /font-family: '(?<value>[^']+)'/u.exec(face)?.groups?.value;
  const style = /font-style: (?<value>\w+)/u.exec(face)?.groups?.value;
  const weight = /font-weight: (?<value>[\d ]+);/u.exec(face)?.groups?.value;
  return `${[family, style, weight, subset].join("-")}.woff2`
    .toLowerCase()
    .replaceAll(/[^a-z0-9.-]+/gu, "-");
};

/** The stylesheet's faces that the page needs, each with the font file it points to. */
const facesOf = async (href: string) => {
  const response = await fetch(href.replaceAll("&amp;", "&"), { headers });
  if (!response.ok) {
    throw new Error(`${href}: ${response.status}`);
  }
  const css = await response.text();
  return [
    ...css.matchAll(
      /\/\* (?<subset>[\w-]+) \*\/\s*(?<face>@font-face \{[^}]+\})/gu
    ),
  ].flatMap(({ groups }) => {
    const face = groups?.face ?? "";
    const range = /unicode-range: (?<value>[^;]+);/u.exec(face)?.groups?.value;
    const url = /src: url\((?<value>https:[^)]+)\)/u.exec(face)?.groups?.value;
    return range && url && covers(range)
      ? [{ face, file: fileName(face, groups?.subset ?? ""), url }]
      : [];
  });
};

const links = [
  ...html.matchAll(
    /<link rel="stylesheet" href="(?<href>https:\/\/fonts\.googleapis\.com\/[^"]+)">/gu
  ),
];
const sheets = await Promise.all(
  links.map(async (link) => ({
    faces: await facesOf(link.groups?.href ?? ""),
    link: link[0],
  }))
);

// A variable font serves every weight from one file: download each file once, under the first
// face's name.
const files = new Map<string, string>();
for (const { faces } of sheets) {
  for (const face of faces) {
    if (!files.has(face.url)) {
      files.set(face.url, face.file);
    }
  }
}
await rm(out, { force: true, recursive: true });
await mkdir(path.join(out, "fonts"), { recursive: true });
await Promise.all(
  [...files].map(async ([url, file]) => {
    const font = await fetch(url, { headers });
    if (!font.ok) {
      throw new Error(`${url}: ${font.status}`);
    }
    await writeFile(
      path.join(out, "fonts", file),
      Buffer.from(await font.arrayBuffer())
    );
  })
);

for (const { faces, link } of sheets) {
  const rules = faces.map(({ face, url }) =>
    face.replace(url, `fonts/${files.get(url) ?? ""}`)
  );
  html = html.replace(
    link,
    `<style>\n/* Served next to this page instead of from Google Fonts. */\n${rules.join("\n")}\n</style>`
  );
}

// Links may lead anywhere; nothing the page loads may come from another host.
const remote = [
  ...html.matchAll(
    /<(?:link|script|img|iframe|source|video|audio)\b[^>]*\b(?:src|href)="(?<element>https?:[^"]+)"|url\(\s*["']?(?<css>https?:[^"')]+)|@import\s+["'](?<imported>https?:[^"']+)/gu
  ),
].map(({ groups }) => groups?.element ?? groups?.css ?? groups?.imported);
if (remote.length > 0) {
  throw new Error(`${slug} still loads from other hosts: ${remote.join(", ")}`);
}

await writeFile(path.join(out, "index.html"), html);
process.stdout.write(`records: ${slug} written to public/records/${slug}\n`);
