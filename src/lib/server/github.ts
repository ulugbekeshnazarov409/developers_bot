import { createHmac } from "node:crypto";
import { webhookSecret } from "./bot-api";
import { HttpError } from "./http";

/** Public GitHub snapshot stored on the user (githubData). Only public data — never a token. */
export type GithubSnapshot = {
  login: string; name: string | null; avatarUrl: string; bio: string | null; followers: number; publicRepos: number;
  /** most-starred own (non-fork) repos */
  repos: { name: string; description: string | null; stars: number; forks: number; language: string | null; url: string; pushedAt: string }[];
  /** share of own repos per primary language, top 6, sums to ≤ 1 */
  languages: { name: string; share: number }[];
  /** last ~52 weeks of contributions (only when GITHUB_TOKEN is configured — the calendar is GraphQL-only) */
  calendar: { total: number; weeks: number[][] } | null;
};

export const LOGIN_RE = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
const STALE_MS = 12 * 60 * 60 * 1000;

function headers(): HeadersInit {
  const h: Record<string, string> = { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "devbot-mini-app" };
  // optional: lifts the 60 req/h anonymous limit and unlocks the contribution calendar
  if (process.env.GITHUB_TOKEN) h.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function gh<T>(path: string): Promise<T> {
  const r = await fetch(`https://api.github.com${path}`, { headers: headers(), signal: AbortSignal.timeout(8000) });
  if (r.status === 404) throw new HttpError(404, "github user not found");
  if (!r.ok) throw new HttpError(502, `github ${r.status}`);
  return r.json() as Promise<T>;
}

type GhUser = { login: string; name: string | null; avatar_url: string; bio: string | null; followers: number; public_repos: number; type: string };
type GhRepo = { name: string; description: string | null; stargazers_count: number; forks_count: number; language: string | null; html_url: string; pushed_at: string; fork: boolean; archived: boolean };

async function calendar(login: string): Promise<GithubSnapshot["calendar"]> {
  if (!process.env.GITHUB_TOKEN) return null;
  try {
    const r = await fetch("https://api.github.com/graphql", {
      method: "POST", headers: { ...headers(), "content-type": "application/json" }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ query: "query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount}}}}}}", variables: { l: login } }),
    });
    const j = await r.json() as { data?: { user?: { contributionsCollection: { contributionCalendar: { totalContributions: number; weeks: { contributionDays: { contributionCount: number }[] }[] } } } } };
    const c = j.data?.user?.contributionsCollection.contributionCalendar;
    return c ? { total: c.totalContributions, weeks: c.weeks.map((w) => w.contributionDays.map((d) => d.contributionCount)) } : null;
  } catch { return null; }
}

/** Fetches the public profile + repos and condenses them into a small snapshot. */
export async function fetchGithub(login: string): Promise<{ snap: GithubSnapshot; bio: string | null }> {
  if (!LOGIN_RE.test(login)) throw new HttpError(400, "invalid github username");
  const [u, repos, cal] = await Promise.all([
    gh<GhUser>(`/users/${encodeURIComponent(login)}`),
    gh<GhRepo[]>(`/users/${encodeURIComponent(login)}/repos?type=owner&sort=pushed&per_page=100`),
    calendar(login),
  ]);
  const own = repos.filter((r) => !r.fork && !r.archived);
  const counts = new Map<string, number>();
  for (const r of own) if (r.language) counts.set(r.language, (counts.get(r.language) ?? 0) + 1);
  const totalLang = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
  const snap: GithubSnapshot = {
    login: u.login, name: u.name, avatarUrl: u.avatar_url, bio: u.bio, followers: u.followers, publicRepos: u.public_repos,
    repos: [...own].sort((a, b) => b.stargazers_count - a.stargazers_count || +new Date(b.pushed_at) - +new Date(a.pushed_at)).slice(0, 6)
      .map((r) => ({ name: r.name, description: r.description, stars: r.stargazers_count, forks: r.forks_count, language: r.language, url: r.html_url, pushedAt: r.pushed_at })),
    languages: [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, n]) => ({ name, share: n / totalLang })),
    calendar: cal,
  };
  return { snap, bio: u.bio };
}

/** Short code the member pastes into their GitHub bio to prove the account is theirs. Stable per (user, login). */
export const verifyCode = (userId: string, login: string) =>
  "devbot-" + createHmac("sha256", webhookSecret() || "dev").update(`gh:${userId}:${login.toLowerCase()}`).digest("hex").slice(0, 8);

export const isStale = (at: Date | null) => !at || Date.now() - at.getTime() > STALE_MS;
