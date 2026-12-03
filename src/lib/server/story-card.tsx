import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export type StoryCardData = {
  title: string; excerpt: string; kind: string; kindLabel: string; channel: string;
  author: string; username: string | null; likes: number; comments: number; cta: string; bot: string;
};

/** 9:16 at Telegram's story resolution. */
export const CARD_W = 1080, CARD_H = 1920;

// Inter (OFL, assets/fonts/OFL.txt), subset to Latin + Latin Extended + Cyrillic — covers uz / en / ru titles.
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 800; style: "normal" }[]> | null = null;
const loadFonts = () => (fonts ??= Promise.all(([["Inter-Medium.otf", 500], ["Inter-ExtraBold.otf", 800]] as const).map(async ([file, weight]) => ({
  name: "Inter", data: await readFile(join(process.cwd(), "assets/fonts", file)), weight, style: "normal" as const,
}))));

/** Telegram's story-ring gradient, so a shared card reads as "from DevBot" at a glance. */
const BG = "linear-gradient(160deg, #2aa3ef 0%, #25b3c6 52%, #2fbf9e 100%)";
const KIND_TINT: Record<string, string> = { question: "#f59e0b", article: "#2aa3ef", discussion: "#2fbf9e" };

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
/** Markdown → plain one-paragraph excerpt. */
export const plainExcerpt = (md: string) => md
  .replace(/```[\s\S]*?```/g, " ").replace(/`([^`]*)`/g, "$1").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
  .replace(/^[#>\-*+\s\d.]+/gm, "").replace(/[*_~]+/g, "").replace(/\s+/g, " ").trim();

function Stat({ d, n }: { d: string; n: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, color: "#64748b", fontSize: 34 }}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
      {String(n)}
    </div>
  );
}

/** Renders a post as a 1080×1920 PNG for Telegram's "share to story" (the story editor needs a public image URL). */
export async function renderStoryCard(p: StoryCardData) {
  const title = clip(p.title, 120);
  const titleSize = title.length > 80 ? 62 : title.length > 45 ? 72 : 84;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: BG, fontFamily: "Inter", padding: "0 72px" }}>
        {/* soft light from the top, like the in-app QR poster */}
        <div style={{ position: "absolute", top: -300, left: -200, width: 1100, height: 1100, borderRadius: 9999, background: "radial-gradient(circle, rgba(255,255,255,0.28), rgba(255,255,255,0) 70%)" }} />

        <div style={{ display: "flex", flexDirection: "column", width: "100%", background: "#ffffff", borderRadius: 64, padding: "64px 64px 52px", boxShadow: "0 40px 120px rgba(8,47,73,0.35)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <div style={{ width: 112, height: 112, borderRadius: 9999, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #2aa3ef, #2fbf9e)", color: "#fff", fontSize: 44, fontWeight: 800 }}>{initials(p.author)}</div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 42, fontWeight: 800, color: "#0f172a" }}>{clip(p.author, 26)}</div>
              <div style={{ fontSize: 32, color: "#64748b", marginTop: 6 }}>{clip([p.username ? `@${p.username}` : "", `#${p.channel}`].filter(Boolean).join(" · "), 38)}</div>
            </div>
          </div>

          <div style={{ display: "flex", marginTop: 48 }}>
            <div style={{ display: "flex", padding: "10px 26px", borderRadius: 9999, background: `${KIND_TINT[p.kind] ?? "#2aa3ef"}1f`, color: KIND_TINT[p.kind] ?? "#2aa3ef", fontSize: 30, fontWeight: 800, letterSpacing: 1 }}>{p.kindLabel.toUpperCase()}</div>
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: titleSize, fontWeight: 800, lineHeight: 1.12, color: "#0f172a", letterSpacing: -1.5 }}>{title}</div>
          {p.excerpt && <div style={{ display: "flex", marginTop: 32, fontSize: 38, lineHeight: 1.45, color: "#475569" }}>{clip(p.excerpt, title.length > 80 ? 150 : 230)}</div>}

          <div style={{ display: "flex", alignItems: "center", gap: 48, marginTop: 52, paddingTop: 40, borderTop: "2px solid #eef2f7" }}>
            <Stat n={p.likes} d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            <Stat n={p.comments} d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 64, padding: "24px 44px", borderRadius: 9999, background: "rgba(255,255,255,0.22)", color: "#fff", fontSize: 38, fontWeight: 800 }}>
          {p.cta}
          <span style={{ opacity: 0.85, fontWeight: 500 }}>@{p.bot}</span>
        </div>
      </div>
    ),
    { width: CARD_W, height: CARD_H, fonts: await loadFonts(), headers: { "cache-control": "public, max-age=600, s-maxage=600" } },
  );
}
