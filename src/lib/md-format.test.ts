import { strict as assert } from "node:assert";
import { test } from "node:test";
import { codeBlock, heading, link, prefixLines, wrapInline } from "./md-format";

test("wrapInline wraps a selection and keeps it selected", () => {
  const r = wrapInline("hello world", 6, 11, "**");
  assert.equal(r.text, "hello **world**");
  assert.equal(r.text.slice(r.start, r.end), "world");
});
test("wrapInline toggles off when the selection includes the markers", () => {
  const r = wrapInline("hello **world**", 6, 15, "**");
  assert.equal(r.text, "hello world");
  assert.equal(r.text.slice(r.start, r.end), "world");
});
test("wrapInline toggles off when the markers surround the selection", () => {
  const r = wrapInline("hello **world**", 8, 13, "**");
  assert.equal(r.text, "hello world");
  assert.equal(r.text.slice(r.start, r.end), "world");
});
test("wrapInline with an empty selection puts the caret between the markers", () => {
  const r = wrapInline("ab", 1, 1, "`");
  assert.equal(r.text, "a``b");
  assert.equal(r.start, 2); assert.equal(r.end, 2);
});
test("prefixLines quotes multiple lines and toggles back", () => {
  const on = prefixLines("a\nb\nc", 0, 3, "> ");
  assert.equal(on.text, "> a\n> b\nc");
  const off = prefixLines(on.text, 0, on.text.length - 2, "> ");
  assert.equal(off.text, "a\nb\nc");
});
test("prefixLines numbers ordered lists", () => {
  assert.equal(prefixLines("x\ny", 0, 3, "", true).text, "1. x\n2. y");
});
test("heading replaces an existing heading level", () => {
  assert.equal(heading("## Title", 0, 0, 1).text, "# Title");
  assert.equal(heading("Title", 0, 0, 2).text, "## Title");
  assert.equal(heading("## Title", 0, 0, 2).text, "Title");
});
test("codeBlock fences the selection on its own lines", () => {
  const r = codeBlock("see: const a = 1", 5, 16);
  assert.equal(r.text, "see: \n```\nconst a = 1\n```");
  assert.equal(r.text.slice(r.start, r.end), "const a = 1");
});
test("link selects the url placeholder", () => {
  const r = link("go docs now", 3, 7);
  assert.equal(r.text, "go [docs](https://) now");
  assert.equal(r.text.slice(r.start, r.end), "https://");
});
test("switching list types replaces the old marker", () => {
  assert.equal(prefixLines("- a\n- b", 0, 7, "", true).text, "1. a\n2. b");
  assert.equal(prefixLines("1. a", 0, 4, "- ").text, "- a");
});
