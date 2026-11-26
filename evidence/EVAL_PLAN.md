# Evaluation plan

This plan is written and committed before any evaluation run. The commit hash and time of this file show that the question, the data, the baseline and the success rule were fixed before any result existed. If something has to change after a run, the change goes under "Changes after the first run" with its reason, and the original lines stay as they were.

There are no real users in this evaluation. Nobody was recruited, messaged or contacted for it, and our own traffic counts as testing, never as usage.

## Question
When a visitor misspells the name of a page, how often does Glomar's "off the record" guess name the page they meant, compared with Apache's mod_speling one-edit rule?

## Metric and threshold
- Metric: top-1 accuracy. Each record is a real misspelling and its correct word. The candidate pages are every distinct correct word in the whole list (one page per word, as slugs). A guess counts as correct only when the single page offered first is the correct word (for records with several correct words, any of them). Abstaining (offering no guess) counts as wrong.
- Threshold: see Success rule.
- Interval: 95%, from `python3 evidence/interval.py` (Wilson for k of n, bootstrap for a mean or a difference)

## Data
- Dataset: Wikipedia, "Lists of common misspellings/For machines" (https://en.wikipedia.org/wiki/Wikipedia:Lists_of_common_misspellings/For_machines), CC BY-SA 4.0. Lines of the form `misspelling->correct[, correct2]`.
- Version or hash: revision 1199637275 (27 Jan 2024), fetched with ?action=raw&oldid=1199637275; SHA-256 of the current raw page on 27 Nov 2026: 3b6a9290e5aaad968da7ec769a5174adb45247688ef7ae097fd2dd80237a3050 (4,310 lines with ->).
- Split: no dates on entries, so a seeded random split of records: 50% building slice, 50% test slice (Python random.Random(404).shuffle on the list in file order). The test slice is never opened while building; it is scored once, after the matcher is frozen at a tagged commit.

## Baseline
- Whose: Apache HTTP Server mod_speling (https://httpd.apache.org/docs/2.4/mod/mod_speling.html), implemented as documented: a candidate matches if it differs by at most one character insertion, omission, transposition or wrong character (case-insensitive, CheckCaseOnly off); exactly one match is offered as the guess; several matches return a list, scored as correct only if the list's first entry (alphabetical, as Apache sorts) is correct; no match is an abstention. Apache publishes no score on this list, so we compute it on the same split with the same code path. Second reference, reported but not used in the rule: WordPress core redirect_guess_404_permalink slug-prefix match.

## Success rule
Glomar's top-1 accuracy on the test slice beats mod_speling's, and the low end of Glomar's 95% Wilson interval is above mod_speling's point accuracy on the same slice. Otherwise the claim is not made, and the README reports the result as it is.

## Models and seeds
- Models: none (the matcher is deterministic code; no AI model at runtime).
- Seeds: 404 (the split only).

## How results are reported
Every result names its kind at first mention, gives n, the source, the period and a 95% interval, and links its rerun command and commit. Measured numbers and estimates are kept apart, and failures are shown next to successes.

| Kind | Label at first mention | Travels with the number | Never used for this kind |
|---|---|---|---|
| Replay on public data | Back-test on public data (<dataset>, <years>) | n records, source and licence, period, whose baseline, 95% interval, rerun command and commit | `users`, `patients helped`, `customers`, `pilot`, `deployed with`, `proven`, `clinically validated` |
| Estimate from a replay | Estimate, not an observed result | the assumptions, and the data fields used to price it | `impact achieved`, `saved X hours for users`, `lives saved` |
| Real public system | Test transactions from wallets we control (addresses listed), or replayed in our own forks | counts, links, addresses | `users`, `volume`, `traction` |
| Break test | Our own break test (we tried to make it fail) | what we tried, how many attempts, what broke and what we fixed | `users`, `testers`, `validated` |

The README and the submission text open their evidence section with one line before any number:

> Evidence, stated plainly: no real users yet; it was built for this hackathon. Instead: <a back-test on Wikipedia's list of common misspellings against Apache mod_speling>, <test transactions from wallets we control>, <our own break test of <the main claim>>. Each one reruns from the repo with one command.

Then one card per claim:

> Claim: <product> <does k of n <cases>> at <budget>.
> Evidence type: <label from the table above>, not real users.
> Data: <dataset, link, licence>, <period>, <n rows>. Baseline: <source> scores <x> on the same split.
> Result: <y> (95% interval <a> to <b>).
> Rerun: `<command>` at commit <hash>. Limits: <historical data, no live behaviour; any specific skew>.

Then a short limits paragraph, in numbers: zero real users, the interval, the data's years, and the next real test, with the metric and threshold that would change the conclusion.

## Changes after the first run
<None yet. Each change: the date, what changed, and why.>
