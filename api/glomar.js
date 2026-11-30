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

  // Two acknowledged siblings: a record the agency admits it shredded (410), and one
  // withheld on a (fictional) legal demand (451). Every other missing path is a 404.
  const sibling = path === "/records/shredded" ? 410 : path === "/records/withheld" ? 451 : 404;
  res.statusCode = sibling;
  if (sibling !== 404) return res.end(siblingPage(sibling, res));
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
  <span class="toggles">
    <button type="button" id="keys" class="key" aria-pressed="true">SHORTCUTS: ON</button>
    <button type="button" id="mute" class="key" aria-pressed="false">SOUND: OFF</button>
  </span>
</header>
<main>
  <section class="plain" aria-labelledby="h">
    <h1 id="h">404: page not found</h1>
    <p>Nothing on this site lives at <code class="path">${esc(shown)}</code>. The link may be mistyped, or the page may never have existed. Below, a records terminal from 1975 answers your request the way that agency would have.</p>
    <details class="langs">
      <summary>Not in English? हिन्दी · Español</summary>
      <p lang="hi">यह पेज इस साइट पर नहीं है। हो सकता है लिंक गलत टाइप हुआ हो, या यह पेज कभी था ही नहीं। होम पर जाने के लिए H दबाएँ, या नीचे दिए बटन इस्तेमाल करें।</p>
      <p lang="es">Esta página no existe en este sitio. Puede que el enlace esté mal escrito o que la página nunca haya existido. Pulsa H para volver al inicio o usa los botones de abajo.</p>
    </details>
    <nav id="escape" class="escape" aria-label="Ways out">
      <a class="key" href="/">[H] Home</a>
      <button type="button" class="key" id="back">[B] Back</button>
      <a class="key" href="/records">[R] Records index</a>
      ${leak ? `<a class="key leak-link" href="${esc(leak.path)}">Did you mean ${esc(leak.path)}?</a>` : ""}
    </nav>
  </section>

  <section class="terminal" aria-labelledby="t">
    <h2 id="t" class="label">FOIA REQUEST ${esc(caseNo)} · RE: <span class="path">${esc(shown)}</span></h2>
    <div id="sr" class="sr-only" aria-live="polite"></div>
    <div id="out" class="out" aria-hidden="true">
      <p class="dim">REQUEST RECEIVED. RESPONSE ON FILE.</p>
      <noscript>${lines.map((l) => `<p>${esc(l)}</p>`).join("")}</noscript>
    </div>
    <div class="actions">
      <button type="button" class="key big" id="file">[F] File the request</button>
      <button type="button" class="key big" id="declassify" disabled aria-describedby="dhint">[D] Request declassification</button>
      <span id="dhint" class="dim hint">File the request first.</span>
    </div>
    <div id="leak" class="leak" hidden>
      <p class="dim">MEMO · DECLASSIFIED IN PART · CASE ${esc(caseNo)}</p>
      <p>Subject: <code>${esc(shown)}</code>. Finding: <span class="redact">no such record exists on this system, and none ever did.</span> Reason this could not be said earlier: <span class="redact">a 404 is allowed to keep that to itself (RFC 9110, 15.5.5).</span></p>
      ${leak
        ? `<p>Off the record: <a href="${esc(leak.path)}"><span class="redact">the file you wanted is “${esc(leak.title)}”</span>, at <code class="redact">${esc(leak.path)}</code></a> <span class="dim">(${conf}% match)</span>.</p>`
        : `<p>Off the record: <span class="redact">nothing we keep resembles it. The records index is the closest thing to a map.</span></p>`}
      <p class="dim">Further access requires the operation's codename. Hint: it is written in <a href="/records/glomar-explorer">the file on the ship</a>. <span class="redact">A _ O R _ A N</span></p>
    </div>
  </section>
</main>
<form class="ask" action="/" method="get" role="search" aria-label="Ask about another record">
  <label for="ask">Ask about another record:</label>
  <input id="ask" name="p" class="key" autocomplete="off" placeholder="/records" spellcheck="false">
  <button class="key" type="submit">Request</button>
</form>
<p class="doors">Other answers this terminal is allowed to give: <a href="/records/shredded">410 Gone</a> · <a href="/records/withheld">451 Withheld</a></p>
<footer class="foot">
  <p>Status sent with this page: <strong>HTTP 404 Not Found</strong>. Check it yourself: open DevTools, Network, Doc. The response headers carry our statement for the record.</p>
  <p><a href="/records/rfc-9110">Why a 404 doesn't have to tell you</a> · <a href="/colophon">Colophon</a></p>
</footer>
</div>
<script id="glomar-data" type="application/json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
<script src="/terminal.js" defer></script>
<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch(function(){});</script>
</body>
</html>`;
}

function siblingPage(code, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  if (code === 451) res.setHeader("Link", '</records/procedure>; rel="blocked-by"; title="The Office of Imaginary Legal Demands (fictional)"');
  const title = code === 410 ? "410: shredded" : "451: withheld";
  const body = code === 410
    ? `<p>This one we can confirm. The record existed, and it was shredded on purpose. The standard says a server should send <strong>410 Gone</strong> when it knows a page is gone for good, and this time we know.</p><p class="dim">THE SHREDDER HAS ASKED NOT TO BE NAMED.</p>`
    : `<p>This record is withheld because of a legal demand. The demand is fictional, and so is the office that sent it, but the status is real: <strong>451 Unavailable For Legal Reasons</strong>, with a <code>Link: rel="blocked-by"</code> header naming who blocked it, as RFC 7725 asks.</p><p class="dim">THE OPERATOR HAS BEEN ADVISED TO STOP TALKING.</p>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · Glomar</title><link rel="stylesheet" href="/style.css"><link rel="icon" href="/favicon.svg" type="image/svg+xml"></head><body><div class="crt page"><header class="bar"><span>GLOMAR RECORDS TERMINAL · MOD 75</span><a href="/">HOME</a></header><main><h1>${title}</h1>${body}<nav class="escape" aria-label="Ways out"><a class="key" href="/">Home</a> <a class="key" href="/records">Records index</a> <a class="key" href="/records/rfc-9110">What the codes mean</a></nav></main><footer class="foot"><p>Status sent with this page: <strong>HTTP ${code}</strong>.</p></footer></div></body></html>`;
}
