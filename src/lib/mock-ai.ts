import type { Profile } from "@/store/app-store";

export const SUGGESTIONS = [
  { title: "React re-render muammosi", prompt: "Nega React komponentim har safar qayta render bo'lyapti? Qanday topaman?" },
  { title: "Prisma schema dizayni", prompt: "Multi-tenant SaaS uchun Prisma schema loyihalab ber" },
  { title: "Expo bottom sheet", prompt: "Expo'da native feel beradigan bottom sheet qanday qilaman?" },
  { title: "Code review", prompt: "Mana shu useEffect kodini review qil va yaxshila" },
];

export function buildReply(prompt: string, p: Profile): string {
  const name = p.name || "do'stim";
  const stack = p.stack.slice(0, 3).join(", ") || "TypeScript";
  return `Salom, ${name}! Savolingizni ko'rib chiqdim — profilingizga ko'ra **${stack}** kontekstida javob beraman.

## Yondashuv

1. Avval muammoning **root-cause**'ini aniqlaymiz
2. Mavjud kodni qayta yozmasdan, minimal o'zgarish bilan hal qilamiz
3. Natijani tekshiramiz

\`\`\`tsx
// Barqaror referens uchun memoization
const handleSelect = useCallback((id: string) => {
  setSelected(id);
}, []);

const items = useMemo(() => data.filter(Boolean), [data]);
\`\`\`

> Bu demo javob. Haqiqiy LLM (Claude / OpenAI) ulanganda, "${prompt.slice(0, 60)}" bo'yicha aniq kod yoziladi.

Davom ettiramizmi?`;
}
