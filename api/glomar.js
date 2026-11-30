// Every route that is not a real file lands here and gets an honest HTTP 404.
import { RECORDS, bestGuess, statement, caseNumber, decodeSafe } from "../lib/glomar.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ascii = (s) => s.replace(/[^\x20-\x7e]/g, "?");

export default function handler(req, res) {
  const url = new URL(req.url, "http://x");
  const raw = req.headers["x-original-path"] || url.searchParams.get("p") || url.pathname;
  const path = ("/" + String(raw).replace(/^\/+/, "")).slice(0, 300);
  const shown = decodeSafe(path);
  const lines = statement(path);
  const guess = bestGuess(path, RECORDS.map((r) => r.path));
  const leak = guess ? RECORDS.find((r) => r.path === guess.candidate) : null;
  const conf = guess ? Math.round(guess.score * 100) : 0;
  const caseNo = caseNumber(path);

  res.statusCode = 404;
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Accept, User-Agent");
  res.setHeader("X-Glomar-Statement", ascii(`We can neither confirm nor deny that ${path.slice(0, 80)} ever existed.`));
  if (leak) res.setHeader("Link", `<${leak.path}>; rel="alternate"; title="off the record"`);

  const ua = String(req.headers["user-agent"] || "");
  const accept = String(req.headers["accept"] || "");
  if (/json/.test(accept) && !/html/.test(accept)) {
    res.setHeader("Content-Type", "application/problem+json");
    return res.end(JSON.stringify({
      type: "https://www.rfc-editor.org/rfc/rfc9110#section-15.5.5",
      title: "Not Found",
      status: 404,
      detail: lines.join(" "),
      instance: path,
      case: caseNo,
      offTheRecord: leak ? { path: leak.path, title: leak.title, confidence: conf / 100 } : null,
      home: "/",
    }, null, 2));
  }
  if (/curl|wget|httpie/i.test(ua) && !/html/.test(accept)) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end([
      `HTTP 404 · CASE ${caseNo}`,
      `RE: ${ascii(shown)}`,
      "",
      ...lines,
      "",
      leak ? `OFF THE RECORD: you probably meant ${leak.path} (${leak.title}, ${conf}% match).` : "OFF THE RECORD: nothing here resembles anything we keep.",
      "HOME: /",
      "",
    ].join("\n"));
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(page({ path, shown, lines, leak, conf, caseNo }));
}

function page({ path, shown, lines, leak, conf, caseNo }) {
  const data = { path, lines, caseNo, leak: leak ? { path: leak.path, title: leak.title, conf } : null };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Not found: ${esc(shown)} · 404 · Glomar</title>
<meta name="description" content="Page not found. A 1975 records terminal that can neither confirm nor deny your page ever existed, then tells you where to go.">
<link rel="stylesheet" href="/style.css">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>
<body class="is-404">
<a class="skip" href="#escape">Skip to the way out</a>
<div class="crt">
<header class="bar">
  <span>GLOMAR RECORDS TERMINAL · MOD 75</span>
  <button type="button" id="mute" class="key" aria-pressed="true" title="Sound is off. Press to turn on teletype sound.">SOUND: OFF</button>
</header>
<main>
  <section class="plain" aria-labelledby="h">
    <h1 id="h">404: page not found</h1>
    <p>Nothing on this site lives at <code class="path">${esc(shown)}</code>. The link may be mistyped, or the page may never have existed. Below, a records terminal from 1975 answers your request the way that agency would have.</p>
    <nav id="escape" class="escape" aria-label="Ways out">
      <a class="key" href="/">[H] Home</a>
      <button type="button" class="key" id="back">[B] Back</button>
      <a class="key" href="/records">[R] Records index</a>
      ${leak ? `<a class="key leak-link" href="${esc(leak.path)}">Did you mean ${esc(leak.path)}?</a>` : ""}
    </nav>
  </section>

  <section class="terminal" aria-labelledby="t">
    <h2 id="t" class="label">FOIA REQUEST ${esc(caseNo)} · RE: <span class="path">${esc(shown)}</span></h2>
    <div id="out" class="out" aria-live="polite">
      <p class="dim">REQUEST RECEIVED. RESPONSE ON FILE.</p>
      <noscript>${lines.map((l) => `<p>${esc(l)}</p>`).join("")}</noscript>
    </div>
    <div class="actions">
      <button type="button" class="key big" id="file">[F] File the request</button>
      <button type="button" class="key big" id="declassify" disabled>[D] Request declassification</button>
    </div>
    <div id="leak" class="leak" hidden>
      <p class="dim">MEMO · OFF THE RECORD · NOT FOR ATTRIBUTION</p>
      ${leak
        ? `<p>Between us: you were probably looking for <a href="${esc(leak.path)}"><span class="redact">${esc(leak.title)}</span> <code class="redact">${esc(leak.path)}</code></a>. <span class="dim">(${conf}% match. We never said this.)</span></p>`
        : `<p>Between us: nothing we keep looks like <code>${esc(shown)}</code>. <span class="redact">Try the records index, or go home.</span></p>`}
    </div>
  </section>
</main>
<footer class="foot">
  <p>Status sent with this page: <strong>HTTP 404 Not Found</strong>. Check it yourself: open DevTools, Network, Doc. The response headers carry our statement for the record.</p>
  <p><a href="/records/rfc-9110">Why a 404 doesn't have to tell you</a> · <a href="/colophon">Colophon</a></p>
</footer>
</div>
<script id="glomar-data" type="application/json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
<script src="/terminal.js" defer></script>
</body>
</html>`;
}
