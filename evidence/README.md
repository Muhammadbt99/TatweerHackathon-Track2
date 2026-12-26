# Evidence

**Our rule: if it isn't in a log here, we don't claim it.** One exception: we phoned around 30 businesses, about working together and the problems they face. Those calls aren't logged, so we don't claim what anyone said. No result, reply, partner or quote goes in the README, the video or the final unless it is written down in this folder first.

## What is here

| File | What it is | Status |
| --- | --- | --- |
| **[proof.md](proof.md)** | **What businesses wrote to us, with the screenshots, on one page** | 18 to 25 Dec 2026 |
| [test-plan.md](test-plan.md) | Our three claims and how we test each one. Claim 3 (the planner test) was written on 10 Dec, before testing anybody, and changed once on 13 Dec (15 to 20 minutes), still before testing. Claims 1 and 2 were added on 13 Dec, before any testing of them. | Ready |
| [observer-sheet.md](observer-sheet.md) | One sheet per tester, filled in on paper | Ready |
| [results.csv](results.csv) | One row per tester (codes P01, P02..., no names) | The sheet for claim 3. Empty: this test hasn't been run yet |
| [contact-log.csv](contact-log.csv) | Every business we message, including "no reply" | 18 Dec 2026: La Familia Farm said yes. 24 Dec 2026: Sables Cafe Liwa said yes. 25 Dec 2026: Al Dhafra Honey said yes. 53 places emailed and 7 messaged on Instagram so far; two emails didn't arrive. |
| [sables-cafe.md](sables-cafe.md) | Sables Cafe's Instagram message, word for word, with a screenshot | 24 Dec 2026: agreed to be listed |
| [al-dhafra-honey.md](al-dhafra-honey.md) | Al Dhafra Honey's WhatsApp message and email, with screenshots | 25 Dec 2026: confirmed it is working with us |
| [partnership-la-familia-farm.md](partnership-la-familia-farm.md) | La Familia Farm's emails, word for word, with screenshots | 18 Dec 2026: agreed to be listed. 19 Dec 2026: confirmed it is working with us |
| [testing.md](testing.md) | Ten people tested the app on recorded video calls: what they said, and what we changed | Done. They tried the app; this is not the claim 3 test |
| [testing.md, 10 visitors](testing.md#10-people-who-have-been-to-liwa) | Our survey: we asked 10 people who have been to Liwa if this would have helped | All 10 said yes |
| [drive-check.csv](drive-check.csv) | Our drive times beside Google Maps | 8 drives on Friday evening, 25 December: all within the time we allow |
| [business-message.md](business-message.md) | The message we send to businesses | Ready |
| `gaps.md`, `gaps.json` | The gap map's dead hours, written by `npm run gaps`. Computed from our data, not from people. Claim 2 freezes the top 3 from the committed `gaps.md`. | Made by the script |
| `gap-check.csv`, `gap-check.md` | Claim 2: one row per local we ask, and the summary. The dead-hours table has only 2 rows, so `gap-check.md` says how "top 3" is read: a person confirms only by naming both. | The sheet for claim 2 |
| `visits-days.csv` | Claim 1: the partner cafe's day totals from the board server, counts only (`python serve.py --counts`, or "Download counts" on the board) | The pilot's sheet for claim 1. Empty: the four-week pilot hasn't started |

## The three claims, in one line each

Full rules, and what makes each one fail: [test-plan.md](test-plan.md).

1. **Taps turn into visits.** At least 40% of "I'm coming" taps become a "They came" at the partner cafe, and at least 70% of those arrive within ±20 minutes of the predicted time. Stage and demo taps never count. It starts with the first partner cafe.
2. **Locals recognise the dead hours.** At least 3 of 5 local owners or residents confirm, without being prompted, at least 2 of the gap map's top 3 "dead hours".
3. **The planner gets people back in time.** The app group passes more often than the "own" group.

## Scoring claim 1

```
python serve.py --counts > evidence/visits-days.csv     on the board's server: every place's day totals, counts only
node scripts/claim1.js                                   scores evidence/visits-days.csv
node scripts/claim1.js other.csv --place <place-id>      another file, or one place only
```

It does not read single visits. It reads **day totals**: `--counts` prints every closed day, plus the running totals of days not yet closed. They never include stage or audience taps (`visits.py` leaves them out of every total). It uses only the rules in [test-plan.md](test-plan.md) (`scripts/claim1.js`, tested in `tests/claim1.test.js`):
- **Taps** are all taps, **cancelled ones included**, counted as taps that did not come: the file's `expected` (taps still on) plus `cancelled`.
- **On time** is within ±20 minutes of the time on the board when the cafe tapped "They came", which is the **last time the visitor sent** (after "They came", the visitor can no longer change it). How many came within 20 minutes of the **first** time sent is printed too, for information only.
- It passes only if "They came" is at least 40% of taps **and** on time is at least 70% of those. **Under 10 taps** it says "too few taps to judge", not a pass. Days after 3 January 2027 are left out, and anything before then is marked interim.

## What the board keeps, and for how long (the 4 am rule)

From `visits.py`. A cafe's day ends at 4 am, UAE time.
- **Each visit** (place, date, people, the times sent, trains, "They came" and its time `cameAt`, and the marks for a stage tap or a cancelled tap) is kept from when it is sent (up to 31 days ahead) until its cafe day ends. After 4 am, within ten minutes, finished days are added up and their visits deleted, stage taps included.
- **The day totals** (taps still on and their people, people who came, taps that came, on time against the last and the first time sent, cancelled taps) stay with no end date. They are what claim 1 is scored from, and they have no names or phone numbers.
- **The owner's Open, Busy or Closed today, and their short line,** are shown only for the cafe day they were said, and deleted when it ends.

## Scoring claim 2

Before the first conversation, run `npm run gaps` and commit `evidence/gaps.md`. Its first three rows are the top 3 dead hours. It has 2 rows: shops near Mezaira'a, 22:00–00:00 (96 train windows, **hours unconfirmed** for Spar Liwa), and food, drink and shops near the Liwa desert, 10:30–16:00 (74 train windows, **hours unconfirmed** for the Liwa Walk food trucks). See `gap-check.md` for what that means for the claim. Write that commit's hash at the top of `evidence/gap-check.md`. A second team member marks each answer, as [test-plan.md](test-plan.md) says.

## Scoring claim 3 (the planner test)

```
node scripts/score-results.js           prints passes per group and what they say about our claim
node scripts/score-results.js --write   also writes evidence/results.md, with every plan, including failures
```

The script uses the pass rule from [test-plan.md](test-plan.md) and nothing else: at least one place, back by **19:00**, every place open. It works the pass out again from those three cells and complains if the marker's `pass` column disagrees. It does not run a statistics test, because the plan did not name one. Ten people can show us something, but it is not proof. Its tests are in `tests/score-results.test.js`.

## How to fill in each log

**results.csv.** Copy each observer sheet into one row. `really_back_at` is the time the **marker** worked out with Google Maps, without knowing the group. Use `yes`/`no`. Put commas inside "quotes". Never delete a row because it failed.

**contact-log.csv.** One row per message.
- Only public business numbers (a sign, a website, a map listing). Write where you found the number in `where_we_found_the_number`.
- `reply`: what they said, or `no reply`.
- `said_yes`: `yes` only if the owner clearly agreed to be in the app. Only then may anyone set `ownerAgreed: true` in `data/places.json`.
- `locally_owned`: `yes` only if they told us so. Only then may anyone set `localOwned: true`.
- No personal names or private numbers. The contact log lists every business we messaged; only `yes` in `said_yes` means it agreed.

**drive-check.csv.** One row per drive: the date and time you checked, the "depart at" time you set in Google Maps, and its minutes. Fill `our_osrm_minutes` from `data/drive-times.json`, and `our_minutes_with_25_percent` as that times 1.25, rounded up.

**gap-check.csv.** One row per local, in the order you spoke to them. Write their open answer word for word, before you show the map. The marker fills in which of the top 3 they named. Only the first five count.

## Looking after people

No names: codes only. Anyone under 18 needs a parent's OK first. People can stop at any time. Photos never show strangers' faces.
