import type { Editor } from "@tiptap/react";
import { Code2, Heading1, Heading2, Heading3, ListChecks, ListOrdered, List, Minus, Quote, Table as TableIcon, Type, Image as ImageIcon } from "@/components/icons";
import type { Key } from "@/i18n";

export type BlockCommand = { id: string; key: Key; keywords: string; icon: React.ReactNode; run: (e: Editor) => void };

/** Block-level commands shared by the slash menu and the "Insert" context-menu submenu. */
export const BLOCK_COMMANDS: BlockCommand[] = [
  { id: "p", key: "ed.paragraph", keywords: "text paragraph plain", icon: <Type className="size-[18px]" />, run: (e) => e.chain().focus().setParagraph().run() },
  { id: "h1", key: "ed.h1", keywords: "heading title h1 sarlavha", icon: <Heading1 className="size-[18px]" />, run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run() },
  { id: "h2", key: "ed.h2", keywords: "heading h2 sarlavha", icon: <Heading2 className="size-[18px]" />, run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { id: "h3", key: "ed.h3", keywords: "heading h3 sarlavha", icon: <Heading3 className="size-[18px]" />, run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { id: "ul", key: "ed.bullet", keywords: "bullet list ul royxat", icon: <List className="size-[18px]" />, run: (e) => e.chain().focus().toggleBulletList().run() },
  { id: "ol", key: "ed.ordered", keywords: "numbered ordered list ol raqam", icon: <ListOrdered className="size-[18px]" />, run: (e) => e.chain().focus().toggleOrderedList().run() },
  { id: "task", key: "ed.task", keywords: "task todo checklist vazifa", icon: <ListChecks className="size-[18px]" />, run: (e) => e.chain().focus().toggleTaskList().run() },
  { id: "quote", key: "ed.quote", keywords: "quote blockquote iqtibos", icon: <Quote className="size-[18px]" />, run: (e) => e.chain().focus().toggleBlockquote().run() },
  { id: "code", key: "ed.codeblock", keywords: "code block snippet kod", icon: <Code2 className="size-[18px]" />, run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { id: "table", key: "ed.table", keywords: "table grid jadval", icon: <TableIcon className="size-[18px]" />, run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { id: "hr", key: "ed.divider", keywords: "divider hr line ajratgich", icon: <Minus className="size-[18px]" />, run: (e) => e.chain().focus().setHorizontalRule().run() },
  { id: "img", key: "ed.image", keywords: "image picture rasm", icon: <ImageIcon className="size-[18px]" />, run: (e) => { const url = window.prompt("URL"); if (url) e.chain().focus().setImage({ src: url }).run(); } },
];
