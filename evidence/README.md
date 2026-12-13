# Evidence

**Our rule: if it isn't in a log here, we don't claim it.** No result, reply, partner or quote goes in the README, the video or the final unless it is written down in this folder first. Pending results say "not yet tested".

## What is here

| File | What it is | State on 13 Dec 2026 |
| --- | --- | --- |
| [test-plan.md](test-plan.md) | Our claim and how we test it. Written on 10 Dec, before testing anybody. Changed once on 13 Dec (15 to 20 minutes), still before testing. | Ready |
| [observer-sheet.md](observer-sheet.md) | One sheet per tester, filled in on paper | Ready |
| [results.csv](results.csv) | One row per tester (codes P01, P02..., no names) | **Header only: not yet tested** |
| [contact-log.csv](contact-log.csv) | Every business we message, including "no reply" | **Header only: nothing logged yet** |
| [drive-check.csv](drive-check.csv) | Our drive times checked by hand on Google Maps | **Header only: nothing logged yet** |
| [business-message.md](business-message.md) | The message we send to businesses (Arabic is a draft) | Ready |

## Scoring the test

```
node scripts/score-results.js           prints passes per group and what they say about our claim
node scripts/score-results.js --write   also writes evidence/results.md, with every plan, including failures
```

The script uses the pass rule from [test-plan.md](test-plan.md) and nothing else: at least one place, back by **19:00**, every place open. It works the pass out again from those three cells and complains if the marker's `pass` column disagrees. It does not run a statistics test, because the plan did not name one. Ten people can show us something, but it is not proof. Its tests are in `tests/score-results.test.js`.

## How to fill in each log

**results.csv.** Copy each observer sheet into one row. `really_back_at` is the time the **marker** worked out with Google Maps, without knowing the group. Use `yes`/`no`. Put commas inside "quotes". Never delete a row because it failed.

**contact-log.csv.** One row per message or call.
- Only public business numbers (a sign, a website, a map listing). Write where you found the number in `where_we_found_the_number`.
- `reply`: what they said, or `no reply`.
- `said_yes`: `yes` only if the owner clearly agreed to be in the app. Only then may anyone set `ownerAgreed: true` in `data/places.json`.
- `locally_owned`: `yes` only if they told us so. Only then may anyone set `localOwned: true`.
- No personal names or private numbers. Name a business in public only if it agreed.

**drive-check.csv.** One row per drive: the date and time you checked, the "depart at" time you set in Google Maps, and its minutes. Fill `our_osrm_minutes` from `data/drive-times.json`, and `our_minutes_with_25_percent` as that times 1.25, rounded up.

## Looking after people

No names: codes only. Anyone under 18 needs a parent's OK first. People can stop at any time. Photos never show strangers' faces.
