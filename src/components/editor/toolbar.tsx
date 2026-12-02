"use client";
import { useState } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  Bold, ChevronDown, Code, Code2, Eraser, Heading, Image as ImageIcon, Italic, Link2, Link2Off, List, ListChecks, ListOrdered, MoreHorizontal, Minus, Quote, Redo2, Smile, Strikethrough, Table as TableIcon, Undo2,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu } from "@/components/kit/menu";
import { Popover } from "@/components/kit/popover";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";
import { EmojiPicker } from "./emoji-picker";

export function ToolButton({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Toggle aria-label={label} pressed={!!active} disabled={disabled} className="size-9 shrink-0 rounded-md p-0 text-text-2 hover:bg-muted data-pressed:bg-primary/15! data-pressed:text-primary!" onMouseDown={(e) => e.preventDefault()} /* keep editor focus + selection */ onPressedChange={() => { haptic.selection(); onClick?.(); }} />}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

/** URL entry popover used for links and images. */
export function UrlPopover({ editor, mode, trigger }: { editor: Editor; mode: "link" | "image"; trigger: React.ReactElement }) {
  const { t } = useT();
  const [url, setUrl] = useState("");
  const [open, setOpen] = useState(false);
  const apply = (close: () => void) => {
    const href = url.trim();
    if (!href) return;
    const safe = /^(https?:\/\/|mailto:|tel:)/i.test(href) ? href : `https://${href}`;
    if (mode === "link") editor.chain().focus().extendMarkRange("link").setLink({ href: safe }).run();
    else editor.chain().focus().setImage({ src: safe }).run();
    setUrl(""); close();
  };
  return (
    <Popover
      trigger={trigger} open={open}
      onOpenChange={(o) => { setOpen(o); if (o) setUrl(mode === "link" ? ((editor.getAttributes("link").href as string | undefined) ?? "") : ""); }}
    >
      {(close) => (
        <form onSubmit={(e) => { e.preventDefault(); apply(close); }} className="flex w-[min(300px,calc(100vw-2rem))] items-center gap-2 p-2.5">
          <Input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" placeholder={mode === "link" ? t("ed.linkUrl") : t("ed.imageUrl")} aria-label={mode === "link" ? t("ed.linkUrl") : t("ed.imageUrl")} className="min-w-0 flex-1" />
          <Button type="submit" size="sm" noHaptic>{t("ed.apply")}</Button>
        </form>
      )}
    </Popover>
  );
}

/** Shared look for toolbar buttons that aren't Toggles (popover / menu triggers). */
export const toolBtnCls = "grid size-9 shrink-0 place-items-center rounded-md text-text-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring";

type MoreView = "menu" | "image" | "emoji";

/** Secondary tools in one compact popover: lists/blocks, image URL, emoji, history, clear formatting. */
function MorePanel({ editor, close }: { editor: Editor; close: () => void }) {
  const { t } = useT();
  const [view, setView] = useState<MoreView>("menu");
  const [url, setUrl] = useState("");
  const c = () => editor.chain().focus();
  const run = (fn: () => void) => () => { haptic.selection(); fn(); close(); };
  if (view === "emoji") return <EmojiPicker onPick={(e) => { c().insertContent(e).run(); close(); }} />;
  if (view === "image") {
    return (
      <form
        onSubmit={(e) => { e.preventDefault(); const href = url.trim(); if (!href) return; c().setImage({ src: /^https?:\/\//i.test(href) ? href : `https://${href}` }).run(); close(); }}
        className="flex w-[min(300px,calc(100vw-2rem))] items-center gap-2 p-2.5"
      >
        <Input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" placeholder={t("ed.imageUrl")} aria-label={t("ed.imageUrl")} className="min-w-0 flex-1" />
        <Button type="submit" size="sm" noHaptic>{t("ed.apply")}</Button>
      </form>
    );
  }
  const items: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }[] = [
    { icon: <ListChecks />, label: t("ed.task"), onClick: run(() => c().toggleTaskList().run()) },
    { icon: <TableIcon />, label: t("ed.table"), onClick: run(() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()) },
    { icon: <Minus />, label: t("ed.divider"), onClick: run(() => c().setHorizontalRule().run()) },
    { icon: <ImageIcon />, label: t("ed.image"), onClick: () => setView("image") },
    { icon: <Smile />, label: t("ed.emoji"), onClick: () => setView("emoji") },
    { icon: <Eraser />, label: t("ed.clear"), onClick: run(() => c().unsetAllMarks().clearNodes().run()) },
    { icon: <Undo2 />, label: t("ed.undo"), disabled: !editor.can().undo(), onClick: run(() => c().undo().run()) },
    { icon: <Redo2 />, label: t("ed.redo"), disabled: !editor.can().redo(), onClick: run(() => c().redo().run()) },
  ];
  return (
    <div className="grid w-[min(272px,calc(100vw-2rem))] grid-cols-4 gap-1 p-2">
      {items.map((it) => (
        <button key={it.label} type="button" disabled={it.disabled} onMouseDown={(e) => e.preventDefault()} onClick={it.onClick}
          className="flex h-14 flex-col items-center justify-center gap-1 rounded-lg text-text-2 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35 [&_svg]:size-[18px]">
          {it.icon}<span className="max-w-full truncate px-0.5 text-[10px] leading-none">{it.label}</span>
        </button>
      ))}
    </div>
  );
}

/** Compact formatting bar: primary marks and blocks inline, everything else under "more". Scrolls sideways only if it must. */
export function EditorToolbar({ editor }: { editor: Editor }) {
  const { t } = useT();
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), strike: e.isActive("strike"), code: e.isActive("code"), link: e.isActive("link"),
      quote: e.isActive("blockquote"), ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), codeBlock: e.isActive("codeBlock"),
      h1: e.isActive("heading", { level: 1 }), h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }),
    }),
  });
  const heading = s.h1 ? "H1" : s.h2 ? "H2" : s.h3 ? "H3" : null;
  const c = () => editor.chain().focus();

  return (
    <div role="toolbar" aria-label={t("ed.write")} className="no-scrollbar flex items-center gap-0.5 overflow-x-auto px-1.5 py-1">
      <DropdownMenu
        side="top" align="start"
        trigger={
          <button type="button" onMouseDown={(e) => e.preventDefault()} aria-label={t("ed.heading")} className={cn(toolBtnCls, "flex w-auto items-center gap-0.5 px-2 text-sm font-semibold", heading && "bg-primary/15 text-primary")}>
            <Heading className="size-[18px]" />{heading && <span className="text-xs">{heading}</span>}<ChevronDown className="size-3 opacity-60" />
          </button>
        }
        items={[
          { label: t("ed.paragraph"), checked: !heading, onSelect: () => c().setParagraph().run() },
          { label: t("ed.h1"), checked: s.h1, onSelect: () => c().toggleHeading({ level: 1 }).run() },
          { label: t("ed.h2"), checked: s.h2, onSelect: () => c().toggleHeading({ level: 2 }).run() },
          { label: t("ed.h3"), checked: s.h3, onSelect: () => c().toggleHeading({ level: 3 }).run() },
        ]}
      />
      <Sep />
      <ToolButton label={t("ed.bold")} active={s.bold} onClick={() => c().toggleBold().run()}><Bold className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.italic")} active={s.italic} onClick={() => c().toggleItalic().run()}><Italic className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.strike")} active={s.strike} onClick={() => c().toggleStrike().run()}><Strikethrough className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.code")} active={s.code} onClick={() => c().toggleCode().run()}><Code className="size-[18px]" /></ToolButton>
      {s.link
        ? <ToolButton label={t("ed.unlink")} active onClick={() => c().extendMarkRange("link").unsetLink().run()}><Link2Off className="size-[18px]" /></ToolButton>
        : <UrlPopover editor={editor} mode="link" trigger={<button type="button" aria-label={t("ed.link")} onMouseDown={(e) => e.preventDefault()} className={toolBtnCls}><Link2 className="size-[18px]" /></button>} />}
      <Sep />
      <ToolButton label={t("ed.quote")} active={s.quote} onClick={() => c().toggleBlockquote().run()}><Quote className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.bullet")} active={s.ul} onClick={() => c().toggleBulletList().run()}><List className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.ordered")} active={s.ol} onClick={() => c().toggleOrderedList().run()}><ListOrdered className="size-[18px]" /></ToolButton>
      <Sep />
      <ToolButton label={t("ed.codeblock")} active={s.codeBlock} onClick={() => c().toggleCodeBlock().run()}><Code2 className="size-[18px]" /></ToolButton>
      <Popover
        side="top" align="end"
        trigger={<button type="button" aria-label={t("composer.more")} onMouseDown={(e) => e.preventDefault()} className={toolBtnCls}><MoreHorizontal className="size-[18px]" /></button>}
      >
        {(close) => <MorePanel editor={editor} close={close} />}
      </Popover>
    </div>
  );
}

const Sep = () => <span aria-hidden className="mx-0.5 h-4 w-px shrink-0 bg-white/10" />;
