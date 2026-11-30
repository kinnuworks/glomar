// Writes the acknowledged records (the site's real pages) into public/.
// Run: node scripts/pages.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const shell = (title, body) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Glomar</title>
<meta name="description" content="Glomar: a 404 page that can neither confirm nor deny your page ever existed.">
<link rel="stylesheet" href="/style.css">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
</head>
<body>
<div class="crt page">
<header class="bar"><span>GLOMAR RECORDS TERMINAL · MOD 75</span><a href="/">HOME</a></header>
<main>
${body}
</main>
<footer class="foot"><p><a href="/">Home</a> · <a href="/records">Records index</a> · <a href="/colophon">Colophon</a></p></footer>
</div>
</body>
</html>
`;

const pages = {
  "index.html": shell("Terminal home", `
<script>(function(){var q=new URLSearchParams(location.search).get("p");if(q){q=q.trim().replace(/^\\/+/,"");location.replace("/"+encodeURI(q||"a-record-that-does-not-exist"));}})();</script>
<h1>Glomar</h1>
<p class="tag">The 404 that won't confirm.</p>
<section class="terminal" aria-labelledby="demo-h">
  <h2 id="demo-h" class="label">FOIA REQUEST F-1975-0404 · RE: <span class="path">/the-page-you-lost</span></h2>
  <div class="out" id="demo">
    <p>THE AGENCY CAN NEITHER CONFIRM NOR DENY THE EXISTENCE OR NONEXISTENCE OF RECORDS RESPONSIVE TO YOUR REQUEST.</p>
    <p class="dim">OFF THE RECORD: <span class="redact-static">YOU PROBABLY WANTED THE HOME PAGE.</span> WE NEVER SAID THIS.</p>
  </div>
  <p><a class="key big" id="go" href="/files/1947/roswell-weather-balloon.pdf">Go somewhere that doesn't exist</a></p>
</section>
<p>This site is a records terminal from 1975. Ask it for any page that doesn't exist and it answers the way a records office famously answered a request in 1975: it can neither confirm nor deny that the record ever existed. Then, off the record, it tells you where you probably meant to go. Every one of those answers comes with a real <strong>HTTP 404</strong>.</p>
<script>(function(){var p=["/files/1947/roswell-weather-balloon.pdf","/minutes/meeting-that-never-happened","/agents/jones/real-name","/budget/2026/line-item-redacted","/the-moon-landing-tapes","/drawer/7/folder/3/page/404","/recrods","/classified/sandwich-order"];var a=document.getElementById("go");a.href=p[Math.floor(Math.random()*p.length)];})();</script>
<form class="plain" action="/records" onsubmit="event.preventDefault();var v=this.q.value.trim().replace(/^\\/+/,'');location.href='/'+encodeURI(v||'a-record-that-does-not-exist');">
  <label for="q">Ask about a record (type any path, real or not):</label>
  <p><input id="q" name="q" class="key" style="width:100%;margin-top:8px" placeholder="/the-page-you-lost" autocomplete="off"></p>
  <button class="key" type="submit">[ENTER] Request the record</button>
</form>
<p>Try one: <a href="/the-moon-landing-tapes">/the-moon-landing-tapes</a>, <a href="/recrods">/recrods</a>, <a href="/deep/lost/page">/deep/lost/page</a>, <a href="/.env">/.env</a>.</p>
<p>Every one of those returns a real <strong>HTTP 404</strong>. Open DevTools, Network, and look.</p>
`),
  "records.html": shell("Index of acknowledged records", `
<h1>Index of acknowledged records</h1>
<p>These are the only records this terminal admits to. Anything else gets a 404 and a statement.</p>
<ul>
<li><a href="/records/glomar-explorer">The ship behind the phrase</a></li>
<li><a href="/records/rfc-9110">What a 404 is allowed to say</a></li>
<li><a href="/records/procedure">How this terminal answers</a></li>
<li><a href="/colophon">Colophon, credits and AI disclosure</a></li>
</ul>
`),
  "records/glomar-explorer.html": shell("The ship behind the phrase", `
<h1>The ship behind the phrase</h1>
<p>In 1975 a journalist asked the CIA, under the Freedom of Information Act, for records about a recovery vessel known as the Hughes Glomar Explorer. The agency answered that it could "neither confirm nor deny" that such records existed.</p>
<p>The CIA has since told the story of the recovery operation itself, Project AZORIAN (<a href="https://www.cia.gov/stories/story/the-exposing-of-project-azorian">CIA</a>). Some terminals still accept the codename.</p>
<p>That kind of answer is now called a Glomar response, and courts routinely uphold it when an agency explains why. The CIA still uses the formula: its first tweet, on 6 June 2014, read "We can neither confirm nor deny that this is our first tweet."</p>
<p>Sources: <a href="https://www.archives.gov/ogis/resources/foia-ombuds-observer/2024-01">National Archives, Office of Government Information Services</a>; <a href="https://text-message.blogs.archives.gov/2024/11/19/neither-confirm-nor-deny-before-the-glomar-explorer/">National Archives, Text Message blog</a>; <a href="https://www.pbs.org/newshour/nation/cia-posts-first-tweet">PBS NewsHour</a>.</p>
`),
  "records/rfc-9110.html": shell("What a 404 is allowed to say", `
<h1>What a 404 is allowed to say</h1>
<p>The HTTP standard says a 404 means the server "did not find a current representation for the target resource or is not willing to disclose that one exists."</p>
<blockquote>A 404 status code does not indicate whether this lack of representation is temporary or permanent.</blockquote>
<p>So a 404 never has to tell you whether your page was deleted, moved, never written, or hidden on purpose. That is a Glomar response, built into the web. This terminal just says it out loud.</p>
<p>If a server knows a page is gone for good, the standard prefers 410 Gone. Pages withheld because of a legal demand get 451.</p>
<p>Sources: <a href="https://www.rfc-editor.org/rfc/rfc9110#section-15.5.5">RFC 9110, section 15.5.5</a>; <a href="https://www.rfc-editor.org/rfc/rfc7725">RFC 7725</a>.</p>
`),
  "records/procedure.html": shell("How this terminal answers", `
<h1>How this terminal answers</h1>
<ul>
<li>Every address that isn't one of the acknowledged records gets a real HTTP 404 from the server, with the terminal's statement in the page and in an <code>X-Glomar-Statement</code> response header.</li>
<li>The statement is written from what you typed: how deep the path goes, any year in it, any file extension, and whether it looks like an automated probe. The same address always gets the same statement.</li>
<li>Request declassification and a memo is released: the record you most likely meant, found by comparing your address with every acknowledged record, letter by letter, allowing for swapped letters. If nothing is close, the memo says so.</li>
<li>Ask about the same address again and the operator notices.</li>
<li>curl gets a plain-text statement. A client that asks for JSON gets an RFC 9457 problem document.</li>
</ul>
<p>Keys: [F] file the request, [D] request declassification, [H] home, [B] back, [R] records index. Sound is off until you turn it on.</p>
`),
  "offline.html": shell("Offline", `
<h1>No connection, and no comment</h1>
<p>The network is down, so this terminal can't check whether that page exists. It wouldn't have told you anyway.</p>
<p>What still works offline: <a href="/">Home</a> and the <a href="/records">records index</a>, if you've visited them before.</p>
`),
  "colophon.html": shell("Colophon, credits and AI disclosure", `
<h1>Colophon</h1>
<p>Built solo for the 404 Hackathon by haX.baby, in the Old Computer world, between 29 November 17:17 IST and 30 November 17:17 IST, 2026.</p>
<p>Plain HTML, CSS and JavaScript, one serverless function on Vercel for every missing route. No frameworks, no fonts downloaded, no images, no trackers, no third-party requests.</p>
<h2>AI disclosure</h2>
<p>AI tools were used throughout, and are listed here as the rules ask:</p>
<ul>
<li>Claude Code (Anthropic): research, idea comparison, writing the code, the copy and the README, and testing.</li>
<li>Codex CLI (OpenAI): one of the automated reviewers when comparing candidate ideas before the build.</li>
</ul>
<h2>Credits</h2>
<p>No third-party code, fonts, images or audio. The teletype clicks are generated in the browser. Quotations are from the sources linked on each record.</p>
`),
};

for (const [file, html] of Object.entries(pages)) {
  const out = "public/" + file;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
}
console.log("wrote", Object.keys(pages).length, "pages");
