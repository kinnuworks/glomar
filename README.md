# Glomar

**The 404 that won't confirm.** A records terminal from 1975 that can neither confirm nor deny your page ever existed, then tells you, off the record, where you meant to go.

One small serverless function answers every missing path with a real HTTP 404 and writes the terminal's statement from the path itself, by plain rules (no AI at runtime). A plain "Did you mean..." link and Home, Back and Records sit at the top for anyone who doesn't want to play.

Live: **https://hax-baby-404.vercel.app** · try a page that doesn't exist: https://hax-baby-404.vercel.app/this-does-not-exist

## Try it in 30 seconds

1. Open https://hax-baby-404.vercel.app/recrods/2019/old-post.php (any made-up path works, shallow or nested).
2. Open DevTools, Network, filter by Doc: the document status is **404**, and the response headers carry `X-Glomar-Statement`.
3. Press **F** to file the request. The terminal prints a statement written from the path you typed.
4. Press **D** to request declassification. A memo comes out with its redactions lifting: the page you probably meant.
5. Leave any time with **H** (home), **B** (back; in a fresh tab with no history it takes you home) or **R** (records index).
6. Reload the same path two more times: the operator notices you asking again and says so.
7. The declassified memo ends with a clue. Type the codename anywhere on the page.

Or from a terminal:

```bash
curl -i https://hax-baby-404.vercel.app/recrods
curl -H "Accept: application/json" https://hax-baby-404.vercel.app/recrods
```

## What we checked (30 November 2026)

- **Status codes, live:** `bash tests/live.sh` sends shallow, nested, encoded and probe paths (`/ghost`, `/deep/lost/page`, `/a/b/c`, `/caf%C3%A9`, `/.env`, `/wp-login.php`...) to the live site and expects **404** for every one, **200** for every real page and asset, **410** for `/records/shredded` and **451** with `Link: rel="blocked-by"` for `/records/withheld`. All pass.
- **Unit tests:** `npm test`: the matcher, the statement writer, and a test that every inline script on the site parses. 7 of 7 pass.
- **Browser:** no console errors on the 404 page in Chrome; the document status in DevTools reads 404; the skip link is the first Tab stop; every action works from the keyboard (F, D, H, B, R) and from buttons; the shortcuts can be switched off.
- **Phone and laptop:** Lighthouse on the 404 page's exact HTML (Lighthouse refuses to score a page that returns 404, so we served the same HTML locally): performance 100, accessibility 100, best practices 100 on its mobile profile, and accessibility 100 at 360 px wide.
- **Reduced motion:** with `prefers-reduced-motion`, the teletype prints at once, the redaction bars don't animate and the scanlines are off.
- **Fresh tab:** Back goes home when there is no history to go back to.
- **Security:** the typed path is escaped everywhere it is shown; the response header strips anything outside printable ASCII.

## Why "Glomar"

The HTTP standard says a 404 means the server did not find the page "or is not willing to disclose that one exists", and that a 404 "does not indicate whether this lack of representation is temporary or permanent" ([RFC 9110, 15.5.5](https://www.rfc-editor.org/rfc/rfc9110#section-15.5.5)). A 404 never has to say whether your page was deleted, moved, never written or hidden.

That is a Glomar response. In 1975 the CIA was asked, under the Freedom of Information Act, for records about a recovery vessel called the Hughes Glomar Explorer, and answered that it could "neither confirm nor deny" that they existed ([National Archives](https://www.archives.gov/ogis/resources/foia-ombuds-observer/2024-01)). This page says the quiet part out loud, then helps anyway.

World: **Old Computer**. The era is a 1975 government records terminal: amber phosphor, fixed-width print, a FOIA case number, keyboard keys for everything.

## How it works

- `vercel.json` serves real files first (`handle: filesystem`), then sends every other path to one function, `api/glomar.js`. That function always answers **HTTP 404**, so no missing route can come back as a 200.
- `lib/glomar.js` writes the statement from the path itself: how many folders deep it goes, any year in it, any file extension, characters a teletype can't print, very long requests, and scanner probes like `/.env` or `/wp-login.php` (those get "no comment"). The same path always gets the same statement.
- The off-the-record guess compares your path with every real page, letter by letter, counting swapped letters as one slip. If the whole path is too far off, it tries the leading part (`/recrods/2019/x` still finds `/records`). Below the cutoff it says it has nothing, rather than guessing wrong.
- `public/terminal.js` adds the teletype, the F and D keys (single-key shortcuts can be switched off with the SHORTCUTS button), the redaction lift, the return-visit notes and the codename secret. Screen readers get each finished line once through a separate live region. Without JavaScript, the page still explains the miss, shows the statement and offers the way out.
- Accessibility: the explanation and the exits come first in the page, every line is real text (no canvas), output is announced through `aria-live`, there's a skip link, every action has a key and a button, motion stops under `prefers-reduced-motion`, and sound is off until you turn it on (with a visible switch).
- No frameworks, no web fonts, no images, no trackers, no third-party requests. The 404 page is about 3 KB of HTML plus 3 KB of CSS and 4 KB of JavaScript.

## Run it locally

Requires Node 18 or newer and the Vercel CLI (`npm i -g vercel`).

```bash
npm test                 # matcher and statement tests (node --test)
vercel dev               # serves the site locally, then try http://localhost:3000/anything
node scripts/pages.mjs   # regenerates the real pages in public/
GLOMAR_URL=http://localhost:3000 bash tests/live.sh   # the judges' bench test against any host
```

## Files

```
api/glomar.js        the 404 handler (HTML, plain text for curl, problem+json)
lib/glomar.js        records, matcher, statement writer
public/              real pages, styles, terminal script
scripts/pages.mjs    writes the real pages
tests/               unit tests and the live bench test
vercel.json          filesystem first, then everything to the 404 handler
```

## Evidence

> Evidence, stated plainly: no real users yet; it was built for this hackathon. Instead: a back-test on Wikipedia's list of common misspellings against Apache mod_speling. It reruns from the repo with one command.

> Claim: Glomar's off-the-record guess names the intended page for 2,079 of 2,155 real misspellings.
> Evidence type: Back-test on public data (Wikipedia "Lists of common misspellings/For machines", revision 1199637275), not real users.
> Data: https://en.wikipedia.org/wiki/Wikipedia:Lists_of_common_misspellings/For_machines, CC BY-SA 4.0, 4,310 misspellings, held-out half of 2,155, 3,268 candidate pages (one per correct word). Baseline: Apache mod_speling's documented one-edit rule scores 84.4% (95% interval 82.8% to 85.9%) on the same split.
> Result: 96.5% (95% interval 95.6% to 97.2%).
> Rerun: `node evidence/backtest.mjs --slice test` at tag `backtest-frozen`. Limits: dictionary words, not real site URLs; the plan, split seed and baseline were committed before the run (evidence/EVAL_PLAN.md); the held-out half was scored once.

Limits in numbers: zero real users; one public list of English misspellings; the result says nothing yet about how often real visitors mistype real URLs on a real site.

## AI disclosure and credits

AI tools were used, as the rules ask us to list:

- **Claude Code (Anthropic)**: research, comparing ideas, writing the code, the copy and this README, and testing.
- **Codex CLI (OpenAI)**: one of the automated reviewers when comparing candidate ideas before the build.

No third-party code, fonts, images or audio. The teletype clicks are generated in the browser with the Web Audio API. Quotations come from the sources linked above and on the site's records pages.

Built solo for the [404 Hackathon by haX.baby](https://hax.baby/hack404), 29 to 30 November 2026.

Timeline, for the record: the only commit before kickoff (13a232a, 27 November) is `evidence/EVAL_PLAN.md`, the evaluation plan, committed on purpose before any code or result existed so the back-test's question, data, split and baseline couldn't be bent afterwards. The rules allow planning before 17:17 IST. Every line of the site's code and design was written after the problem statement was released.
