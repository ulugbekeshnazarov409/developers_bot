"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Menu, Sparkles, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar } from "./sidebar";
import { Markdown } from "./markdown";
import { Logo } from "@/components/logo";
import { genId, useApp } from "@/store/app-store";
import { buildReply, SUGGESTIONS } from "@/lib/mock-ai";

export function ChatView() {
  const { conversations, activeId, profile, newConversation, addMessage, patchMessage } = useApp();
  const conv = conversations.find((c) => c.id === activeId);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [conv?.messages]);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  useEffect(() => {
    const el = area.current; if (!el) return;
    el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [input]);

  const stop = useCallback(() => { if (timer.current) clearInterval(timer.current); setStreaming(false); }, []);

  const send = useCallback((text: string) => {
    const t = text.trim();
    if (!t || streaming) return;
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
      if (i >= full.length) { if (timer.current) clearInterval(timer.current); setStreaming(false); }
    }, 16);
  }, [conv?.id, streaming, profile, newConversation, addMessage, patchMessage]);

  const empty = !conv || conv.messages.length === 0;

  return (
    <div className="flex h-dvh">
      <aside className="hidden w-72 shrink-0 border-r bg-sidebar md:block"><Sidebar /></aside>

      <section className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b px-4 py-3 md:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Menu"><Menu /></Button></SheetTrigger>
            <SheetContent><SheetTitle className="sr-only">Navigatsiya</SheetTitle><Sidebar onNavigate={() => setOpen(false)} /></SheetContent>
          </Sheet>
          <Logo />
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 sm:px-6">
            {empty ? (
              <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-6 grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-primary to-fuchsia-500 text-primary-foreground shadow-xl shadow-primary/40">
                  <Sparkles className="size-8" />
                </motion.div>
                <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">Salom, {profile.name}! Nima quramiz?</h1>
                <p className="mt-3 max-w-md text-muted-foreground">Savol bering, kod tashlang yoki quyidagilardan birini tanlang.</p>
                <div className="mt-10 grid w-full gap-3 sm:grid-cols-2">
                  {SUGGESTIONS.map((s, i) => (
                    <motion.button
                      key={s.title}
                      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.07 }}
                      whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}
                      onClick={() => send(s.prompt)}
                      className="rounded-2xl border bg-card/70 p-4 text-left transition-colors hover:border-primary/40 hover:bg-accent/50"
                    >
                      <span className="block text-sm font-medium">{s.title}</span>
                      <span className="mt-1 block text-[13px] leading-snug text-muted-foreground">{s.prompt}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-8 py-8">
                <AnimatePresence initial={false}>
                  {conv!.messages.map((m, idx) => (
                    <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={m.role === "user" ? "flex justify-end" : "flex gap-3.5"}>
                      {m.role === "user" ? (
                        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-[15px] text-primary-foreground shadow-md shadow-primary/20">{m.content}</div>
                      ) : (
                        <>
                          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-primary to-fuchsia-500 text-primary-foreground"><Sparkles className="size-4" /></span>
                          <div className={`min-w-0 flex-1 ${streaming && idx === conv!.messages.length - 1 ? "typing-caret" : ""}`}>
                            {m.content ? <Markdown content={m.content} /> : <span className="flex gap-1 pt-3">{[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60" style={{ animationDelay: `${d * 120}ms` }} />)}</span>}
                          </div>
                        </>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div ref={bottom} />
              </div>
            )}
          </div>
        </div>

        <div className="bg-gradient-to-t from-background via-background to-transparent px-4 pb-5 pt-2 sm:px-6">
          <form
            onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border bg-card p-2 shadow-lg shadow-black/5 transition-shadow focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/25"
          >
            <textarea
              ref={area} rows={1} value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
              placeholder="DevBot'dan so'rang..."
              className="max-h-[200px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground"
            />
            {streaming ? (
              <Button type="button" size="icon" onClick={stop} aria-label="To'xtatish"><Square className="size-3.5 fill-current" /></Button>
            ) : (
              <Button type="submit" size="icon" disabled={!input.trim()} aria-label="Yuborish"><ArrowUp /></Button>
            )}
          </form>
          <p className="mt-2 text-center text-xs text-muted-foreground">Enter — yuborish · Shift+Enter — yangi qator · Demo javoblar</p>
        </div>
      </section>
    </div>
  );
}
