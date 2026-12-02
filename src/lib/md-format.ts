/**
 * Pure Markdown formatting for a plain <textarea>: every function takes the text and the selection and returns the
 * new text plus the selection to restore, so the caret never jumps. Used by the Markdown mode toolbar and shortcuts.
 */
export type Edit = { text: string; start: number; end: number };

/** Wraps the selection in `open`/`close` (toggles off when already wrapped). With no selection, inserts a placeholder-free pair and puts the caret between. */
export function wrapInline(text: string, start: number, end: number, open: string, close = open): Edit {
  const before = text.slice(0, start), sel = text.slice(start, end), after = text.slice(end);
  if (sel && sel.startsWith(open) && sel.endsWith(close) && sel.length >= open.length + close.length) {
    const inner = sel.slice(open.length, sel.length - close.length);
    return { text: before + inner + after, start, end: start + inner.length };
  }
  if (before.endsWith(open) && after.startsWith(close)) {
    return { text: before.slice(0, -open.length) + sel + after.slice(close.length), start: start - open.length, end: end - open.length };
  }
  return { text: before + open + sel + close + after, start: start + open.length, end: end + open.length };
}

/** Lines touched by the selection: [from, to) offsets of whole lines. */
function lineRange(text: string, start: number, end: number): [number, number] {
  const from = text.lastIndexOf("\n", start - 1) + 1;
  const nl = text.indexOf("\n", end);
  return [from, nl === -1 ? text.length : nl];
}

/** Prefixes every selected line (toggle). `ordered` numbers them 1., 2., … */
export function prefixLines(text: string, start: number, end: number, prefix: string, ordered = false): Edit {
  const [from, to] = lineRange(text, start, end);
  const lines = text.slice(from, to).split("\n");
  const marker = ordered ? /^\d+\.\s/ : new RegExp("^" + prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const allOn = lines.every((l) => marker.test(l));
  // Quotes stack on top of other markers; lists and headings replace each other.
  const replaceable = prefix === "> " ? /^$/ : /^(#{1,6}\s|[-*]\s|\d+\.\s)/;
  const out = lines.map((l, i) => (allOn ? l.replace(marker, "") : (ordered ? `${i + 1}. ` : prefix) + l.replace(replaceable, "")));
  const body = out.join("\n");
  const delta = body.length - (to - from);
  const firstDelta = out[0].length - lines[0].length;
  return { text: text.slice(0, from) + body + text.slice(to), start: Math.max(from, start + firstDelta), end: end + delta };
}

/** Sets or clears a heading level on the selected lines. */
export function heading(text: string, start: number, end: number, level: 1 | 2 | 3): Edit {
  return prefixLines(text, start, end, "#".repeat(level) + " ");
}

/** Fenced code block around the selection (or an empty block with the caret inside). */
export function codeBlock(text: string, start: number, end: number): Edit {
  const before = text.slice(0, start), sel = text.slice(start, end), after = text.slice(end);
  const lead = before === "" || before.endsWith("\n") ? "" : "\n";
  const tail = after === "" || after.startsWith("\n") ? "" : "\n";
  const open = lead + "```\n";
  const close = "\n```" + tail;
  const caret = before.length + open.length;
  return { text: before + open + sel + close + after, start: caret, end: caret + sel.length };
}

/** `[selection](https://)` with the URL selected so it can be typed over; a selected URL becomes the link target. */
export function link(text: string, start: number, end: number): Edit {
  const before = text.slice(0, start), sel = text.slice(start, end), after = text.slice(end);
  if (/^https?:\/\/\S+$/.test(sel)) {
    const out = `[](${sel})`;
    return { text: before + out + after, start: start + 1, end: start + 1 };
  }
  const label = sel || "";
  const url = "https://";
  const out = `[${label}](${url})`;
  const urlStart = start + label.length + 3;
  return { text: before + out + after, start: urlStart, end: urlStart + url.length };
}
