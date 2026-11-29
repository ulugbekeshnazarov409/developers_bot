export type Channel = { id: string; name: string; description: string; members: number };
export type Member = { id: string; name: string; role: string; bio: string; stack: string[]; reputation: number; city: string };
export type Comment = { id: string; authorId: string; body: string; createdAt: number };
export type Post = { id: string; authorId: string; channelId: string; title: string; body: string; tags: string[]; createdAt: number; likes: number };
export type CommunityEvent = { id: string; title: string; place: string; date: number; going: number; kind: string; description: string };

const min = 60_000, hour = 60 * min, day = 24 * hour;
const ago = (ms: number) => Date.now() - ms;

export const CHANNELS: Channel[] = [
  { id: "general", name: "Umumiy", description: "Hamma narsa haqida suhbat va yangiliklar", members: 1840 },
  { id: "qa", name: "Savol-javob", description: "Kod, xatolar va arxitektura bo'yicha savollar", members: 1520 },
  { id: "showcase", name: "Loyihalar", description: "O'z loyihangizni ko'rsating va fikr oling", members: 960 },
  { id: "mobile", name: "Mobile", description: "React Native, Expo, Swift va Kotlin", members: 740 },
  { id: "ai", name: "AI & LLM", description: "Agentlar, RAG, promptlar va API'lar", members: 1130 },
  { id: "jobs", name: "Ish o'rinlari", description: "Vakansiyalar va hamkorlik takliflari", members: 1290 },
  { id: "resources", name: "Resurslar", description: "Foydali maqola, kurs va kutubxonalar", members: 880 },
];

export const MEMBERS: Member[] = [
  { id: "m1", name: "Jasur Karimov", role: "Fullstack developer", bio: "Next.js + NestJS. Open-source'ga hissa qo'shaman.", stack: ["Next.js", "NestJS", "PostgreSQL"], reputation: 2480, city: "Toshkent" },
  { id: "m2", name: "Madina Yusupova", role: "Mobile developer", bio: "Expo va native modullar. Animatsiya sevaman.", stack: ["React Native", "Expo", "Swift"], reputation: 2120, city: "Samarqand" },
  { id: "m3", name: "Sardor Aliyev", role: "AI engineer", bio: "RAG, agentlar va LLM tooling.", stack: ["Python", "TypeScript", "Redis"], reputation: 1960, city: "Toshkent" },
  { id: "m4", name: "Dilnoza Rakhimova", role: "Frontend developer", bio: "Design systems va accessibility.", stack: ["React", "Tailwind", "shadcn/ui"], reputation: 1710, city: "Buxoro" },
  { id: "m5", name: "Bekzod Tursunov", role: "Backend developer", bio: "Realtime tizimlar va PostgreSQL optimizatsiya.", stack: ["Go", "PostgreSQL", "Docker"], reputation: 1580, city: "Namangan" },
  { id: "m6", name: "Nigora Ismoilova", role: "Learner", bio: "Frontend o'rganyapman, 6 oy bo'ldi.", stack: ["React", "TypeScript"], reputation: 420, city: "Qarshi" },
  { id: "m7", name: "Aziz Qodirov", role: "DevOps", bio: "CI/CD, observability va Kubernetes.", stack: ["Docker", "Go", "Redis"], reputation: 1340, city: "Toshkent" },
  { id: "m8", name: "Malika Abdullayeva", role: "Web developer", bio: "Next.js, Prisma va Drizzle.", stack: ["Next.js", "Prisma", "Drizzle"], reputation: 1180, city: "Andijon" },
];

export const POSTS: Post[] = [
  {
    id: "p1", authorId: "m2", channelId: "mobile", createdAt: ago(35 * min), likes: 48,
    title: "Expo'da native feel beradigan bottom sheet",
    body: "Reanimated + gesture-handler bilan snap point'li sheet yozdim. Asosiy fokus: **gesture velocity** va klaviatura bilan ishlash.\n\n```tsx\nconst translateY = useSharedValue(SNAP_CLOSED);\nconst pan = Gesture.Pan().onEnd((e) => {\n  translateY.value = withSpring(snapTo(e.velocityY), { damping: 20 });\n});\n```\n\nSizlar qaysi kutubxonadan foydalanasiz?",
    tags: ["expo", "reanimated"],
  },
  {
    id: "p2", authorId: "m6", channelId: "qa", createdAt: ago(2 * hour), likes: 17,
    title: "useEffect ichida setState nega cheksiz render qiladi?",
    body: "Quyidagi kodda komponent doim qayta render bo'lyapti:\n\n```tsx\nuseEffect(() => {\n  setItems(data.filter(Boolean));\n}, [data.filter(Boolean)]);\n```\n\nNimani noto'g'ri qilyapman?",
    tags: ["react", "hooks"],
  },
  {
    id: "p3", authorId: "m3", channelId: "ai", createdAt: ago(5 * hour), likes: 62,
    title: "RAG: chunk size qanday tanlanadi?",
    body: "Bizning tajriba: **kod uchun 400-600 token**, hujjat uchun 800-1000. Overlap 10-15%.\n\n1. Avval retrieval sifatini o'lchang\n2. Keyin chunk size'ni o'zgartiring\n3. Reranker qo'shing\n\nSizda qanday natijalar?",
    tags: ["rag", "llm"],
  },
  {
    id: "p4", authorId: "m1", channelId: "showcase", createdAt: ago(1 * day), likes: 94,
    title: "Open-source: Next.js + shadcn admin starter",
    body: "Hafta oxirida yig'dim: auth, RBAC, data table va dark mode bor. **Star** bosib, fikr bildirsangiz xursand bo'laman.",
    tags: ["nextjs", "opensource"],
  },
  {
    id: "p5", authorId: "m8", channelId: "jobs", createdAt: ago(1 * day + 4 * hour), likes: 31,
    title: "Junior React developer kerak (remote)",
    body: "Toshkentdagi product jamoasi uchun. TypeScript, React Query va Git bilishi shart. CV'ni DM'ga yuboring.",
    tags: ["vakansiya", "remote"],
  },
  {
    id: "p6", authorId: "m4", channelId: "resources", createdAt: ago(2 * day), likes: 53,
    title: "Accessible komponentlar uchun checklist",
    body: "Har bir komponentni chiqarishdan oldin tekshiring:\n\n- Klaviatura bilan boshqarish\n- Fokus ko'rsatkichi\n- Kontrast 4.5:1\n- `prefers-reduced-motion`\n\nBase UI bularni deyarli tayyor beradi.",
    tags: ["a11y", "baseui"],
  },
  {
    id: "p7", authorId: "m5", channelId: "qa", createdAt: ago(3 * day), likes: 40,
    title: "PostgreSQL: N+1 ni qanday tez topaman?",
    body: "`pg_stat_statements` ni yoqing va `calls` bo'yicha saralang. Bir xil so'rov minglab chaqirilgan bo'lsa — N+1 bor.",
    tags: ["postgres", "performance"],
  },
  {
    id: "p8", authorId: "m7", channelId: "general", createdAt: ago(4 * day), likes: 26,
    title: "Yangi a'zolar, xush kelibsiz!",
    body: "Qoidalar oddiy: hurmat, aniq savol va kod uchun code block. Savol bermasdan oldin qidiruvdan foydalaning.",
    tags: ["qoidalar"],
  },
];

export const COMMENTS: Record<string, Comment[]> = {
  p1: [
    { id: "c1", authorId: "m4", body: "Zo'r! Gorhom bottom-sheet bilan taqqoslab ko'rdingmi?", createdAt: ago(20 * min) },
    { id: "c2", authorId: "m2", body: "Ha, lekin custom variant ko'proq nazorat beradi.", createdAt: ago(12 * min) },
  ],
  p2: [
    { id: "c3", authorId: "m1", body: "Dependency array'da yangi massiv yaratilyapti — har render'da referens o'zgaradi. `useMemo` ishlating yoki effect'ni olib tashlang.", createdAt: ago(1 * hour) },
  ],
  p3: [
    { id: "c4", authorId: "m1", body: "Reranker katta farq berdi, tasdiqlayman.", createdAt: ago(3 * hour) },
  ],
};

export const EVENTS: CommunityEvent[] = [
  { id: "e1", title: "Next.js 16 meetup", place: "IT Park, Toshkent", date: Date.now() + 3 * day, going: 86, kind: "meetup", description: "Cache Components, Turbopack va App Router amaliyotlari. Qisqa nutqlar va savol-javob." },
  { id: "e2", title: "AI agentlar workshop", place: "Online (Zoom)", date: Date.now() + 8 * day, going: 142, kind: "workshop", description: "Tool-use, RAG va baholash: noldan ishlaydigan agent yig'amiz." },
  { id: "e3", title: "React Native hackathon", place: "Samarqand", date: Date.now() + 15 * day, going: 58, kind: "hackathon", description: "24 soatlik hackathon: Expo bilan mobil ilovalar." },
];
