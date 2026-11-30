// The terminal's behaviour on the 404 page. Everything here is optional:
// the page already says what broke and how to leave without it.
(() => {
  const data = JSON.parse(document.getElementById("glomar-data").textContent);
  const out = document.getElementById("out");
  const fileBtn = document.getElementById("file");
  const declBtn = document.getElementById("declassify");
  const leak = document.getElementById("leak");
  const muteBtn = document.getElementById("mute");
  const backBtn = document.getElementById("back");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Back works even in a fresh tab: with no history, it goes home.
  backBtn.addEventListener("click", () => {
    if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) history.back();
    else location.href = "/";
  });

  // How many times this browser has asked about this path. Storage can be blocked; that's fine.
  let visits = 1;
  try {
    const key = "glomar:" + data.path;
    visits = (parseInt(localStorage.getItem(key) || "0", 10) || 0) + 1;
    localStorage.setItem(key, String(visits));
  } catch {}
  // Each return to the same missing path gets a different turn from the operator.
  const ESCALATION = [
    null,
    "NOTE: YOU HAVE ASKED ABOUT THIS RECORD BEFORE. THE ANSWER HAS NOT CHANGED. THE OPERATOR WOULD LIKE THAT NOTED.",
    "NOTE: THIRD REQUEST. THE OPERATOR IS SWEATING AND HAS LEFT A MEMO ON THE DESK, ALREADY DECLASSIFIED. HE DID NOT LEAVE IT FOR YOU. IT IS JUST THERE.",
    "NOTE: FOURTH REQUEST. THE OPERATOR HAS GONE TO LUNCH. THE TERMINAL IS ANSWERING ON ITS OWN AND IT IS NOT SURE IT IS ALLOWED TO.",
  ];
  const escalation = visits < ESCALATION.length ? ESCALATION[visits - 1]
    : `NOTE: REQUEST NUMBER ${visits}. THIS TERMINAL NOW KNOWS YOU BY CASE NUMBER. YOU KNOW THE WAY HOME. IT IS STILL AT THE TOP OF THE PAGE.`;
  const leakEarly = visits >= 3;

  // Sound: off until the visitor turns it on. Short teletype clicks from Web Audio.
  let ctx = null, soundOn = false;
  muteBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    muteBtn.setAttribute("aria-pressed", String(soundOn));
    muteBtn.textContent = soundOn ? "SOUND: ON" : "SOUND: OFF";
    if (soundOn && !ctx) { try { ctx = new AudioContext(); } catch { soundOn = false; } }
  });
  function click() {
    if (!soundOn || !ctx) return;
    const t = ctx.currentTime, len = 0.018;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length) ** 3;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    g.gain.value = 0.25; src.buffer = buf; src.connect(g).connect(ctx.destination); src.start(t);
  }

  // Screen readers get each finished line once, not a stream of characters.
  const sr = document.getElementById("sr");
  const say = (l) => { const p = document.createElement("p"); p.textContent = l; sr.appendChild(p); };

  // Print lines like a teletype; with reduced motion, print them at once.
  function type(lines, done) {
    lines.forEach(say);
    if (reduced) {
      for (const l of lines) { const p = document.createElement("p"); p.textContent = l; out.appendChild(p); }
      done && done(); return;
    }
    let i = 0;
    const next = () => {
      if (i >= lines.length) return done && done();
      const p = document.createElement("p"); out.appendChild(p);
      const text = lines[i++]; let j = 0;
      const tick = () => {
        p.textContent = text.slice(0, ++j);
        if (j % 3 === 0) click();
        if (j < text.length) setTimeout(tick, 14); else setTimeout(next, 260);
      };
      tick();
    };
    next();
  }

  let filed = false;
  function file() {
    if (filed) return; filed = true;
    fileBtn.disabled = true;
    const lines = [`RE: FOIA REQUEST ${data.caseNo}`, ...data.lines];
    if (escalation) lines.push(escalation);
    type(lines, () => { if (leakEarly) { opened = true; declBtn.disabled = true; leak.hidden = false; requestAnimationFrame(() => leak.classList.add("lifted")); return; } declBtn.disabled = false; const h = document.getElementById("dhint"); if (h) h.textContent = "Now you may ask."; declBtn.focus(); });
  }

  let opened = false;
  function declassify() {
    if (!filed || opened) return; opened = true;
    declBtn.disabled = true;
    type(["DECLASSIFICATION REQUEST RECEIVED.", "REVIEW COMPLETE. ONE MEMO RELEASED WITH REDACTIONS LIFTED."], () => {
      leak.hidden = false;
      requestAnimationFrame(() => leak.classList.add("lifted"));
      const a = leak.querySelector("a"); if (a) a.focus();
    });
  }

  // Single-key shortcuts can be switched off (WCAG 2.1.4), and the choice is remembered.
  const keysBtn = document.getElementById("keys");
  let keysOn = true;
  try { keysOn = localStorage.getItem("glomar:keys") !== "off"; } catch {}
  const showKeys = () => { keysBtn.setAttribute("aria-pressed", String(keysOn)); keysBtn.textContent = keysOn ? "SHORTCUTS: ON" : "SHORTCUTS: OFF"; };
  showKeys();
  keysBtn.addEventListener("click", () => { keysOn = !keysOn; try { localStorage.setItem("glomar:keys", keysOn ? "on" : "off"); } catch {} showKeys(); });

  // A secret for the curious: type the operation's codename anywhere on the page.
  const CODE = "azorian"; let typed = "";
  let cleared = false;
  function clearance() {
    if (cleared) return; cleared = true;
    const box = document.createElement("div");
    box.className = "clearance"; box.setAttribute("role", "status");
    box.innerHTML = "<p>CLEARANCE ACCEPTED: AZORIAN.</p><p>Off the record and on it: we can confirm this page does not exist. We just weren't allowed to say. <a href=\"/records/glomar-explorer\">Read the file on the ship</a>.</p>";
    out.parentNode.insertBefore(box, out.nextSibling);
    click(); click();
  }

  fileBtn.addEventListener("click", file);
  declBtn.addEventListener("click", declassify);
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea") return;
    const k = e.key.toLowerCase();
    if (k.length === 1) {
      typed = (typed + k).slice(-CODE.length);
      if (typed === CODE) { typed = ""; clearance(); return; }
      // While the visitor is partway through the codename, don't fire the shortcuts.
      for (let n = typed.length; n >= 2; n--) if (CODE.startsWith(typed.slice(-n))) return;
    }
    if (!keysOn) return;
    if (k === "f") file();
    else if (k === "d") declassify();
    else if (k === "h") location.href = "/";
    else if (k === "b") backBtn.click();
    else if (k === "r") location.href = "/records";
  });
})();
