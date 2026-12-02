"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import { Markdown as MarkdownExt } from "@tiptap/markdown";
import { Placeholder, CharacterCount } from "@tiptap/extensions";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import Image from "@tiptap/extension-image";
import { CodeBlockLowlight } from "@tiptap/extension-code-block-lowlight";
import { common, createLowlight } from "lowlight";
import { AnimatePresence, motion } from "motion/react";
import { Bold, ClipboardCopy, Code, Eraser, Eye, FileCode, Italic, Pencil, Quote, Strikethrough, TextSelect, Type, Link2 } from "@/components/icons";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Combobox } from "@/components/kit/combobox";
import { ContextMenuArea, type MenuEntry } from "@/components/kit/menu";
import { Markdown } from "@/components/markdown/markdown";
import { useT } from "@/i18n";
import { haptic } from "@/lib/haptics";
import { BLOCK_COMMANDS } from "./commands";
import { EditorToolbar, ToolButton, UrlPopover } from "./toolbar";

const lowlight = createLowlight(common);
const LANGS = ["typescript", "javascript", "tsx", "jsx", "json", "bash", "python", "go", "rust", "sql", "css", "html", "swift", "kotlin", "yaml", "markdown"];
const MAX = 8000;

type Mode = "write" | "markdown" | "preview";
type Slash = { from: number; query: string; top: number; left: number } | null;

/**
 * WYSIWYG editor that stores *pure Markdown*.
 * Write: formatted view, edit via toolbar / bubble / context / slash menus.
 * Markdown: the raw source (editable, two-way synced). Preview: how readers will see it.
 */
export function RichEditor({ value, onChange, className, toolbarHost }: {
  value: string; onChange: (md: string) => void; className?: string;
  /** where the formatting bar renders (e.g. docked above the keyboard); inline sticky bar when absent */
  toolbarHost?: HTMLElement | null;
}) {
  const { t } = useT();
  const [mode, setMode] = useState<Mode>("write");
  const [slash, setSlash] = useState<Slash>(null);
  const [slashIndex, setSlashIndex] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const slashRef = useRef<{ slash: Slash; items: typeof BLOCK_COMMANDS; index: number; pick: (i: number) => void }>({ slash: null, items: [], index: 0, pick: () => {} });
  const lastEmitted = useRef(value);

  const slashItems = useMemo(() => {
    const q = (slash?.query ?? "").toLowerCase();
    return BLOCK_COMMANDS.filter((c) => !q || c.keywords.includes(q) || t(c.key).toLowerCase().includes(q));
  }, [slash?.query, t]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ codeBlock: false, heading: { levels: [1, 2, 3] }, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer nofollow" } } }),
      CodeBlockLowlight.configure({ lowlight }),
      Placeholder.configure({ placeholder: t("ed.placeholder") }),
      CharacterCount.configure({ limit: MAX }),
      TaskList, TaskItem.configure({ nested: true }),
      Table.configure({ resizable: false }), TableRow, TableHeader, TableCell,
      Image,
      MarkdownExt,
    ],
    content: value,
    contentType: "markdown",
    editorProps: {
      attributes: { class: "rich-content", "aria-label": t("ed.write"), autocapitalize: "sentences" },
      handleKeyDown: (_v, e) => {
        const s = slashRef.current;
        if (!s.slash) return false;
        if (e.key === "ArrowDown") { setSlashIndex((i) => (i + 1) % Math.max(1, s.items.length)); return true; }
        if (e.key === "ArrowUp") { setSlashIndex((i) => (i - 1 + s.items.length) % Math.max(1, s.items.length)); return true; }
        if (e.key === "Enter" || e.key === "Tab") { if (s.items.length) { s.pick(s.index); return true; } }
        if (e.key === "Escape") { setSlash(null); return true; }
        return false;
      },
    },
    onUpdate: ({ editor: ed }) => {
      const md = ed.getMarkdown();
      lastEmitted.current = md;
      onChange(md);
      detectSlash(ed);
    },
    onSelectionUpdate: ({ editor: ed }) => detectSlash(ed),
  });

  /** Opens the slash menu when the caret is right after "/query" at the start of a text block. */
  function detectSlash(ed: Editor) {
    const { selection } = ed.state;
    if (!selection.empty) return setSlash(null);
    const $from = selection.$from;
    if ($from.parent.type.name !== "paragraph") return setSlash(null);
    const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "￼");
    const m = /^\/([\w-]*)$/.exec(before);
    if (!m) return setSlash(null);
    const coords = ed.view.coordsAtPos(selection.from);
    const box = wrap.current?.getBoundingClientRect();
    setSlash({ from: selection.from - before.length, query: m[1], top: coords.bottom - (box?.top ?? 0) + 6, left: Math.max(8, coords.left - (box?.left ?? 0)) });
    setSlashIndex(0);
  }

  const pickSlash = useCallback((i: number) => {
    const item = slashItems[i];
    if (!editor || !item || !slash) return;
    haptic.selection();
    editor.chain().focus().deleteRange({ from: slash.from, to: editor.state.selection.from }).run();
    item.run(editor);
    setSlash(null);
  }, [editor, slash, slashItems]);

  useEffect(() => { slashRef.current = { slash, items: slashItems, index: slashIndex, pick: pickSlash }; });

  // Raw-markdown edits (or external value changes) → editor.
  useEffect(() => {
    if (!editor || mode !== "write") return;
    if (value !== lastEmitted.current) { editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false }); lastEmitted.current = value; }
  }, [editor, mode, value]);

  const inCodeBlock = useEditorState({ editor, selector: ({ editor: e }) => e?.isActive("codeBlock") ?? false });
  const codeLang = useEditorState({ editor, selector: ({ editor: e }) => (e?.getAttributes("codeBlock").language as string | undefined) ?? "" });

  const run = (fn: (e: Editor) => void) => () => { if (editor) fn(editor); };
  const menu: MenuEntry[] = editor ? [
    { label: t("ed.bold"), icon: <Bold className="size-4" />, onSelect: run((e) => e.chain().focus().toggleBold().run()), checked: editor.isActive("bold") },
    { label: t("ed.italic"), icon: <Italic className="size-4" />, onSelect: run((e) => e.chain().focus().toggleItalic().run()), checked: editor.isActive("italic") },
    { label: t("ed.strike"), icon: <Strikethrough className="size-4" />, onSelect: run((e) => e.chain().focus().toggleStrike().run()), checked: editor.isActive("strike") },
    { label: t("ed.code"), icon: <Code className="size-4" />, onSelect: run((e) => e.chain().focus().toggleCode().run()), checked: editor.isActive("code") },
    { type: "separator" },
    { type: "submenu", label: t("ed.heading"), icon: <Type className="size-4" />, items: BLOCK_COMMANDS.filter((c) => ["p", "h1", "h2", "h3"].includes(c.id)).map((c) => ({ label: t(c.key), icon: c.icon, onSelect: run(c.run) })) },
    { type: "submenu", label: t("ed.lists"), icon: BLOCK_COMMANDS[4].icon, items: BLOCK_COMMANDS.filter((c) => ["ul", "ol", "task"].includes(c.id)).map((c) => ({ label: t(c.key), icon: c.icon, onSelect: run(c.run) })) },
    { type: "submenu", label: t("ed.insert"), icon: BLOCK_COMMANDS[9].icon, items: BLOCK_COMMANDS.filter((c) => ["quote", "code", "table", "hr", "img"].includes(c.id)).map((c) => ({ label: t(c.key), icon: c.icon, onSelect: run(c.run) })) },
    { type: "separator" },
    { label: t("ed.clear"), icon: <Eraser className="size-4" />, onSelect: run((e) => e.chain().focus().unsetAllMarks().clearNodes().run()) },
    { label: t("ed.selectAll"), icon: <TextSelect className="size-4" />, onSelect: run((e) => e.chain().focus().selectAll().run()) },
    { label: t("ed.copyMd"), icon: <ClipboardCopy className="size-4" />, onSelect: run((e) => { navigator.clipboard?.writeText(e.getMarkdown()); toast.success(t("ed.copied")); }) },
  ] : [];

  const bar = (
    <div className="flex h-11 items-center bg-background">
      <div role="group" aria-label={t("ed.mode")} className="flex shrink-0 items-center gap-0.5 pl-1">
        <ToolButton label={t("ed.write")} active={mode === "write"} onClick={() => setMode("write")}><Pencil className="size-[17px]" /></ToolButton>
        <ToolButton label={t("ed.markdown")} active={mode === "markdown"} onClick={() => setMode("markdown")}><FileCode className="size-[17px]" /></ToolButton>
        <ToolButton label={t("ed.preview")} active={mode === "preview"} onClick={() => setMode("preview")}><Eye className="size-[17px]" /></ToolButton>
      </div>
      <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-border" />
      {mode === "write" && editor
        ? <div className="min-w-0 flex-1"><EditorToolbar editor={editor} /></div>
        : <p className="min-w-0 flex-1 truncate px-2 text-xs text-muted-foreground">{mode === "markdown" ? t("ed.mdHint") : t("ed.preview")}</p>}
    </div>
  );

  return (
    <div className={cn("relative", className)}>
      <div className="relative">
        {/* Keep the editor mounted (state/undo history) and just hide it outside write mode. */}
        <div ref={wrap} className={cn("rich relative", mode !== "write" && "hidden")}>
          {editor && (
            <ContextMenuArea items={menu}>
              <EditorContent editor={editor} />
            </ContextMenuArea>
          )}

          {editor && (
            <BubbleMenu className="z-50" editor={editor} options={{ placement: "top", offset: 8 }} shouldShow={({ editor: e, state }) => e.isEditable && !state.selection.empty && !e.isActive("codeBlock") && !e.isActive("image")}>
              <motion.div initial={{ opacity: 0, scale: 0.85, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 520, damping: 30 }} className="flex items-center gap-0.5 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md">
                <ToolButton label={t("ed.bold")} active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="size-[17px]" /></ToolButton>
                <ToolButton label={t("ed.italic")} active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="size-[17px]" /></ToolButton>
                <ToolButton label={t("ed.strike")} active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough className="size-[17px]" /></ToolButton>
                <ToolButton label={t("ed.code")} active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()}><Code className="size-[17px]" /></ToolButton>
                <UrlPopover editor={editor} mode="link" trigger={<button type="button" aria-label={t("ed.link")} onMouseDown={(e) => e.preventDefault()} className={cn("grid size-9 shrink-0 place-items-center rounded-md hover:bg-muted", editor.isActive("link") && "bg-muted")}><Link2 className="size-[17px]" /></button>} />
                <ToolButton label={t("ed.quote")} active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote className="size-[17px]" /></ToolButton>
              </motion.div>
            </BubbleMenu>
          )}

          {/* Slash command palette */}
          <AnimatePresence>
            {slash && (
              <motion.div
                role="listbox" initial={{ opacity: 0, y: -6, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ type: "spring", stiffness: 520, damping: 34 }}
                style={{ top: slash.top, left: Math.min(slash.left, 120) }}
                className="absolute z-30 max-h-60 w-60 overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"
              >
                <p className="px-2.5 pb-1 pt-1 text-[length:calc(0.6875rem*var(--fs-scale))] font-medium uppercase tracking-wide text-muted-foreground">{t("ed.blocks")}</p>
                {slashItems.length === 0 && <p className="px-3 py-2 text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{t("ed.slashEmpty")}</p>}
                {slashItems.map((c, i) => (
                  <button
                    key={c.id} role="option" aria-selected={i === slashIndex} onMouseDown={(e) => e.preventDefault()} onClick={() => pickSlash(i)} onMouseEnter={() => setSlashIndex(i)}
                    className={cn("flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm", i === slashIndex && "bg-accent text-accent-foreground")}
                  >
                    <span className="grid size-7 place-items-center rounded-md border bg-background text-foreground">{c.icon}</span>{t(c.key)}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Code-language picker appears while the caret is inside a code block */}
          <AnimatePresence>
            {editor && inCodeBlock && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden border-t border-border/70">
                <div className="p-2"><Combobox aria-label={t("ed.lang")} placeholder={t("ed.lang")} items={LANGS.map((l) => ({ value: l, label: l }))} value={codeLang ?? ""} onValueChange={(l) => editor.chain().focus().updateAttributes("codeBlock", { language: l }).run()} /></div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {mode === "markdown" && (
          <div>
            <textarea
              value={value} onChange={(e) => onChange(e.target.value)} spellCheck={false} maxLength={MAX} aria-label={t("ed.markdown")}
              className="min-h-[28vh] w-full resize-none bg-transparent py-1 font-mono text-[length:calc(0.84375rem*var(--fs-scale))] leading-relaxed outline-none [field-sizing:content]"
            />
          </div>
        )}

        {mode === "preview" && (
          <div className="selectable min-h-[28vh] py-1">
            {value.trim() ? <Markdown content={value} /> : <p className="text-[length:calc(0.875rem*var(--fs-scale))] text-muted-foreground">{t("ed.previewEmpty")}</p>}
          </div>
        )}
      </div>

      {toolbarHost ? createPortal(bar, toolbarHost) : <div className="sticky bottom-0 border-t border-border">{bar}</div>}
    </div>
  );
}
