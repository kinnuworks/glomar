# Glomar

**The 404 that won't confirm.** A records terminal from 1975 that can neither confirm nor deny your page ever existed, then tells you, off the record, where you meant to go.

Live: **https://glomar.vercel.app** · try a page that doesn't exist: https://glomar.vercel.app/this-does-not-exist

## Try it in 30 seconds

1. Open https://glomar.vercel.app/recrods/2019/old-post.php (any made-up path works, shallow or nested).
2. Open DevTools, Network, filter by Doc: the document status is **404**, and the response headers carry `X-Glomar-Statement`.
3. Press **F** to file the request. The terminal prints a statement written from the path you typed.
4. Press **D** to request declassification. A memo comes out with its redactions lifting: the page you probably meant.
5. Leave any time with **H** (home), **B** (back, which goes home in a fresh tab) or **R** (records index). Reload the same path twice more and the operator starts to notice.

Or from a terminal:

```bash
curl -i https://glomar.vercel.app/recrods
curl -H "Accept: application/json" https://glomar.vercel.app/recrods
```

## Why "Glomar"

The HTTP standard says a 404 means the server did not find the page "or is not willing to disclose that one exists", and that a 404 "does not indicate whether this lack of representation is temporary or permanent" ([RFC 9110, 15.5.5](https://www.rfc-editor.org/rfc/rfc9110#section-15.5.5)). A 404 never has to say whether your page was deleted, moved, never written or hidden.

That is a Glomar response. In 1975 the CIA was asked, under the Freedom of Information Act, for records about a recovery vessel called the Hughes Glomar Explorer, and answered that it could "neither confirm nor deny" that they existed ([National Archives](https://www.archives.gov/ogis/resources/foia-ombuds-observer/2024-01)). This page says the quiet part out loud, then helps anyway.

World: **Old Computer**. The era is a 1975 government records terminal: amber phosphor, fixed-width print, a FOIA case number, keyboard keys for everything.

## How it works

- `vercel.json` serves real files first (`handle: filesystem`), then sends every other path to one function, `api/glomar.js`. That function always answers **HTTP 404**, so no missing route can come back as a 200.
- `lib/glomar.js` writes the statement from the path itself: how many folders deep it goes, any year in it, any file extension, characters a teletype can't print, very long requests, and scanner probes like `/.env` or `/wp-login.php` (those get "no comment"). The same path always gets the same statement.
- The off-the-record guess compares your path with every real page, letter by letter, counting swapped letters as one slip. If the whole path is too far off, it tries the leading part (`/recrods/2019/x` still finds `/records`). Below the cutoff it says it has nothing, rather than guessing wrong.
- `public/terminal.js` adds the teletype, the F and D keys, the redaction lift and the return-visit notes. Without JavaScript, the page still explains the miss, shows the statement and offers the way out.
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

## AI disclosure and credits

AI tools were used, as the rules ask us to list:

- **Claude Code (Anthropic)**: research, comparing ideas, writing the code, the copy and this README, and testing.
- **Codex CLI (OpenAI)**: one of the automated reviewers when comparing candidate ideas before the build.

No third-party code, fonts, images or audio. The teletype clicks are generated in the browser with the Web Audio API. Quotations come from the sources linked above and on the site's records pages.

Built solo for the [404 Hackathon by haX.baby](https://hax.baby/hack404), 29 to 30 November 2026.
