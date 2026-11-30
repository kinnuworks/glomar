#!/usr/bin/env bash
# The judges' bench test against the live site: missing routes (shallow and nested) must
# return HTTP 404 with our page; real pages and assets must return 200.
set -euo pipefail
U="${GLOMAR_URL:-https://hax-baby-404.vercel.app}"
fail=0
expect() { sleep 0.6; local code; code=$(curl -s -o /dev/null -w "%{http_code}" -A "Mozilla/5.0" -H "Accept: text/html" "$U$2"); if [ "$code" != "$1" ]; then echo "FAIL $2: got $code, want $1"; fail=1; else echo "ok   $1 $2"; fi; }
for p in / /records /records/glomar-explorer /records/rfc-9110 /records/procedure /colophon /style.css /terminal.js /favicon.svg /sw.js /offline; do expect 200 "$p"; done
for p in /ghost /this-does-not-exist /deep/lost/page /a/b/c /recrods /.env /wp-login.php "/caf%C3%A9" "/%3Cscript%3E" /index.php /records/nope; do expect 404 "$p"; done
html=$(curl -s -A "Mozilla/5.0" -H "Accept: text/html" "$U/deep/lost/page")
echo "$html" | grep -q "404: page not found" || { echo "FAIL nested 404 page content"; fail=1; }
echo "$html" | grep -q 'href="/"' || { echo "FAIL home link"; fail=1; }
curl -s -A "Mozilla/5.0" "$U/%3Cscript%3Ealert(1)%3C%2Fscript%3E" | grep -q "<script>alert" && { echo "FAIL path not escaped"; fail=1; } || echo "ok   path escaped"
curl -sI "$U/ghost" | grep -qi "^x-glomar-statement:" && echo "ok   statement header" || { echo "FAIL statement header"; fail=1; }
curl -s "$U/recrods" | grep -q "OFF THE RECORD: you probably meant /records" && echo "ok   curl text + guess" || { echo "FAIL curl text"; fail=1; }
curl -s -H "Accept: application/json" "$U/recrods" | grep -q '"status": 404' && echo "ok   problem+json" || { echo "FAIL json"; fail=1; }
expect 410 /records/shredded
expect 451 /records/withheld
curl -sI "$U/records/withheld" | grep -qi 'rel="blocked-by"' && echo "ok   451 blocked-by" || { echo "FAIL 451 blocked-by"; fail=1; }
exit $fail
