/*
 * Fetches each project's GitHub numbers (stars, release downloads, dates) into src/data/projects.stats.json, which the
 * site ranks its drinks by. Runs in the deploy workflow before the build, and by hand: `node tools/stats.ts`.
 * Node runs it as is (type stripping, no dependencies). On any failure the committed file stays as it is and the
 * script still exits 0, so the site builds without the API.
 */
import { writeFileSync } from "node:fs";
import { projects } from "../src/data/projects.ts";

type RepoStats = { stars: number; downloads: number; createdAt: string; pushedAt: string };

const out = new URL("../src/data/projects.stats.json", import.meta.url);
const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "rkzenta-site-stats" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function repoStats(url: string): Promise<RepoStats> {
  const m = url.match(/github\.com\/([^/]+)\/([^/#?]+)/);
  if (!m) throw new Error(`not a GitHub repo: ${url}`);
  const path = `/repos/${m[1]}/${m[2]}`;
  const repo = await get<{ stargazers_count: number; created_at: string; pushed_at: string }>(path);
  const releases = await get<{ assets: { download_count: number }[] }[]>(`${path}/releases?per_page=100`);
  const downloads = releases.reduce((n, r) => n + r.assets.reduce((k, a) => k + a.download_count, 0), 0);
  return { stars: repo.stargazers_count, downloads, createdAt: repo.created_at, pushedAt: repo.pushed_at };
}

try {
  const repos: Record<string, RepoStats> = {};
  for (const p of projects) repos[p.slug] = await repoStats(p.repo);
  writeFileSync(out, `${JSON.stringify({ fetchedAt: new Date().toISOString(), repos }, null, 2)}\n`);
  console.log(`stats: ${Object.entries(repos).map(([s, r]) => `${s} ★${r.stars} ⤓${r.downloads}`).join(", ")}`);
} catch (e) {
  console.warn(`stats: keeping the committed file (${e instanceof Error ? e.message : e})`);
}
