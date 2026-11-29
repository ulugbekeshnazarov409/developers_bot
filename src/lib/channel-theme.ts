/** Per-channel accent gradients (used by tiles, masonry covers, badges). */
const THEMES: Record<string, [string, string]> = {
  general: ["#3390ec", "#5ac8fa"],
  qa: ["#8774e1", "#c084fc"],
  showcase: ["#f472b6", "#fb923c"],
  mobile: ["#10b981", "#22d3ee"],
  ai: ["#a78bfa", "#f472b6"],
  jobs: ["#f59e0b", "#f97316"],
  resources: ["#60a5fa", "#818cf8"],
};

const hue = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 11);

export function channelGradient(id: string): [string, string] {
  if (THEMES[id]) return THEMES[id];
  const h = hue(id);
  return [`hsl(${h} 75% 58%)`, `hsl(${(h + 45) % 360} 80% 55%)`];
}
export const gradientCss = (id: string, angle = 135) => {
  const [a, b] = channelGradient(id);
  return `linear-gradient(${angle}deg, ${a}, ${b})`;
};
