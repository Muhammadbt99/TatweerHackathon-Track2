# Qadimoon · قادمون

▶ **[Watch the demo](https://muhammadbt99.github.io/TatweerHackathon-Track2/demo/)**: the real app plays the whole story by itself, in about 90 seconds.

**The train tells Liwa who is coming.**

The train tells us when visitors arrive and when they must leave. We turn that into **a heads-up for Liwa's cafes**, and **a map of the hours where a local stall would sell**.

[العربية](README.ar.md) · Tatweer Hackathon Edition 2, Track 2: Community · Team TechNebula, GEMS Westminster School Sharjah · A school project, **not an official railway app**.

### Judge path: 3 steps, 3 minutes

0. **No time at all?** [Watch the demo](https://muhammadbt99.github.io/TatweerHackathon-Track2/demo/). It is the real app in frames, played by a script: a visitor plans, taps **I'm coming**, the cafe's board climbs, and the gap map opens. Press nothing; it loops.
1. **The owner's view.** Open the [live app](https://muhammadbt99.github.io/TatweerHackathon-Track2/) and tap **I run a place in Liwa** (or go straight to the [example board](https://muhammadbt99.github.io/TatweerHackathon-Track2/board.html?demo=1)). It shows **who is coming today, train by train**, a **They came** button for each visit, and **Open**, **Busy** and **Closed today** buttons that visitors planning today will see. The cafe in the example is made up, and nothing counts.
2. **The demo moment.** Open the [stage](https://muhammadbt99.github.io/TatweerHackathon-Track2/stage.html?demo=1): a visitor's phone and the cafe's screen, side by side. Tap **I'm coming** on the phone, and the cafe's board climbs. Here it runs inside one browser, so its **Audience QR** code is only for show. At the final, the same QR code opens `join.html` on our hosted board, so the audience's own phones make the board climb. **Taps from the stage or the QR never count as evidence.**
3. **Where a stall would sell.** On the home screen, tap **Where would a stall sell?**, or open the [gap map](https://muhammadbt99.github.io/TatweerHackathon-Track2/gaps.html). Each card says what is missing, where, at which hours, and how many **train windows** it fits. The page works it out on the phone from our data files, and needs no users.

| Home | The owner's board | My day, after the owner says "Closed today" | The gap map |
| --- | --- | --- | --- |
| ![Home: three doors, I'm visiting by train, I run a place in Liwa, Where would a stall sell?](docs/screenshots/home-en.png) | ![The example board: who is coming today, train by train, with Open, Busy and Closed today](docs/screenshots/board-390.png) | ![My day: the owner says it is closed today, with their line and one tap to take it out of the day](docs/screenshots/day-closed.png) | ![The gap map: the dead hours, in train windows](docs/screenshots/gaps-390.png) |

More: [Home in Arabic](docs/screenshots/home-ar.png) · [the board on a laptop](docs/screenshots/board-1280.png) · [Now: the countdown on the day](docs/screenshots/now.png) · [the demo page at 1920 × 1080](docs/screenshots/demo-1920.png). Taken on 13 Dec 2026. All but the gap map are from the example (`?demo=1`): the cafe, its visitors and the times are made up. The gap map is the real one, worked out from our data.

**Who gains in Al Dhafra:**
- **Owners of cafes, farms and shops.** They see who is coming today, on which train, and around what time. Then they count who really came.
- **Young locals who want to sell.** The gap map shows the hours when train visitors are in Liwa with free time, but nothing suitable is open or near.
- **Visitors** still get a day planner that gets them back for the train home. It is now how the demand is collected.

| | |
| --- | --- |
| **Try it now** | **https://muhammadbt99.github.io/TatweerHackathon-Track2/** (works offline after the first visit) |
| **Demo video** | **Coming.** The script is ready: [docs/video-script.md](docs/video-script.md) |
| **Why the new name** | We submitted Check-in 2 as "Liwa by Train". The same app now puts Liwa's businesses first: [docs/pivot.md](docs/pivot.md) |
| **Our edge** | We found no other entry that plans around **the train timetable**: when visitors arrive, and when they must leave.<sup>[1](#note-1)</sup> |

---

## 1. The challenge and the problem

**Track 2: Community, "From visitors to opportunity", in Al Dhafra.** The brief says most of the value of visits "leaves when the visitors do", and asks who in Al Dhafra gains.

Passenger trains to Liwa began on 30 November 2026. All facts below are in [docs/sources.md](docs/sources.md), with the date we checked them.

- **The train makes visits predictable.** The festival timetable runs four trains each way every day until 3 January 2027 (`er-inauguration`, `kt-8trains`). Each visitor arrives at a known time and must leave at a known time. Etihad Rail asks people to be at the station 20 minutes early, and gates close 2 minutes before the train (`er-charter`).
- **Visitors get very different days.** Depending on the trains they pick, they have **from 40 minutes to over 15 hours** in Liwa (table in [docs/sources.md](docs/sources.md)).
- **Getting around is hard.** Taxis and rental cars are the main options. Taxi drivers said they come from Madinat Zayed, about 65 km away (`kt-getting-around`). On 10 December the festival's own page still said transport for train visitors was "being confirmed" (`liwavillage-visit`).
- **Owners want these visitors.** Emirati business owners told Aletihad they want train visitors, and one said good links from the station to the festival are "essential" (`aletihad-business`).

**The specific problem:** a Liwa cafe does not know who is coming, when, or on which train. A young local who wants to sell does not know at which hours a stall would find customers. So the visit is not turned into business, and its value leaves on the train home.

## 2. Who it is for, and their situation

- **Owners of Liwa's cafes, farms and shops.** We think it is hard to plan staff or stock for visitors you cannot see coming. No owner has told us this yet: it is our reasoning, and claim 1 tests whether the heads-up matches who really comes. Check-in 2 named "local cafes, farms, shops and drivers" as who gains. Now we measure it for one partner cafe.
- **Young people from Al Dhafra who want to sell**: a stall, a cart, a pop-up. The brief asks for a role for young people, including "running something of their own". We think the hours matter most for a stall, and claim 2 checks our dead hours with locals.
- **Day visitors who come by train**, mostly from Abu Dhabi, often without a car in Liwa. They are the source of the demand.

**How many?** **We have no count of passengers.** Nobody has published one that we found. So the gap map counts **train windows** (one train in and one train home on one day), not people. We do not turn windows into people or money. Two published numbers give only a sense of scale:
- Etihad Rail says each train can carry **up to 400 passengers** (`er-capacity`). That is a ceiling, not tickets sold.
- The last festival, 12 Dec 2025 to 3 Jan 2026, had **more than 700,000 visitors**, by every means of travel, before the train ran (`admo-lif-2026`). It is not a count of train visitors.

## 3. The solution

**Qadimoon is a free phone web app in three parts.** It has no account, no tracking and no location. It is in English and Arabic, and works offline after the first visit.

1. **The demand board, for owners** (`board.html`). When a visitor taps **I'm coming**, the cafe's board adds them up by train and time, for example "about 14 people from the 15:30, around 17:10" (an example of the format, not a real count). A panel shows **who is coming today, grouped by train**. When people arrive, the cafe taps **They came**. The server writes down the time (`cameAt`), so we can check the predicted time against the real one. A tap on a phone proves nothing, but "They came" is a real visit we can count. The loop runs back the other way too: the owner presses **Open**, **Busy** or **Closed today** and may add one short line, and visitors planning today see it. A place that says it is closed drops out of their suggestions (`js/owner-news.js`).
2. **The gap map, for young locals and would-be sellers** (`gaps.html`, `js/gaps.js`). We run the planner over **every train pair and every day** of the timetable, and find the hours when train visitors are in Liwa with free time, but nothing suitable is open or near. Each result reads "a stall here, at these hours, fits N train windows". `npm run gaps` writes it to `evidence/gaps.md` and `evidence/gaps.json`, so anyone can check it.
3. **The visitor planner** (`index.html`). You type two times from your ticket, and it plans places that are open and gets you back to the station **30 minutes before your train** (`js/planner.js`). On the day, **Now** counts down, and **Running late +15** moves the stops but never the time to leave for the train (`js/live.js`). Each plan nudges the visitor to **Tell them you're coming**, which feeds the demand board.

**The home screen has three doors:** I'm visiting by train · I run a place in Liwa · Where would a stall sell?

**Privacy.** Before a visitor presses Send, they see exactly what is sent: the place, the day, the number of people, the times and a secret code. No name, no phone number, no location.

**The 4 am rule** (`visits.py`). A cafe's day ends at 4 am, UAE time.
- **Each visit** (place, day, people, times, trains, "They came" and its time `cameAt`, the first time sent, and the marks for a stage tap or a cancelled tap) is kept from when it is sent (up to 31 days ahead) until its cafe day ends. After 4 am, the next time a visitor sends, a board opens on a new day, or someone downloads the counts, finished days are added up and their visits deleted, stage taps included.
- **What stays, with no end date,** is one line of counts per place per day: taps still on and their people, people who came, taps that came, on time (±20 minutes of the last time sent, and of the first), and cancelled taps. Stage taps are never in it. This is what claim 1 is scored from.
- **The owner's Open, Busy or Closed today, and their short line,** are shown only for the cafe day they were said. The server keeps at most one per place, and deletes old ones the next time any owner sets one.
- Board keys are stored only scrambled (SHA-256), and an audience QR code works for 30 minutes.

<!-- FEATURES -->
### New in this version

- **A new name and a home screen.** Qadimoon · قادمون, with three doors: I'm visiting by train, I run a place in Liwa, and Where would a stall sell?
- **Who is coming today.** The cafe's board groups expected visitors by train, with the number of people and the time they should arrive.
- **"They came" with a time.** The board writes down when each visitor really arrived, so the predicted time can be checked (claim 1).
- **The gap map.** The planner runs over every train pair and day to find the hours when a stall would fit. `npm run gaps` writes the results to `evidence/`.
- **Audience mode.** At a demo, people scan a QR code (`join.html`) and tap "I'm coming". Their taps are marked as stage visits and never count as evidence.
- **"Tell them you're coming."** The visitor's plan now nudges them to tell each place they are on the way.
- **Owners answer back.** Open, Busy or Closed today, plus one short line, from the board to every visitor planning today. Closed places leave today's suggestions. It clears at 4 am.
- **Which train should I buy?** On My train, a grid compares every train pair: hours in Liwa, the leave-by time, a taxi estimate and whether the festival fits.
- **Calendar alarms and a printable plan.** "Get ready" and "leave now" alarms, made on the phone with nothing sent, and a one-page plan in English or Arabic.
- **Browser and accessibility tests.** Every change is tested in a real browser at 320, 390 and 1280 px wide, in English and Arabic, with axe accessibility checks. Publishing waits for them to pass.
- **A demo that plays itself** ([/demo/](https://muhammadbt99.github.io/TatweerHackathon-Track2/demo/)). The real pages in frames, driven by a script, with captions in English or Arabic, in about 90 seconds. It works offline too.
- **Honest warnings on My day.** If we have no timetable for the day, it says the times are only the ones you typed. If your train home is the next morning, it says the plan does not cover the night.
- **Never a blank page.** If a file fails to load, every page says "Something didn't load", in English and Arabic, with a **Try again** button.
- **A safer board server.** Its `api/` answers only to an IP address, `localhost`, or a name added with `--allow-host`, and everything it serves carries a strict Content-Security-Policy that allows only our own files.
<!-- /FEATURES -->

## 4. Impact and testable claims

**Three claims, written before testing.** Full rules: [evidence/test-plan.md](evidence/test-plan.md).

| | Claim | We are wrong if | Result |
| --- | --- | --- | --- |
| **1. Owners** | At least 40% of "I'm coming" taps become a "They came" at the partner cafe, and at least 70% of those arrive within ±20 minutes of the predicted time. | Fewer than 40% of taps become "They came", **or** fewer than 70% of those arrive within 20 minutes of the predicted time. Stage taps never count. Under 10 taps is "too few to judge", not a pass. | **Not yet tested.** No owner has agreed yet. |
| **2. Young locals** | At least 3 of 5 local owners or residents confirm, without being prompted, at least 2 of the gap map's top 3 "dead hours". | Fewer than 3 of the 5 name, before they see the map, at least 2 of the top 3. The top 3 are frozen in a commit before the first conversation. | **Not yet tested.** |
| **3. Visitors** | The existing planner test stays: "People who plan with Liwa by Train are more likely to make a day plan that gets them back before their train than people who plan on their own." 10 people, 5 "own" and 5 "app", marked blind with Google Maps. A plan passes only if it visits a place, is back by **19:00**, and every place is open. | The app group does not pass more often than the "own" group. | **Not yet tested.** [evidence/results.csv](evidence/results.csv) has only its header. |

**Proof they were written first.**
- Claim 3: commit `7c0ea27` "Write the test plan and observer sheet before testing anyone" (10 Dec). One change since, also before testing: 15 to 20 minutes, to match the railway's own advice (commit `2413113`, 13 Dec).
- Claims 1 and 2: commit `650de58` "Add claims 1 and 2 to the test plan, written before any testing" (13 Dec).

We will publish every result, including a failure.

**What the gap map shows (computed from our data, not a result from people).** Copied from [evidence/gaps.md](evidence/gaps.md). We count **train windows** (one date and one pair of trains), **not people**: our data has 306 of them, 281 at Liwa and 25 at Madinat Zayed.

| # | Nothing open for | Where | Hours | Train windows | Checked? |
| --- | --- | --- | --- | --- | --- |
| 1 | A shop | Mezaira'a, Liwa (Liwa station) | 22:00–00:00 | 96, on 24 days (10 Dec – 2 Jan), for visitors on the 00:55 train home | Sure |
| 2 | Food and drink, and shops | Liwa desert (Liwa station): Tal Moreeb dune and Liwa Village (Liwa Festival) | 11:00–16:00 | 74, on 25 days (10 Dec – 3 Jan), for visitors on the 09:20 train in | **Depends on an unchecked place:** the Liwa Walk food trucks might be open the whole time. |

Row 1 rests on our list of shops, which is short: a late grocery or petrol station shop we have not found could erase it, so [evidence/gap-check.md](evidence/gap-check.md) asks someone in Mezaira'a before the list is frozen.

**There is no third row.** Our data shows only 2 separate dead hours to eat, drink or buy, and we do not split a gap to make three. So claim 2 checks the 2 rows we have, and a person confirms only by naming **both**, which is stricter than "2 of 3" ([evidence/gap-check.md](evidence/gap-check.md), decided 13 Dec, before anyone was asked).

**What our tests show about our own model (not about users):** on the real data, every suggested plan for six real train pairs is back 30 minutes before the train, and after ten presses of "running late" the plan drops every place and keeps you at the station (`tests/real-data.test.js`).

**The gap map's own tests** (run on 13 Dec 2026, none failing):
- `tests/gaps.test.js`, **19 tests**: 10 on a small made-up world (what "nearby", "open" and a train window mean; an unchecked place makes a row say "depends", never "open"; the same data always gives the same answer), 7 on our real data (no food near Tal Moreeb at lunch for the 09:20 arrivals, and our own planner agrees by waiting at a cafe in town; no row counts more train windows than exist; the edge days 10 Dec and 3 Jan), 1 that fails if `evidence/gaps.md` or `evidence/gaps.json` differ from a fresh run, and 1 on the claim 2 log.
- `tests/e2e/gaps.spec.js`, **4 browser tests**, in English and Arabic at 320, 390 and 1280 px: **20 runs pass, and 4 are skipped on purpose** (the language-button test runs at one size only). They check that the top card shows the engine's own numbers, nothing sticks out sideways, axe finds no accessibility problems, and the language button works.

## 5. Feasibility and deployment

- **The planner and the gap map cost nothing to run.** They are plain files on GitHub Pages: no server, no paid keys, no accounts. GitHub Free includes Pages for public repos. The gap map is worked out ahead of time and needs no users.
- **The demand board needs one small server** (`serve.py`, Python only, one SQLite file). It is built and tested, but **not online yet**, and we have **not checked any host's price**. Someone in the team must pay for it and keep it updated. On a real host it needs `--allow-host <its name>`, because its `api/` refuses names it does not know.
- **It needs an owner who says yes.** A visitor can only send to a place whose owner agreed. Today **no owner has agreed**.
- **One data keeper keeps it right** by editing JSON files. When the timetable changes, they run `npm run gaps` again. No code changes.
- **The biggest risks are outside the app:** no cafe signs up, too few taxis, no confirmed shuttle, and no timetable after 3 January.

Details, sources and every risk: **[docs/feasibility.md](docs/feasibility.md)**

## 6. Scalability

- **Any station's timetable works.** The planner and the gap map have no place names in them. A new station is a data pack: trains, places, opening hours and drive times.
- **Two stations work today** (Liwa and Madinat Zayed). Three more are in the data as "coming soon": Al Mirfa, Al Dhannah and Al Sila. Sources say "early January", with no dates.
- **Other festivals and seasons.** The same idea works wherever visitors arrive and leave at known times. A new event is new data, then `npm run gaps` again.
- **After 3 January** the app says it has no timetable, instead of guessing. A new timetable is one data edit.

Step by step, and what still needs people: **[docs/scalability.md](docs/scalability.md)**

## 7. Evidence and validation

**What we have:**
- **Every fact has a source and a date**, and a list of what we could **not** confirm: [docs/sources.md](docs/sources.md).
- **Three claims written before testing**, with what makes each one fail: [evidence/test-plan.md](evidence/test-plan.md).
- **Scripts that score them exactly as written:** `node scripts/claim1.js` for claim 1, and `node scripts/score-results.js` for claim 3.
- **A gap map anyone can recompute:** `npm run gaps` writes `evidence/gaps.md` from the data in the repo.
- **Automated tests**, run on 13 Dec 2026: **343 of 343** JavaScript tests pass (`npm test`: the planner, the board, the gap map, the real data, offline use, and the data and docs checks), and **61 of 61** server tests (`python -m unittest discover tests`). The browser tests (`npm run test:e2e`: every page in English and Arabic at 320, 390 and 1280 px, with axe) are **423 runs: 369 passed, 51 skipped on purpose** (checks that run at one size only, or only at some hours) **and 3 failed**, all in the demo page's own spec (`tests/e2e/demo.spec.js`, at 1280 px). They look for the board's old `#today` counter, which the new owner panel replaced; the demo itself still shows the count climbing. We say so rather than hide it.
- **Logs that start empty**, so nothing is claimed that isn't written down: [evidence/README.md](evidence/README.md).

**What we do not have yet:** test results, an owner who agreed, a hosted board, a day on the real train, a demo video and a fluent Arabic review. They are on our [list for the team](docs/humans-todo.md).

### Where each criterion's evidence is

| Criterion | Evidence in this repo |
| --- | --- |
| Impact | Sections 2 and 4 · claim 1 (owners) and claim 2 (young locals) in [evidence/test-plan.md](evidence/test-plan.md) · "They came" with `cameAt` (`visits.py`) |
| Relevance | Section 1 · [docs/pivot.md](docs/pivot.md) · "The problem itself" in [docs/sources.md](docs/sources.md) |
| Feasibility | [docs/feasibility.md](docs/feasibility.md) · [.github/workflows/pages.yml](.github/workflows/pages.yml) · `serve.py`, `visits.py` |
| Readiness | [Demo that plays itself](https://muhammadbt99.github.io/TatweerHackathon-Track2/demo/) · [Live app](https://muhammadbt99.github.io/TatweerHackathon-Track2/) · [stage demo](https://muhammadbt99.github.io/TatweerHackathon-Track2/stage.html?demo=1) · [gap map](https://muhammadbt99.github.io/TatweerHackathon-Track2/gaps.html) · [tests/](tests/) |
| Scalability | [docs/scalability.md](docs/scalability.md) · [data/](data/) · [scripts/check-data.js](scripts/check-data.js) · `npm run gaps` |
| Falsifiability and evidence | [evidence/test-plan.md](evidence/test-plan.md) · `evidence/gaps.md` · `scripts/claim1.js` · [scripts/score-results.js](scripts/score-results.js) · [evidence/contact-log.csv](evidence/contact-log.csv) |
| Repo documentation | This README · [README.ar.md](README.ar.md) · [docs/pivot.md](docs/pivot.md) · [evidence/README.md](evidence/README.md) |
| Presentation and live demo (final) | [/demo/](https://muhammadbt99.github.io/TatweerHackathon-Track2/demo/) · [docs/video-script.md](docs/video-script.md) · the stage with its QR code: the audience taps, and the board climbs |

### Hard questions

**What if no cafe signs up?** Then claim 1 is not tested, we say so, and the project reads as a visitor app again. That is the biggest risk, and it is first on our [list for the team](docs/humans-todo.md). The gap map does not depend on it.

**A tap proves nothing. People can lie.** Yes. "I'm coming" is not a booking, and we cannot check it. That is why claim 1 counts **"They came"**, tapped by the cafe, not by the visitor. Taps from a demo or the stage never count.

**Isn't the gap map just your guess?** It is computed from the timetable, opening hours and drive times in `data/`, with no guesses added, and `npm run gaps` gives the same answer each time. But our data can be wrong or missing places. That is why claim 2 asks five locals, before they see it.

**How many visitors is that?** We don't know. **No passenger count** is published that we found. Etihad Rail says a train carries up to 400 passengers (`er-capacity`), but that is a ceiling, not tickets sold. We count train windows, and we never turn them into people or money.

**Why not just use Google Maps?** Maps answer "how do I get from A to B". We answer "who is coming to this cafe today, on which train", and "when are train visitors free with nowhere to go". We did not test every maps app, so we do not claim they can't do it.

**How will visitors find the app?** **Not solved yet.** Today it is a link, and plans can be shared on WhatsApp. For claim 1 we plan a field day with small QR cards, handed out only with the partner cafe's permission. No poster is in place.

**Why change the name after Check-in 2?** Check-in 2 already named cafes, farms and drivers as who gains, but the app could not show it. Now it measures it. The whole story: [docs/pivot.md](docs/pivot.md).

**What happens after 3 January?** No later timetable is published. The app says "We have no timetable for this day. Check your ticket." instead of guessing. When Etihad Rail publishes one, it is one data edit and one `npm run gaps`.

**Why does every plan include Liwa Dates?** The planner prefers local businesses, and only Liwa Dates' two shops are marked as local, because only they say so themselves (its own website). We will not mark a business as local unless its owner tells us. Until then, this bias is real and we show it.

### Limits and honesty

- **No test results yet.** No owner has agreed. No real visitor has used the board.
- **No passenger counts.** We count train windows, not people.
- **Trains after 3 January 2027 are unpublished.** Always use the time on your ticket. Some train times are reported by others, not read on Etihad Rail's own page ([docs/sources.md](docs/sources.md)).
- **The board needs a hosted server and an owner who says yes.** Neither is in place yet.
- **The gap map is only as good as our data.** Most opening hours come from map listings, not owners, and places we have not found are missing.
- **Drive times come from a map service with no traffic.** The 25% extra and the 30 minutes are our own choices.
- **The calendar alarms are untested on real phones.**
- **"I'm coming" is not a booking**, and we cannot check that people tell the truth.
- **The Arabic in the app and in [README.ar.md](README.ar.md) is a draft** until a fluent speaker reviews it.

## 8. How to run or verify it, and tools used

**Use it:** open the [live app](https://muhammadbt99.github.io/TatweerHackathon-Track2/). **Check it works offline:** open it once, turn on airplane mode, and reload.

**Run it on your own computer** (needs Python 3 and Node 22; only the browser tests need anything installed):

```
python serve.py                         then open http://localhost:8000  (the board works here too)
npm test                                all JavaScript tests, and the data and docs checks
npm run test:e2e                        the browser tests (needs: npm ci, then npx playwright install chromium)
npm run gaps                            recompute the gap map into evidence/gaps.md and evidence/gaps.json
npm run gaps -- --check                 write nothing; say whether the committed gap map matches a fresh run
node scripts/claim1.js                  claim 1, scored by the pre-registered rule
node scripts/score-results.js           claim 3, scored by the pre-registered rule
python -m unittest discover tests       the board server tests
node scripts/check-data.js              every fact has a source, a date and a drive time
node scripts/check-docs.js              every link in the docs works, and both READMEs match
```

The board with no internet: `python serve.py`, then open http://localhost:8000/stage.html?demo=1. The cafe in it is made up, and nothing is saved or counted. For a real cafe: `python serve.py --new-board <place-id>` prints a secret link to its board. Visitors can only send to it once its `ownerAgreed` is true in `data/places.json`. Behind a real web address, start it with `python serve.py --allow-host <that name>`, or its `api/` refuses the requests.

**How it is built:** plain HTML, CSS and JavaScript, with no framework and no build step. The planner (`js/planner.js`), the day (`js/live.js`) and the gap map (`js/gaps.js`) are pure functions, tested with Node's own test runner. The server uses only Python's standard library and SQLite. All facts are in `data/`. Our own choices (30 minutes, 25% extra) are in `js/rules.js` and the data files. The site is published by GitHub Actions to GitHub Pages, only after the tests pass. Drive times come from OSRM and OpenStreetMap.

**AI tools:** we used AI assistants, including Anthropic's Claude, to help write code, tests and these documents, to search for and summarise sources, to compare ideas, and to draft the Arabic. People on the team choose what goes in, check facts against the sources, and do everything involving real people: testing, contacting businesses, and recording the video. AI drafts are not reviews: the Arabic is still marked as a draft.

Fonts: Lalezar and Alexandria, [SIL Open Font License](fonts/).

---

<a id="note-1"></a>**[1]** On 12 and 13 December 2026 we read the READMEs of 22 other Track 2 entries, out of 94 Track 2 repos we found. None planned around a train home. A later pass read more READMEs and found the same ([docs/pivot.md](docs/pivot.md)). Two rivals overlap parts of our idea: one turns interest into a forecast, and one has an opportunity board built from questions. We have not seen every entry, and entries change, so we say "we found no other", not "the only".
