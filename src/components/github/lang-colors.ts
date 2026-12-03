/** GitHub linguist colours for the languages developers here use most; anything else falls back to a neutral tone. */
const COLORS: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572A5", Go: "#00ADD8", Rust: "#dea584", Java: "#b07219", Kotlin: "#A97BFF",
  Swift: "#F05138", Dart: "#00B4AB", "C#": "#178600", "C++": "#f34b7d", C: "#555555", PHP: "#4F5D95", Ruby: "#701516", HTML: "#e34c26",
  CSS: "#563d7c", SCSS: "#c6538c", Vue: "#41b883", Svelte: "#ff3e00", Shell: "#89e051", Elixir: "#6e4a7e", Scala: "#c22d40",
  "Objective-C": "#438eff", Lua: "#000080", Haskell: "#5e5086", Astro: "#ff5a03", MDX: "#fcb32c", Jupyter: "#DA5B0B", "Jupyter Notebook": "#DA5B0B",
};
export const langColor = (l: string | null) => (l && COLORS[l]) || "#8b949e";
