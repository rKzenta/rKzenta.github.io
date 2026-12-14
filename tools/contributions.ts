/*
 * Fetches rKzenta's public GitHub contribution calendar (the green squares) into src/data/contributions.json, which
 * the arcade's "Memory Leak" lays out as its field. Runs in the deploy workflow after the stats step, and by hand:
 * `node tools/contributions.ts`. Node runs it as is (type stripping, no dependencies). On any failure the committed
 * file stays as it is and the script still exits 0, so the site builds without GitHub.
 */
import { writeFileSync } from "node:fs";

const user = "rKzenta";
const out = new URL("../src/data/contributions.json", import.meta.url);

try {
  const res = await fetch(`https://github.com/users/${user}/contributions`, {
    headers: { "User-Agent": "rkzenta-site-contributions", Accept: "text/html" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  // each day is a <td> with data-date="YYYY-MM-DD" and data-level="0..4", in either attribute order
  const days = new Map<string, number>();
  for (const [tag] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const level = tag.match(/data-level="([0-4])"/)?.[1];
    if (date && level) days.set(date, Number(level));
  }
  if (days.size < 300) throw new Error(`only ${days.size} days found`);
  const sorted = [...days].sort(([a], [b]) => (a < b ? -1 : 1));
  const lit = sorted.filter(([, l]) => l > 0).length;
  const body = sorted.map((d) => JSON.stringify(d)).join(",\n    ");
  writeFileSync(out, `{\n  "fetchedAt": "${new Date().toISOString()}",\n  "days": [\n    ${body}\n  ]\n}\n`);
  console.log(`contributions: ${sorted.length} days, ${lit} lit, ${sorted[0][0]} .. ${sorted.at(-1)![0]}`);
} catch (e) {
  console.warn(`contributions: keeping the committed file (${e instanceof Error ? e.message : e})`);
}
