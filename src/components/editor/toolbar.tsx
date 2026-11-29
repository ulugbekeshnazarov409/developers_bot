"use client";
import { useState } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import { motion } from "motion/react";
import {
  Bold, ChevronDown, Code, Code2, Heading, Image as ImageIcon, Italic, Link2, Link2Off, List, ListChecks, ListOrdered, Minus, Quote, Redo2, Smile, Strikethrough, Table as TableIcon, Undo2,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { DropdownMenu } from "@/components/kit/menu";
import { Popover } from "@/components/kit/popover";
import { haptic } from "@/lib/haptics";
import { useT } from "@/i18n";
import { EmojiPicker } from "./emoji-picker";

export function ToolButton({ label, active, disabled, onClick, children }: { label: string; active?: boolean; disabled?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <motion.button
      type="button" aria-label={label} aria-pressed={active} disabled={disabled} whileTap={{ scale: 0.82 }}
      onMouseDown={(e) => e.preventDefault()} /* keep editor focus + selection */
      onClick={() => { haptic.selection(); onClick?.(); }}
      className={cn("grid size-10 shrink-0 place-items-center rounded-xl transition-colors disabled:opacity-30", active ? "bg-primary text-primary-foreground" : "text-foreground active:bg-secondary")}
    >
      {children}
    </motion.button>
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
          <input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" placeholder={mode === "link" ? t("ed.linkUrl") : t("ed.imageUrl")} className="h-10 min-w-0 flex-1 rounded-xl bg-secondary px-3 text-[length:calc(0.9375rem*var(--fs-scale))] outline-none placeholder:text-muted-foreground" />
          <Button type="submit" size="sm" noHaptic>{t("ed.apply")}</Button>
        </form>
      )}
    </Popover>
  );
}

export function EditorToolbar({ editor }: { editor: Editor }) {
  const { t } = useT();
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"), italic: e.isActive("italic"), strike: e.isActive("strike"), code: e.isActive("code"), link: e.isActive("link"),
      quote: e.isActive("blockquote"), ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), task: e.isActive("taskList"), codeBlock: e.isActive("codeBlock"),
      h1: e.isActive("heading", { level: 1 }), h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }),
      canUndo: e.can().undo(), canRedo: e.can().redo(),
    }),
  });
  const heading = s.h1 ? "H1" : s.h2 ? "H2" : s.h3 ? "H3" : null;
  const c = () => editor.chain().focus();

  return (
    <div className="flex items-center gap-0.5 overflow-x-auto px-1.5 py-1.5 [scrollbar-width:none]">
      <DropdownMenu
        side="top" align="start"
        trigger={
          <button type="button" onMouseDown={(e) => e.preventDefault()} aria-label={t("ed.heading")} className={cn("flex h-10 shrink-0 items-center gap-1 rounded-xl px-2.5 text-[length:calc(0.875rem*var(--fs-scale))] font-semibold active:bg-secondary", heading && "bg-primary/12 text-primary")}>
            <Heading className="size-[18px]" /> {heading ?? ""} <ChevronDown className="size-3.5 opacity-60" />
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
        : <UrlPopover editor={editor} mode="link" trigger={<button type="button" aria-label={t("ed.link")} onMouseDown={(e) => e.preventDefault()} className="grid size-10 shrink-0 place-items-center rounded-xl active:bg-secondary"><Link2 className="size-[18px]" /></button>} />}
      <Sep />
      <ToolButton label={t("ed.quote")} active={s.quote} onClick={() => c().toggleBlockquote().run()}><Quote className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.bullet")} active={s.ul} onClick={() => c().toggleBulletList().run()}><List className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.ordered")} active={s.ol} onClick={() => c().toggleOrderedList().run()}><ListOrdered className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.task")} active={s.task} onClick={() => c().toggleTaskList().run()}><ListChecks className="size-[18px]" /></ToolButton>
      <Sep />
      <ToolButton label={t("ed.codeblock")} active={s.codeBlock} onClick={() => c().toggleCodeBlock().run()}><Code2 className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.table")} onClick={() => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><TableIcon className="size-[18px]" /></ToolButton>
      <UrlPopover editor={editor} mode="image" trigger={<button type="button" aria-label={t("ed.image")} onMouseDown={(e) => e.preventDefault()} className="grid size-10 shrink-0 place-items-center rounded-xl active:bg-secondary"><ImageIcon className="size-[18px]" /></button>} />
      <ToolButton label={t("ed.divider")} onClick={() => c().setHorizontalRule().run()}><Minus className="size-[18px]" /></ToolButton>
      <Popover
        trigger={<button type="button" aria-label={t("ed.emoji")} onMouseDown={(e) => e.preventDefault()} className="grid size-10 shrink-0 place-items-center rounded-xl active:bg-secondary"><Smile className="size-[18px]" /></button>}
        align="end"
      >
        {(close) => <EmojiPicker onPick={(e) => { c().insertContent(e).run(); close(); }} />}
      </Popover>
      <Sep />
      <ToolButton label={t("ed.undo")} disabled={!s.canUndo} onClick={() => c().undo().run()}><Undo2 className="size-[18px]" /></ToolButton>
      <ToolButton label={t("ed.redo")} disabled={!s.canRedo} onClick={() => c().redo().run()}><Redo2 className="size-[18px]" /></ToolButton>
    </div>
  );
}

const Sep = () => <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />;

