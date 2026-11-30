// Back-test of the off-the-record guess (evidence/EVAL_PLAN.md, committed 13a232a before any run).
// Data: Wikipedia "Lists of common misspellings/For machines", revision 1199637275, CC BY-SA 4.0.
// Run: node evidence/backtest.mjs [--slice build|test]
import { bestGuess, distance } from "../lib/glomar.js";
import { writeFileSync, existsSync, readFileSync } from "node:fs";

const REV = 1199637275;
const url = `https://en.wikipedia.org/w/index.php?title=Wikipedia:Lists_of_common_misspellings/For_machines&action=raw&oldid=${REV}`;
const cache = `evidence/misspellings-${REV}.txt`;
let raw;
if (existsSync(cache)) raw = readFileSync(cache, "utf8");
else { raw = await (await fetch(url, { headers: { "User-Agent": "glomar-backtest/1.0" } })).text(); writeFileSync(cache, raw); }

const records = raw.split("\n").map((l) => l.trim()).filter((l) => l.includes("->")).map((l) => {
  const [miss, right] = l.split("->");
  return { miss: miss.trim().toLowerCase(), right: right.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) };
}).filter((r) => r.miss && r.right.length);

// Seeded split exactly as EVAL_PLAN.md fixes it: Python random.Random(404).shuffle on the list in file order.
import { execFileSync } from "node:child_process";
const idx = JSON.parse(execFileSync("python3", ["-I", "-c", `import random,json,sys;n=int(sys.argv[1]);i=list(range(n));random.Random(404).shuffle(i);print(json.dumps(i))`, String(records.length)]).toString());
const order = idx.map((i) => records[i]);
const half = Math.floor(order.length / 2);
const slice = process.argv.includes("--slice") ? process.argv[process.argv.indexOf("--slice") + 1] : "test";
const rows = slice === "build" ? order.slice(0, half) : order.slice(half);

// Candidate pages: every distinct correct word in the whole list, as slugs.
const pages = [...new Set(records.flatMap((r) => r.right))].map((w) => "/" + w.replace(/\s+/g, "-"));

// Baseline: Apache mod_speling as documented: at most one insertion, omission,
// transposition or wrong character; one match is the guess; several matches return
// a list whose first entry (alphabetical) we score; none is an abstention.
function modSpeling(q) {
  const m = pages.filter((p) => distance(q, p) <= 1).sort();
  return m.length ? m[0] : null;
}

let ours = 0, base = 0;
for (const r of rows) {
  const q = "/" + r.miss.replace(/\s+/g, "-");
  const want = new Set(r.right.map((w) => "/" + w.replace(/\s+/g, "-")));
  const g = bestGuess(q, pages);
  if (g && want.has(g.candidate)) ours++;
  const b = modSpeling(q);
  if (b && want.has(b)) base++;
}
const n = rows.length;
console.log(JSON.stringify({ slice, n, candidates: pages.length, glomar: { correct: ours, accuracy: ours / n }, modSpeling: { correct: base, accuracy: base / n } }, null, 1));
