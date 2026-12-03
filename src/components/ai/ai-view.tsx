"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowUp, Check, Copy, History, Info, MessageSquarePlus, RefreshCw, Square, Trash2 } from "@/components/icons";
import { AppBar, BarButton } from "@/components/app-bar";
import { Button } from "@/components/ui/button";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent, MessageHeader } from "@/components/ui/message";
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@/components/ui/message-scroller";
import { Cell, Section } from "@/components/kit/cell";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/kit/drawer";
import { Markdown } from "@/components/markdown/markdown";
import { useT, type Key } from "@/i18n";
import { getProvider, type AiMessage } from "@/lib/ai/provider";
import { ApiError } from "@/lib/api";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { aiId, useAi } from "@/store/ai-store";
import { useApp } from "@/store/app-store";
import { useCommunity } from "@/store/community-store";

const SUGGESTIONS: { t: Key; p: Key }[] = [1, 2, 3, 4].map((n) => ({ t: `ai.s${n}.t` as Key, p: `ai.s${n}.p` as Key }));

function History_({ onPick, className }: { onPick?: () => void; className?: string }) {
  const { t } = useT();
  const { conversations, activeId, select, remove } = useAi();
  return (
    <div className={className}>
      {conversations.length === 0 && <p className="t-meta px-4 py-6">{t("ai.historyEmpty")}</p>}
      {conversations.map((c) => (
        <div key={c.id} className={cn("hairline-b group flex items-center gap-1 pr-2 hover:bg-secondary/50", c.id === activeId && "bg-secondary")}>
          <button onClick={() => { select(c.id); onPick?.(); }} className="min-w-0 flex-1 truncate px-4 py-3 text-left text-[length:calc(0.875rem*var(--fs-scale))]">{c.title || t("ai.new")}</button>
          <button aria-label={t("ai.delete")} onClick={() => remove(c.id)} className="grid size-8 place-items-center rounded-md text-subtle opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"><Trash2 className="size-4" /></button>
        </div>
      ))}
    </div>
  );
}

function MessageRow({ m, last, streaming, onRegenerate, onDelete }: { m: AiMessage; last: boolean; streaming: boolean; onRegenerate: () => void; onDelete: () => void }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const user = m.role === "user";
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="group">
      {user ? (
        <Message align="end">
          <MessageContent>
            <Bubble variant="secondary" align="end" className="max-w-[85%]">
              <BubbleContent className="selectable whitespace-pre-wrap text-[length:calc(0.9375rem*var(--fs-scale))]">{m.content}</BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      ) : (
        <Message>
          <MessageContent>
          <MessageHeader className="t-overline px-0">{t("ai.assistant")}</MessageHeader>
          <div className={cn("selectable prose-body max-w-none", streaming && last && "typing-caret")}>{m.content ? <Markdown content={m.content} /> : <span className="t-meta">…</span>}</div>
          {!(streaming && last) && m.content && (
            <div className="-ml-1.5 mt-1.5 flex gap-0.5 text-subtle opacity-70 transition-opacity group-hover:opacity-100">
              <button aria-label={t("ai.copy")} title={t("ai.copy")} onClick={() => { navigator.clipboard?.writeText(m.content); setCopied(true); setTimeout(() => setCopied(false), 1400); haptic.selection(); }} className="grid size-8 place-items-center rounded-md hover:bg-secondary hover:text-foreground">{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</button>
              {last && <button aria-label={t("ai.regenerate")} title={t("ai.regenerate")} onClick={onRegenerate} className="grid size-8 place-items-center rounded-md hover:bg-secondary hover:text-foreground"><RefreshCw className="size-4" /></button>}
              <button aria-label={t("ai.delete")} title={t("ai.delete")} onClick={onDelete} className="grid size-8 place-items-center rounded-md hover:bg-secondary hover:text-destructive"><Trash2 className="size-4" /></button>
            </div>
          )}
          </MessageContent>
        </Message>
      )}
    </motion.div>
  );
}

export function AiView() {
  const { t } = useT();
  const lang = useApp((s) => s.profile.language);
  const { conversations, activeId, newConversation, append, patch, removeMessage, truncateAfter } = useAi();
  const conv = conversations.find((c) => c.id === activeId);
  const provider = getProvider(useCommunity((s) => s.aiLive));
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [history, setHistory] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { const el = area.current; if (el) { el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 160)}px`; } }, [input]);
  useEffect(() => () => abort.current?.abort(), []);

  /** Runs the provider against `history` and streams the deltas into a fresh assistant message. */
  const run = useCallback(async (convId: string, history: AiMessage[]) => {
    const id = aiId();
    append(convId, { id, role: "assistant", content: "" });
    const ctl = new AbortController(); abort.current = ctl; setStreaming(true);
    let text = "";
    try {
      for await (const delta of provider.stream(history, { lang, signal: ctl.signal })) { text += delta; patch(convId, id, text); }
    } catch (e) {
      if (!ctl.signal.aborted) {
        const key: Key = e instanceof ApiError && e.status === 429 ? "ai.err.limit" : "ai.err.generic";
        patch(convId, id, `${text}${text ? "\n\n" : ""}> ⚠️ ${t(key)}`);
      }
    } finally { setStreaming(false); abort.current = null; haptic.notify("success"); }
  }, [append, patch, provider, lang, t]);

  const send = useCallback((raw: string) => {
    const text = raw.trim();
    if (!text || streaming) return;
    const convId = conv?.id ?? newConversation();
    const user: AiMessage = { id: aiId(), role: "user", content: text };
    append(convId, user);
    setInput("");
    run(convId, [...(conv?.messages ?? []), user]);
  }, [conv, streaming, newConversation, append, run]);

  const regenerate = () => {
    if (!conv || streaming) return;
    const lastUser = [...conv.messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    truncateAfter(conv.id, lastUser.id);
    run(conv.id, conv.messages.slice(0, conv.messages.findIndex((m) => m.id === lastUser.id) + 1));
  };

  const empty = !conv || conv.messages.length === 0;

  return (
    <div className="flex min-h-0 flex-1">
      <aside className="hairline-r hidden w-64 shrink-0 flex-col lg:flex">
        <div className="hairline-b flex h-11 items-center justify-between px-3"><span className="t-section">{t("ai.history")}</span><BarButton label={t("ai.new")} onClick={() => newConversation()}><MessageSquarePlus className="size-[18px]" /></BarButton></div>
        <History_ className="min-h-0 flex-1 overflow-y-auto" />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppBar title={t("ai.title")} actions={<><BarButton label={t("ai.new")} onClick={() => newConversation()}><MessageSquarePlus className="size-[18px]" /></BarButton><BarButton label={t("ai.history")} className="lg:hidden" onClick={() => setHistory(true)}><History className="size-[18px]" /></BarButton></>} />
        {!provider.live && (
          <div className="hairline-b flex items-start gap-2.5 bg-secondary/40 px-4 py-2.5" role="note">
            <Info className="mt-0.5 size-4 shrink-0 text-text-2" />
            <p className="t-meta"><strong className="font-semibold text-foreground">{t("ai.demoTitle")}.</strong> {t("ai.demoBody")}</p>
          </div>
        )}

        <MessageScrollerProvider>
          <MessageScroller className="min-h-0 flex-1">
            <MessageScrollerViewport aria-label={t("ai.title")}>
              <MessageScrollerContent className="mx-auto w-full max-w-[var(--read-w)] gap-7 px-4 py-6">
                {empty ? (
                  <div className="my-auto">
                    <h2 className="t-display mb-5">{t("ai.emptyTitle")}</h2>
                    <Section>{SUGGESTIONS.map((s) => <Cell key={s.t} title={t(s.t)} subtitle={t(s.p)} chevron onClick={() => send(t(s.p))} />)}</Section>
                  </div>
                ) : (
                  conv!.messages.map((m, i) => (
                    <MessageScrollerItem key={m.id} messageId={m.id} scrollAnchor={m.role === "user"}>
                      <MessageRow m={m} last={i === conv!.messages.length - 1} streaming={streaming} onRegenerate={regenerate} onDelete={() => removeMessage(conv!.id, m.id)} />
                    </MessageScrollerItem>
                  ))
                )}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton className="bottom-3" />
          </MessageScroller>
        </MessageScrollerProvider>

        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="hairline-t bg-background px-3 py-3">
          <div className="mx-auto flex w-full max-w-[var(--read-w)] items-end gap-2 rounded-lg border border-border bg-surface p-1.5 focus-within:border-foreground/50">
            <textarea
              ref={area} rows={1} value={input} onChange={(e) => setInput(e.target.value)} enterKeyHint="send" aria-label={t("ai.placeholder")} placeholder={t("ai.placeholder")}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); send(input); } }}
              className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3.5 py-3 text-[length:calc(0.9375rem*var(--fs-scale))] leading-snug outline-none placeholder:text-subtle"
            />
            {streaming
              ? <Button type="button" size="icon" aria-label={t("ai.stop")} onClick={() => abort.current?.abort()}><Square className="size-3.5 fill-current" /></Button>
              : <Button type="submit" size="icon" disabled={!input.trim()} noHaptic aria-label={t("ai.send")}><ArrowUp /></Button>}
          </div>
        </form>
      </div>

      <Drawer open={history} onOpenChange={setHistory}>
        <DrawerContent>
          <div className="space-y-3 px-4 pb-4 pt-2">
            <DrawerTitle className="t-display">{t("ai.history")}</DrawerTitle>
            <div className="surface overflow-hidden rounded-lg"><History_ onPick={() => setHistory(false)} /></div>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
