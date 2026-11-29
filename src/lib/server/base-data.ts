import { db } from "@/lib/db";

/** Structural channels every community needs. Created automatically on first launch (idempotent). */
const BASE_CHANNELS = [
  { id: "general", name: "Umumiy", description: "Hamma narsa haqida suhbat va yangiliklar" },
  { id: "qa", name: "Savol-javob", description: "Kod, xatolar va arxitektura bo'yicha savollar" },
  { id: "showcase", name: "Loyihalar", description: "O'z loyihangizni ko'rsating va fikr oling" },
  { id: "mobile", name: "Mobile", description: "React Native, Expo, Swift va Kotlin" },
  { id: "ai", name: "AI & LLM", description: "Agentlar, RAG, promptlar va API'lar" },
  { id: "jobs", name: "Ish o'rinlari", description: "Vakansiyalar va hamkorlik takliflari" },
  { id: "resources", name: "Resurslar", description: "Foydali maqola, kurs va kutubxonalar" },
];

let ensured = false;

export async function ensureBaseChannels() {
  if (ensured) return;
  if ((await db.channel.count()) === 0) {
    await db.channel.createMany({ data: BASE_CHANNELS.map((c, i) => ({ ...c, sortOrder: i })), skipDuplicates: true });
  }
  ensured = true;
}
