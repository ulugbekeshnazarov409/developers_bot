"use client";
import { isValidElement, useState, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { getTg } from "@/lib/telegram";
import { useT } from "@/i18n";
import "./hljs.css";

/** Plain text of a React node tree (used for the code "copy" button). */
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const code = isValidElement<{ className?: string; children?: ReactNode }>(children) ? children : null;
  const lang = /language-([\w-]+)/.exec(code?.props.className ?? "")?.[1] ?? "";
  const raw = textOf(children).replace(/\n$/, "");

  return (
    <div className="not-prose my-3 overflow-hidden rounded-xl bg-[oklch(0.16_0.02_275)] text-[oklch(0.93_0.01_275)] ring-1 ring-white/10">
      <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2 text-xs text-white/50">
        <span className="flex items-center gap-1.5 font-mono"><span className="size-2 rounded-full bg-red-400/80" /><span className="size-2 rounded-full bg-amber-400/80" /><span className="size-2 rounded-full bg-emerald-400/80" /><span className="ml-1.5">{lang || "code"}</span></span>
        <button
          onClick={() => { navigator.clipboard?.writeText(raw); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          className="flex items-center gap-1.5 transition-colors hover:text-white"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? t("md.copied") : t("md.copy")}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed [&_code]:!rounded-none [&_code]:!bg-transparent [&_code]:!p-0 [&_code]:!text-inherit [&_code]:!text-[inherit]">{children}</pre>
    </div>
  );
}

const openLink = (href: string) => {
  const tg = getTg();
  if (/^https?:\/\/t\.me\//.test(href) && tg?.openTelegramLink) tg.openTelegramLink(href);
  else window.open(href, "_blank", "noopener,noreferrer");
};

const components: Components = {
  h1: (p) => <h1 className="mb-1 mt-4 text-[22px] font-bold leading-tight tracking-tight first:mt-0" {...p} />,
  h2: (p) => <h2 className="mb-1 mt-4 text-[19px] font-bold leading-tight tracking-tight first:mt-0" {...p} />,
  h3: (p) => <h3 className="mb-1 mt-3 text-[17px] font-semibold leading-snug first:mt-0" {...p} />,
  h4: (p) => <h4 className="mb-0.5 mt-3 text-[15.5px] font-semibold first:mt-0" {...p} />,
  h5: (p) => <h5 className="mt-2 text-[14.5px] font-semibold" {...p} />,
  h6: (p) => <h6 className="mt-2 text-[13px] font-semibold uppercase tracking-wide text-muted-foreground" {...p} />,
  p: (p) => <p className="my-2 first:mt-0 last:mb-0" {...p} />,
  a: ({ href = "", children }) => (
    <a href={href} onClick={(e) => { e.preventDefault(); openLink(href); }} className="font-medium text-primary underline decoration-primary/40 underline-offset-2">{children}</a>
  ),
  strong: (p) => <strong className="font-semibold" {...p} />,
  em: (p) => <em className="italic" {...p} />,
  del: (p) => <del className="text-muted-foreground" {...p} />,
  ul: ({ className, ...p }) => <ul className={cn("my-2 list-disc space-y-1 pl-5 marker:text-primary", className?.includes("contains-task-list") && "list-none pl-1", className)} {...p} />,
  ol: (p) => <ol className="my-2 list-decimal space-y-1 pl-5 marker:font-semibold marker:text-primary" {...p} />,
  li: ({ className, ...p }) => <li className={cn("pl-0.5", className?.includes("task-list-item") && "flex items-start gap-2")} {...p} />,
  input: ({ type, checked }) => type === "checkbox"
    ? <span aria-hidden className={cn("mt-[3px] grid size-4 shrink-0 place-items-center rounded-[5px] border", checked ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50")}>{checked && <Check className="size-3" strokeWidth={3.5} />}</span>
    : null,
  blockquote: (p) => <blockquote className="my-2.5 border-l-[3px] border-primary/60 bg-primary/5 py-1 pl-3.5 pr-2 text-muted-foreground [&>p]:my-1" {...p} />,
  hr: () => <hr className="my-4 border-border" />,
  img: ({ src, alt }) => (
    // eslint-disable-next-line @next/next/no-img-element -- user-provided markdown images (arbitrary hosts)
    <img src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" className="my-2.5 max-h-80 w-full rounded-xl object-cover ring-1 ring-border" />
  ),
  table: (p) => <div className="my-3 overflow-x-auto rounded-xl ring-1 ring-border"><table className="w-full border-collapse text-[14px]" {...p} /></div>,
  thead: (p) => <thead className="bg-secondary/70" {...p} />,
  th: (p) => <th className="border-b border-border px-3 py-2 text-left font-semibold" {...p} />,
  td: (p) => <td className="border-t border-border/70 px-3 py-2 align-top" {...p} />,
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  code: ({ className, children, ...p }) =>
    className ? <code className={cn(className, "!bg-transparent !p-0")} {...p}>{children}</code>
      : <code className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[0.86em] text-primary" {...p}>{children}</code>,
};

/** GitHub-flavoured Markdown renderer: headings, emphasis, lists, task lists, tables, images, links, highlighted code. */
export function Markdown({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn("text-[15px] leading-relaxed [overflow-wrap:anywhere]", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} rehypePlugins={[[rehypeHighlight, { detect: false, ignoreMissing: true }]]} components={components} urlTransform={(u) => (/^(https?:|mailto:|tel:|#|\/)/i.test(u) ? u : "")}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
