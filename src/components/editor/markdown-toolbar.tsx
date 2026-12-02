"use client";
import type { RefObject } from "react";
import { Bold, ChevronDown, Code, Code2, Heading, Italic, Link2, List, ListOrdered, Quote, Strikethrough } from "@/components/icons";
import { DropdownMenu } from "@/components/kit/menu";
import { useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import { codeBlock, heading, link, prefixLines, wrapInline, type Edit } from "@/lib/md-format";
import { cn } from "@/lib/utils";
import { toolBtnCls } from "./toolbar";

/** Applies a pure edit to a controlled textarea and restores the selection after React re-renders, so the caret never jumps. */
export function applyEdit(ta: HTMLTextAreaElement | null, onChange: (v: string) => void, fn: (text: string, start: number, end: number) => Edit) {
  if (!ta) return;
  const r = fn(ta.value, ta.selectionStart, ta.selectionEnd);
  onChange(r.text);
  requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(r.start, r.end); });
}

/** Keyboard shortcuts for the Markdown textarea (⌘/Ctrl + B / I / K / E). Returns true when handled. */
export function markdownShortcut(e: React.KeyboardEvent<HTMLTextAreaElement>, onChange: (v: string) => void): boolean {
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return false;
  const ta = e.currentTarget;
  const k = e.key.toLowerCase();
  const map: Record<string, (t: string, s: number, n: number) => Edit> = {
    b: (t, s, n) => wrapInline(t, s, n, "**"), i: (t, s, n) => wrapInline(t, s, n, "*"), e: (t, s, n) => wrapInline(t, s, n, "`"), k: link,
  };
  const fn = map[k];
  if (!fn) return false;
  e.preventDefault();
  applyEdit(ta, onChange, fn);
  return true;
}

function Btn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-label={label} title={label} onMouseDown={(e) => e.preventDefault()} onClick={onClick} className={toolBtnCls}>{children}</button>;
}

/** Formatting bar for the raw Markdown mode: same actions as the visual toolbar, written as Markdown around the selection. */
export function MarkdownToolbar({ textarea, onChange }: { textarea: RefObject<HTMLTextAreaElement | null>; onChange: (v: string) => void }) {
  const { t } = useT();
  const go = (fn: (text: string, s: number, e: number) => Edit) => () => { haptic.selection(); applyEdit(textarea.current, onChange, fn); };
  return (
    <div role="toolbar" aria-label={t("ed.markdown")} className="no-scrollbar flex items-center gap-0.5 overflow-x-auto px-1.5 py-1">
      <DropdownMenu
        side="top" align="start" contentClassName="cmp-theme dark"
        trigger={<button type="button" onMouseDown={(e) => e.preventDefault()} aria-label={t("ed.heading")} className={cn(toolBtnCls, "flex w-auto items-center gap-0.5 px-2")}><Heading className="size-[18px]" /><ChevronDown className="size-3 opacity-60" /></button>}
        items={([1, 2, 3] as const).map((l) => ({ label: t(`ed.h${l}` as "ed.h1"), onSelect: () => applyEdit(textarea.current, onChange, (x, s, n) => heading(x, s, n, l)) }))}
      />
      <span aria-hidden className="mx-0.5 h-4 w-px shrink-0 bg-white/10" />
      <Btn label={t("ed.bold")} onClick={go((x, s, n) => wrapInline(x, s, n, "**"))}><Bold className="size-[18px]" /></Btn>
      <Btn label={t("ed.italic")} onClick={go((x, s, n) => wrapInline(x, s, n, "*"))}><Italic className="size-[18px]" /></Btn>
      <Btn label={t("ed.strike")} onClick={go((x, s, n) => wrapInline(x, s, n, "~~"))}><Strikethrough className="size-[18px]" /></Btn>
      <Btn label={t("ed.code")} onClick={go((x, s, n) => wrapInline(x, s, n, "`"))}><Code className="size-[18px]" /></Btn>
      <Btn label={t("ed.link")} onClick={go(link)}><Link2 className="size-[18px]" /></Btn>
      <span aria-hidden className="mx-0.5 h-4 w-px shrink-0 bg-white/10" />
      <Btn label={t("ed.quote")} onClick={go((x, s, n) => prefixLines(x, s, n, "> "))}><Quote className="size-[18px]" /></Btn>
      <Btn label={t("ed.bullet")} onClick={go((x, s, n) => prefixLines(x, s, n, "- "))}><List className="size-[18px]" /></Btn>
      <Btn label={t("ed.ordered")} onClick={go((x, s, n) => prefixLines(x, s, n, "", true))}><ListOrdered className="size-[18px]" /></Btn>
      <span aria-hidden className="mx-0.5 h-4 w-px shrink-0 bg-white/10" />
      <Btn label={t("ed.codeblock")} onClick={go(codeBlock)}><Code2 className="size-[18px]" /></Btn>
    </div>
  );
}
