"use client";
import { isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import rehypeHighlight from "rehype-highlight";
import { Check } from "@/components/icons";
import { CodeBlock as UiCodeBlock, CodeBlockActions, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle } from "@/components/ui/code-block";
import { cn } from "@/lib/utils";
import { getTg } from "@/lib/telegram";

/** Plain text of a React node tree (used for the code "copy" button). */
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const code = isValidElement<{ className?: string; children?: ReactNode }>(children) ? children : null;
  const lang = /language-([\w-]+)/.exec(code?.props.className ?? "")?.[1] ?? "";
  const raw = textOf(children).replace(/\n$/, "");

  return (
    <UiCodeBlock className="code-block my-0">
      <CodeBlockHeader>
        <CodeBlockTitle className="font-mono">{lang || "code"}</CodeBlockTitle>
        <CodeBlockActions><CodeBlockCopyButton value={raw} /></CodeBlockActions>
      </CodeBlockHeader>
      <pre tabIndex={0} aria-label="code" className="overflow-x-auto p-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">{children}</pre>
    </UiCodeBlock>
  );
}

const openLink = (href: string) => {
  const tg = getTg();
  if (/^https?:\/\/t\.me\//.test(href) && tg?.openTelegramLink) tg.openTelegramLink(href);
  else window.open(href, "_blank", "noopener,noreferrer");
};

const components: Components = {
  h1: (p) => <h1 className="mt-6 text-[length:calc(1.375rem*var(--fs-scale)*var(--hs))] font-semibold leading-tight tracking-tight first:mt-0" {...p} />,
  h2: (p) => <h2 className="mt-5 text-[length:calc(1.1875rem*var(--fs-scale)*var(--hs))] font-semibold leading-tight tracking-tight first:mt-0" {...p} />,
  h3: (p) => <h3 className="mt-4 text-[length:calc(1.0625rem*var(--fs-scale)*var(--hs))] font-semibold leading-snug first:mt-0" {...p} />,
  h4: (p) => <h4 className="mt-4 text-[length:calc(0.96875rem*var(--fs-scale))] font-semibold first:mt-0" {...p} />,
  h5: (p) => <h5 className="mt-2 text-[length:calc(0.90625rem*var(--fs-scale))] font-semibold" {...p} />,
  h6: (p) => <h6 className="mt-2 text-[length:calc(0.8125rem*var(--fs-scale))] font-semibold uppercase tracking-wide text-muted-foreground" {...p} />,
  p: (p) => <p {...p} />,
  a: ({ href = "", children }) => (
    <a href={href} onClick={(e) => { e.preventDefault(); openLink(href); }} className="font-medium text-foreground underline decoration-border-strong underline-offset-2 transition-colors hover:decoration-foreground">{children}</a>
  ),
  strong: (p) => <strong className="font-semibold" {...p} />,
  em: (p) => <em className="italic" {...p} />,
  del: (p) => <del className="text-subtle" {...p} />,
  ul: ({ className, ...p }) => <ul className={cn("list-disc space-y-1 pl-5 marker:text-subtle", className?.includes("contains-task-list") && "list-none pl-1", className)} {...p} />,
  ol: (p) => <ol className="list-decimal space-y-1 pl-5 marker:text-subtle" {...p} />,
  li: ({ className, ...p }) => <li className={cn("pl-0.5", className?.includes("task-list-item") && "flex items-start gap-2")} {...p} />,
  input: ({ type, checked }) => type === "checkbox"
    ? <span aria-hidden className={cn("mt-[3px] grid size-4 shrink-0 place-items-center rounded-md border", checked ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50")}>{checked && <Check className="size-3" />}</span>
    : null,
  blockquote: (p) => <blockquote className="border-l-2 border-border-strong py-0.5 pl-3.5 text-text-2" {...p} />,
  hr: () => <hr className="border-border" />,
  img: ({ src, alt }) => (
    // eslint-disable-next-line @next/next/no-img-element -- user-provided markdown images (arbitrary hosts)
    <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" className="max-h-96 w-full rounded-md border border-border object-cover" />
  ),
  table: (p) => <div className="overflow-x-auto rounded-md border border-border"><table className="w-full border-collapse text-[length:calc(0.875rem*var(--fs-scale))]" {...p} /></div>,
  thead: (p) => <thead className="bg-secondary" {...p} />,
  th: (p) => <th className="border-b border-border px-3 py-2 text-left font-semibold" {...p} />,
  td: (p) => <td className="border-t border-border/70 px-3 py-2 align-top" {...p} />,
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  code: ({ className, children, ...p }) =>
    className ? <code className={cn(className, "!bg-transparent !p-0")} {...p}>{children}</code>
      : <code className="rounded-sm border border-border bg-secondary px-1 py-px font-mono text-[0.88em]" {...p}>{children}</code>,
};

/** GitHub-flavoured Markdown renderer: headings, emphasis, lists, task lists, tables, images, links, highlighted code. */
export function Markdown({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn("prose-body text-[length:calc(0.9375rem*var(--fs-scale))] [overflow-wrap:anywhere]", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]} components={components} urlTransform={(u) => (/^(https?:|mailto:|tel:|#|\/)/i.test(u) ? u : "")}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
