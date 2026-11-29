"use client";
import { Fragment, useState } from "react";
import { Check, Copy } from "lucide-react";
import { useT } from "@/i18n";

function inline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**")) return <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>;
    if (p.startsWith("`")) return <code key={i} className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[0.85em] text-primary">{p.slice(1, -1)}</code>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  return (
    <div className="my-3 overflow-hidden rounded-xl border bg-[oklch(0.17_0.02_275)] text-[oklch(0.93_0.01_275)]">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-xs text-white/50">
        <span className="font-mono">{lang || "code"}</span>
        <button
          onClick={() => { navigator.clipboard?.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
          className="flex items-center gap-1.5 transition-colors hover:text-white"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? t("md.copied") : t("md.copy")}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed"><code>{code}</code></pre>
    </div>
  );
}

export function Markdown({ content }: { content: string }) {
  const blocks = content.split(/(```[\s\S]*?(?:```|$))/g);
  return (
    <div className="space-y-3 text-[15px] leading-snug">
      {blocks.map((b, i) => {
        if (b.startsWith("```")) {
          const m = b.match(/^```(\w*)\n?([\s\S]*?)(?:```)?$/);
          return <CodeBlock key={i} lang={m?.[1] ?? ""} code={(m?.[2] ?? "").replace(/\n$/, "")} />;
        }
        return b.split(/\n{2,}/).map((para, j) => {
          const t = para.trim();
          if (!t) return null;
          if (t.startsWith("## ")) return <h3 key={`${i}-${j}`} className="pt-2 text-lg font-semibold tracking-tight">{inline(t.slice(3))}</h3>;
          if (t.startsWith("> ")) return <blockquote key={`${i}-${j}`} className="border-l-2 border-primary/50 pl-4 text-muted-foreground">{inline(t.slice(2))}</blockquote>;
          if (/^\d+\. /.test(t)) return (
            <ol key={`${i}-${j}`} className="list-decimal space-y-1.5 pl-5 marker:text-primary">
              {t.split("\n").map((l, k) => <li key={k}>{inline(l.replace(/^\d+\. /, ""))}</li>)}
            </ol>
          );
          if (/^[-*] /.test(t)) return (
            <ul key={`${i}-${j}`} className="list-disc space-y-1.5 pl-5 marker:text-primary">
              {t.split("\n").map((l, k) => <li key={k}>{inline(l.replace(/^[-*] /, ""))}</li>)}
            </ul>
          );
          return <p key={`${i}-${j}`}>{inline(t)}</p>;
        });
      })}
    </div>
  );
}
