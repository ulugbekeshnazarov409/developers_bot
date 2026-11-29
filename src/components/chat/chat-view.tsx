"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Menu, SquarePen, Sparkles, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Cell, Section } from "@/components/ui/cell";
import { MenuDrawer } from "./menu-drawer";
import { Markdown } from "./markdown";
import { haptic } from "@/lib/haptics";
import { genId, useApp } from "@/store/app-store";
import { buildReply, SUGGESTION_KEYS } from "@/lib/mock-ai";
import { useT } from "@/i18n";

export function ChatView() {
  const { t } = useT();
  const { conversations, activeId, profile, newConversation, addMessage, patchMessage } = useApp();
  const conv = conversations.find((c) => c.id === activeId);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [menu, setMenu] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [conv?.messages]);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  useEffect(() => {
    const el = area.current; if (!el) return;
    el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 140) + "px";
  }, [input]);

  const stop = useCallback(() => { if (timer.current) clearInterval(timer.current); setStreaming(false); haptic.impact("rigid"); }, []);

  const send = useCallback((text: string) => {
    const t = text.trim();
    if (!t || streaming) return;
    haptic.impact("medium");
    const cid = conv?.id ?? newConversation();
    addMessage(cid, { id: genId(), role: "user", content: t });
    setInput("");
    const mid = genId();
    addMessage(cid, { id: mid, role: "assistant", content: "" });
    const full = buildReply(t, profile);
    let i = 0;
    setStreaming(true);
    timer.current = setInterval(() => {
      i = Math.min(full.length, i + 3);
      patchMessage(cid, mid, full.slice(0, i));
      if (i % 60 === 0) haptic.selection();
      if (i >= full.length) { if (timer.current) clearInterval(timer.current); setStreaming(false); haptic.notify("success"); }
    }, 16);
  }, [conv?.id, streaming, profile, newConversation, addMessage, patchMessage]);

  const empty = !conv || conv.messages.length === 0;
  const last = conv?.messages.at(-1)?.id;

  return (
    <>
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border/60 bg-card/80 px-2 backdrop-blur-xl">
        <Button variant="ghost" size="icon" aria-label={t("chat.menu")} onClick={() => setMenu(true)}><Menu /></Button>
        <div className="text-center">
          <p className="text-[16px] font-semibold leading-tight">{t("chat.title")}</p>
          <p className="text-[12px] leading-tight text-muted-foreground">{streaming ? t("chat.typing") : t("chat.online")}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label={t("menu.new")} onClick={() => newConversation()}><SquarePen /></Button>
      </header>

      <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain">
        <div className="flex min-h-full flex-col px-4">
          {empty ? (
            <div className="flex flex-1 flex-col justify-center py-6 text-center">
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto mb-5 grid size-[72px] place-items-center rounded-[1.5rem] bg-gradient-to-br from-primary to-fuchsia-500 text-primary-foreground shadow-xl">
                <Sparkles className="size-9" />
              </motion.div>
              <h1 className="text-balance text-[26px] font-bold leading-tight tracking-tight">{t("chat.hello", { name: profile.name })}</h1>
              <p className="mt-1.5 text-[15px] text-muted-foreground">{t("chat.hint")}</p>
              <Section className="mt-7 text-left">
                {SUGGESTION_KEYS.map((s, i) => (
                  <motion.div key={s.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 + i * 0.06 }}>
                    <Cell title={t(s.title)} subtitle={t(s.prompt)} onClick={() => send(t(s.prompt))} />
                  </motion.div>
                ))}
              </Section>
            </div>
          ) : (
            <div className="selectable space-y-3 py-4">
              <AnimatePresence initial={false}>
                {conv!.messages.map((m) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 420, damping: 30 }} className={m.role === "user" ? "flex justify-end" : "flex"}>
                    {m.role === "user" ? (
                      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-[1.15rem] rounded-br-md bg-primary px-3.5 py-2 text-[15px] leading-snug text-primary-foreground">{m.content}</div>
                    ) : (
                      <div className={`min-w-0 max-w-[94%] rounded-[1.15rem] rounded-bl-md bg-card px-3.5 py-2.5 ${streaming && m.id === last ? "typing-caret" : ""}`}>
                        {m.content ? <Markdown content={m.content} /> : <span className="flex gap-1 py-1.5">{[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60" style={{ animationDelay: `${d * 120}ms` }} />)}</span>}
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
              <div ref={bottom} />
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="flex shrink-0 items-end gap-2 border-t border-border/60 bg-card/90 px-3 pt-2.5 pb-[calc(0.625rem+var(--tg-safe-bottom,0px)+env(safe-area-inset-bottom,0px))] backdrop-blur-xl"
      >
        <textarea
          ref={area} rows={1} value={input} enterKeyHint="send"
          onChange={(e) => setInput(e.target.value)}
          onFocus={() => setTimeout(() => bottom.current?.scrollIntoView({ block: "end" }), 250)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) { e.preventDefault(); send(input); } }}
          placeholder={t("chat.ph")}
          className="max-h-[140px] min-h-11 flex-1 resize-none rounded-[1.375rem] bg-secondary px-4 py-[11px] text-[16px] leading-snug outline-none placeholder:text-muted-foreground"
        />
        {streaming ? (
          <Button type="button" size="icon-lg" onClick={stop} aria-label={t("chat.stop")}><Square className="size-3.5 fill-current" /></Button>
        ) : (
          <Button type="submit" size="icon-lg" disabled={!input.trim()} noHaptic aria-label={t("comment.send")}><ArrowUp /></Button>
        )}
      </form>

      <MenuDrawer open={menu} onOpenChange={setMenu} />
    </>
  );
}
