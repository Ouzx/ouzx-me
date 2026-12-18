import { escapeHtml } from "./extensions.ts";

/** One line of a plain-text tree: its text, the lines that run on under it, and its children. */
interface TreeNode {
  text: string;
  notes: string[];
  kids: TreeNode[];
}

/** A branch line: its rails (`│   ` or four spaces a level), then `├── ` or `└── ` and its text. */
const BRANCH = /^(?<rails>(?:│ {3}| {4})*)[├└]── (?<text>.*)$/u;

/** Text with its `code` spans, escaped. */
const inline = (text: string) =>
  escapeHtml(text).replaceAll(/`(?<code>[^`]+)`/gu, "<code>$<code></code>");

const item = ({ text, notes, kids }: TreeNode): string => {
  const arrow = text.indexOf(" → ");
  const name = arrow === -1 ? text : text.slice(0, arrow);
  const desc =
    arrow === -1
      ? ""
      : ` <span class="tree-desc"><span aria-hidden="true">· </span>${inline(text.slice(arrow + 3))}</span>`;
  const below = notes
    .map((note) => `<span class="tree-note">${inline(note)}</span>`)
    .join("");
  const list = kids.length ? `<ul>${kids.map(item).join("")}</ul>` : "";
  return `<li><div class="tree-node"><span class="tree-name">${inline(name)}</span>${desc}${below}</div>${list}</li>`;
};

/**
 * A `tree` code block (a plain-text tree as treefy writes one: `├──`, `└──`, `│`) as nested lists,
 * each node its name and, after ` → `, what it says; a line with no branch runs on under the node
 * above it. The skin draws the rails, so the HTML stays plain and readable without CSS, in a feed
 * too. Undefined when the text isn't a tree (no root, or a level skipped): it stays a code block.
 */
export const renderTree = (code: string): string | undefined => {
  const roots: TreeNode[] = [];
  // The open node at each depth, the root's 0
  const path: TreeNode[] = [];
  for (const line of code.split("\n")) {
    const branch = BRANCH.exec(line)?.groups;
    if (branch) {
      const depth = (branch.rails?.length ?? 0) / 4 + 1;
      const parent = path[depth - 1];
      if (!parent) {
        return undefined;
      }
      const node = { kids: [], notes: [], text: branch.text?.trim() ?? "" };
      parent.kids.push(node);
      path.length = depth;
      path.push(node);
    } else if (/^[^\s│]/u.test(line)) {
      const node = { kids: [], notes: [], text: line.trim() };
      roots.push(node);
      path.length = 0;
      path.push(node);
    } else if (line.replaceAll(/[\s│]/gu, "")) {
      // A line that runs on under the node above it; with no node above, the text isn't a tree
      const above = path.at(-1);
      if (!above) {
        return undefined;
      }
      above.notes.push(line.replace(/^[\s│]+/u, "").trim());
    }
  }
  return roots.length
    ? `<ul class="tree">${roots.map(item).join("")}</ul>`
    : undefined;
};
