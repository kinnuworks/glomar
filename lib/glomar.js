// Shared logic: the record index, the matcher and the statement writer.
// Used by the serverless 404 handler and by the evidence back-test.

export const RECORDS = [
  { path: "/", title: "Terminal home" },
  { path: "/records", title: "Index of acknowledged records" },
  { path: "/records/glomar-explorer", title: "The ship behind the phrase" },
  { path: "/records/rfc-9110", title: "What a 404 is allowed to say" },
  { path: "/records/procedure", title: "How this terminal answers" },
  { path: "/colophon", title: "Colophon, credits and AI disclosure" },
];

// Restricted Damerau-Levenshtein (optimal string alignment) distance.
export function distance(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

const norm = (s) => s.toLowerCase().replace(/\.(html?|php|aspx?)$/, "").replace(/[^a-z0-9/]+/g, "-").replace(/\/+$/, "");

// Score one candidate word or path against a query: 1 is identical, 0 is nothing alike.
export function similarity(query, candidate) {
  const q = norm(query), c = norm(candidate);
  if (!q || !c) return 0;
  const full = 1 - distance(q, c) / Math.max(q.length, c.length);
  const qLast = q.split("/").filter(Boolean).pop() || q;
  const cLast = c.split("/").filter(Boolean).pop() || c;
  const last = 1 - distance(qLast, cLast) / Math.max(qLast.length, cLast.length);
  const words = qLast.split("-").filter((w) => w.length > 2);
  const shared = words.some((w) => cLast.includes(w)) ? 0.15 : 0;
  return Math.min(1, Math.max(full, last * 0.95) + shared);
}

// Best guess among candidates, or null when nothing clears the cutoff.
export function bestGuess(query, candidates, cutoff = 0.5) {
  // Try the whole path and each leading part of it (/a/b/c, /a/b, /a), so a
  // mistyped section still points at that section when the rest is unknown.
  const segs = String(query).split("/").filter(Boolean);
  const queries = segs.length > 1 ? segs.map((_, i) => "/" + segs.slice(0, segs.length - i).join("/")) : [query];
  let best = null;
  queries.forEach((q, depth) => {
    if (depth > 0 && best && best.score >= 0.7) return;
    for (const c of candidates) {
      if (c === "/") continue;
      const score = similarity(q, c) - depth * 0.05;
      if (!best || score > best.score) best = { candidate: c, score };
    }
  });
  return best && best.score >= cutoff ? best : null;
}

// Small deterministic hash so the same path always gets the same statement.
export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const OPENERS = [
  "THE AGENCY CAN NEITHER CONFIRM NOR DENY THE EXISTENCE OR NONEXISTENCE OF RECORDS RESPONSIVE TO YOUR REQUEST.",
  "WE CAN NEITHER CONFIRM NOR DENY THAT A RECORD AT THIS ADDRESS HAS EVER BEEN KEPT.",
  "THIS TERMINAL CAN NEITHER CONFIRM NOR DENY THAT YOUR PAGE EXISTED, EXISTS, OR WAS EVER CONTEMPLATED.",
];
const ASIDES = [
  "THE FACT OF THE EXISTENCE OR NONEXISTENCE OF SUCH A RECORD IS ITSELF A MATTER WE DO NOT DISCUSS.",
  "ANY RESEMBLANCE BETWEEN YOUR REQUEST AND A REAL RECORD IS NOT ACKNOWLEDGED.",
  "THE OPERATOR ON DUTY HAS BEEN INSTRUCTED TO LOOK CALM.",
  "THIS RESPONSE SHOULD NOT BE READ AS A SUGGESTION THAT THE RECORD WAS LOST, MOVED, SHREDDED OR NEVER WRITTEN.",
  "THE FILING CABINET IN QUESTION IS NOT IN THIS ROOM. THERE IS NO FILING CABINET.",
  "YOUR REQUEST HAS BEEN LOGGED ON PAPER THAT WILL NOT BE KEPT.",
];

const PROBES = /(^|\/)(\.env|\.git|wp-login|wp-admin|xmlrpc|phpmyadmin|admin|config|\.aws|server-status|cgi-bin)/i;

// The statement for a missing path, as a list of lines. Deterministic per path.
export function statement(rawPath) {
  const path = rawPath || "/";
  const h = hash(path);
  const segs = path.split("/").filter(Boolean);
  const lines = [OPENERS[h % OPENERS.length]];
  const year = path.match(/(19|20)\d\d/);
  const ext = path.match(/\.([a-z0-9]{1,5})$/i);
  if (PROBES.test(path)) {
    lines.push("REQUEST CLASSIFIED AS AN AUTOMATED PROBE. NO COMMENT. NO FURTHER COMMENT. NO COMMENT ON THE NUMBER OF COMMENTS.");
  } else {
    if (segs.length >= 3) lines.push(`THE HYPOTHETICAL RECORD WOULD BE FILED ${segs.length} DRAWERS DEEP. THE AGENCY DOES NOT ACKNOWLEDGE THAT THOSE DRAWERS EXIST.`);
    if (year) lines.push(`RECORDS FROM ${year[0]}, IF ANY WERE KEPT, WOULD STILL BE UNDER REVIEW.`);
    if (ext) lines.push(`THIS SYSTEM HAS NEVER ACKNOWLEDGED A FILE ENDING IN .${ext[1].toUpperCase()}.`);
    if (/[^\x00-\x7f]/.test(decodeSafe(path))) lines.push("YOUR REQUEST CONTAINS CHARACTERS THIS TELETYPE CANNOT PRINT. IT HAS BEEN TREATED AS A SIGNATURE.");
    if (path.length > 60) lines.push("THE REQUEST IS LONGER THAN ANY RECORD THE AGENCY WOULD ADMIT TO HOLDING.");
    if (segs.length < 3 && !year && !ext && path.length <= 60) lines.push(ASIDES[(h >>> 3) % ASIDES.length]);
  }
  return lines;
}

export function decodeSafe(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

// A short case number for the request, e.g. "F-1975-04A7".
export function caseNumber(path) {
  return "F-1975-" + (hash(path) % 0xffff).toString(16).toUpperCase().padStart(4, "0");
}
