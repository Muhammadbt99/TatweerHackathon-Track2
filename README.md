# Liwa by Train

**The train brings people to Al Dhafra. We get them to local places, and back in time for the train home.**

[العربية](README.ar.md) · Tatweer Hackathon Edition 2, Track 2: Community · Team TechNebula, GEMS Westminster School Sharjah · A school project, **not an official railway app**.

| | |
| --- | --- |
| **Try it now** | **https://muhammadbt99.github.io/TatweerHackathon-Track2/** (works offline after the first visit) |
| **Demo video** | **Coming.** The script is ready: [docs/video-script.md](docs/video-script.md) |
| **Our edge** | We found no other entry that plans the day around **the train home** and **replans when you are late**, fully offline, with no account.<sup>[1](#note-1)</sup> |

### Judge path: 3 steps, 2 minutes

1. **Open the [live app](https://muhammadbt99.github.io/TatweerHackathon-Track2/).** Tap a train in (say 15:30) and a train home (19:20), then **Plan my day**. You get places, a taxi estimate and a big **leave by** time.
2. **Open the [demo mode](https://muhammadbt99.github.io/TatweerHackathon-Track2/?demo=1)**: press **Plan my day**, **Start my day**, then ▶ **Play the day**. A whole day passes in about 20 seconds, with "Leave now" at the right moment. Nothing is saved.
3. **Try running late.** On the **Now** screen, drag the time slider back to the start, then press **Running late +15**. The stops move later, and the time to leave for the train does not, because the train will not wait.

Bonus: the [Visitor Board demo](https://muhammadbt99.github.io/TatweerHackathon-Track2/stage.html?demo=1) shows a visitor's phone and a cafe's screen side by side.

| My train | My day | Now |
| --- | --- | --- |
| ![Type two times from your ticket](docs/screenshots/1-my-train.png) | ![The plan, with the leave-by time](docs/screenshots/2-my-day.png) | ![On the day: a countdown to leaving](docs/screenshots/3-now.png) |
| **Leave now** | **Late for the train** | **Visitor Board** |
| ![Leave now](docs/screenshots/4-now-leave.png) | ![You may miss it: the train time, when the gates close, and the next train](docs/screenshots/5-now-late.png) | ![A visitor taps I'm coming, and the cafe's screen shows it](docs/screenshots/8-visitor-board.png) |

More: [the plan in Arabic](docs/screenshots/6-my-day-arabic.png) · [a long day on a laptop](docs/screenshots/7-desktop-long-day.png) · [the cafe's screen on a busy day](docs/screenshots/9-cafe-screen.png)

---

## 1. The challenge and the problem

**Track 2: Community, "From visitors to opportunity", in Al Dhafra.**

Passenger trains to Liwa began on 30 November 2026. **The hard part is what comes after the train.** All facts below are in [docs/sources.md](docs/sources.md), with the date we checked them.

- **Getting around is hard.** Taxis and rental cars are the main options. Taxi drivers said they come from Madinat Zayed, about 65 km away, and about 50 taxis were expected (`kt-getting-around`). Liwa Hotel arranged its own cars for guests because taxis are limited (`national-welcome`).
- **No festival bus is confirmed.** On 10 December the festival's own page still said transport for train visitors was "being confirmed" (`liwavillage-visit`).
- **The train home is fixed.** Etihad Rail asks people to be at the station 20 minutes early, and gates close 2 minutes before the train (`er-charter`). If you miss the 21:20, the next train is the 00:55. The last X60 bus to Abu Dhabi leaves Liwa town at 20:30 (`adm-x60`).
- **Visitors get very different days.** Depending on the trains you pick, you have **from 40 minutes to over 15 hours** in Liwa (table in [docs/sources.md](docs/sources.md)).

**The specific problem:** a visitor who arrives by train does not know what fits in their day, how to get there, or when they must leave. So they may stay near the station, or miss the train home. Local businesses lose the visit.

## 2. Who it is for, and their situation

- **Day visitors who come by train**, mostly from Abu Dhabi: families and friends, often without a car in Liwa. The festival timetable runs four trains each way every day until 3 January 2027 (`er-inauguration`, `kt-8trains`). **We have no count of passengers.**
- **Al Dhafra's local cafes, farms, shops and drivers.** Emirati business owners told Aletihad they want train visitors, and one said good links from the station to the festival are "essential" (`aletihad-business`).

What the problem costs them today: a taxi to Tal Moreeb is about Dh50 one way (`kt-getting-around`), visitors plan with no idea of drive times or opening hours, and a missed train means waiting hours for the next one. A business that visitors cannot reach, or do not know fits their day, does not get the visit.

## 3. The solution

**Liwa by Train is a free phone web app.** You type two times from your ticket. It does three things:

1. **Plans the day.** It tries every order of up to four places and keeps the best. Each place must be open when you get there, have a known drive time, and get you back to the station **30 minutes before your train** (`js/planner.js`). It prefers a meal at mealtime, local businesses, different kinds of place and less driving. You can swap, add, remove or move places.
2. **Shows the leave-by time, very loudly.** It shows what the taxis may cost, with a range, and how to reach a ride.
3. **Keeps you on time on the day.** The **Now** screen counts down to the next thing to do. "We've left" re-times the rest of the day. **Running late +15** drops places that no longer fit, but never moves the time you must leave for the train (`js/live.js`). If you do miss it, it shows the next train and the railway's phone number.

**The Visitor Board** links visitors to businesses. A visitor taps **I'm coming**, and the cafe's screen shows how many people, which train and when to expect them. When they really arrive, the cafe taps **They came**. A tap on a phone proves nothing, but "They came" is a real visit we can count. You see exactly what is sent before you press Send: the place, the day, the number of people, the times, and a secret code. No name, no phone number, no location. Visits are deleted when the cafe's day ends at 4 am, and only the day's totals stay.

**Also built:** English and Arabic with a right-to-left layout · works with no signal after the first visit · no account, no tracking, no location · share your plan on WhatsApp · message a business before you come · a demo mode that never touches a real trip · "Where our facts come from" inside the app · reduced motion for people who ask for it.

<!-- FEATURES -->
### New in this version

- **Which train should I buy?** On My train, a grid compares every train pair for your day: hours in Liwa, the leave-by time, a taxi estimate and whether the festival fits. If your trains leave no time for the festival, the app says so and offers, in one tap, the train that fixes it.
- **No zig-zag across Liwa.** A meal, a place or less waiting may add at most 45 minutes of driving (our own rule, in `js/rules.js`). The day with less driving may stay longer in one place, such as a long lunch before the Village opens at 16:00. If a busier day is possible, My day shows the cost ("1 h 35 min more driving, taxis about Dh 70–90 more") and lets you choose.
- **Why this stop.** A short reason under each stop, taken only from our data: "Lunch here · Local business", "Best in daylight", "Open until 22:00".
- **Village or last train.** On Fridays and Saturdays Liwa Village is open until 02:00, but the last train is 00:55. The plan says so.
- **Calendar alarms.** On Now, add "get ready" and "leave now" alarms to your phone's calendar. The file is made on your phone and nothing is sent.
- **Ready offline.** "Ready offline · works with no signal" appears only after the app has checked every file is saved on your phone.
- **Printable plan.** Print or save as PDF: one page with your leave-by time, every stop and the phone numbers, in English or Arabic.
- **Browser and accessibility tests.** Every change is tested in a real browser at 320, 390 and 1280 px wide, in English and Arabic: the main flow, running late, the language switch, offline reload, no sideways scrolling, and axe accessibility checks. Publishing waits for them to pass.
<!-- /FEATURES -->

## 4. Impact and testable claims

**Our claim, written before testing anybody:**

> People who plan with Liwa by Train are more likely to make a day plan that gets them back before their train than people who plan on their own.

| | |
| --- | --- |
| **The test** | 10 people, picked at random for "own" or "app". The same task: arrive 15:30, train home 19:20. One marker checks every plan with Google Maps **without knowing the group**. A plan passes only if it visits a place, is back by **19:00**, and every place is open. Full plan: [evidence/test-plan.md](evidence/test-plan.md) |
| **We are wrong if** | The app group does not pass more often than the "own" group. We will publish that too. |
| **Result** | **Not yet tested.** [evidence/results.csv](evidence/results.csv) has only its header. |
| **Proof it was written first** | Commit `7c0ea27` "Write the test plan and observer sheet before testing anyone" (10 Dec). One change since, also before testing: 15 to 20 minutes, to match the railway's own advice (commit `2413113`, 13 Dec). |

**For businesses:** "They came" counts real visits, but **no owner has agreed yet**, so there are no counts. Our **target** is at least one owner who says yes. Every message and reply goes in [evidence/contact-log.csv](evidence/contact-log.csv).

**What our tests show about our own model (not about users):** on the real data, every suggested plan for six real train pairs is back 30 minutes before the train, and after ten presses of "running late" the plan drops every place and keeps you at the station (`tests/real-data.test.js`).

## 5. Feasibility and deployment

- **The planner costs nothing to run.** It is about half a megabyte of plain files on GitHub Pages (measured 13 Dec): no server, no paid keys, no accounts. GitHub Free includes Pages for public repos.
- **One data keeper keeps it right** by editing JSON files. No code changes. Tests run before every publish.
- **The Visitor Board needs one small server** (`serve.py`, Python only, one SQLite file). It is built and tested, but **not online yet**, and we have **not checked any host's price**.
- **The biggest risks are outside the app:** too few taxis, no confirmed shuttle, the timetable ends on 3 January, and no owner has agreed yet.

Details, sources and every risk: **[docs/feasibility.md](docs/feasibility.md)**

## 6. Scalability

- **A new station is a data pack, not new code.** The planner has no place names in it.
- **Two stations work today** (Liwa and Madinat Zayed). Three more are in the data as "coming soon": Al Mirfa, Al Dhannah and Al Sila. Sources say "early January", with no dates.
- **After 3 January** the app says it has no timetable, instead of guessing. A new timetable is one data edit.
- `node scripts/check-data.js` refuses a new place with no source, no date or no drive time.

Step by step, and what still needs people: **[docs/scalability.md](docs/scalability.md)**

## 7. Evidence and validation

**What we have:**
- **Every fact has a source and a date**, and a list of what we could **not** confirm: [docs/sources.md](docs/sources.md).
- **A pre-registered test** with blind marking ([evidence/test-plan.md](evidence/test-plan.md)), an observer sheet, and a script that scores it exactly as written: `node scripts/score-results.js`.
- **Automated tests** of the planner, the day, the Visitor Board, the real data and offline use: run `npm test`.
- **Logs that start empty**, so nothing is claimed that isn't written down: [evidence/README.md](evidence/README.md).

**What we do not have yet:** test results, an owner who agreed, a day on the real train, a demo video, and a fluent Arabic review. They are on our [list for the team](docs/humans-todo.md).

### Where each criterion's evidence is

| Criterion | Evidence in this repo |
| --- | --- |
| Impact | Sections 2 and 4 · [evidence/test-plan.md](evidence/test-plan.md) · the Visitor Board's "They came" totals (`visits.py`) |
| Relevance | Section 1 · "The problem itself" in [docs/sources.md](docs/sources.md) |
| Feasibility | [docs/feasibility.md](docs/feasibility.md) · [.github/workflows/pages.yml](.github/workflows/pages.yml) · `serve.py`, `visits.py` |
| Readiness | [Live app](https://muhammadbt99.github.io/TatweerHackathon-Track2/) · [demo mode](https://muhammadbt99.github.io/TatweerHackathon-Track2/?demo=1) · [tests/](tests/) · screenshots above |
| Scalability | [docs/scalability.md](docs/scalability.md) · [data/](data/) · [scripts/check-data.js](scripts/check-data.js) |
| Falsifiability and evidence | [evidence/test-plan.md](evidence/test-plan.md) · [evidence/results.csv](evidence/results.csv) (not yet tested) · [scripts/score-results.js](scripts/score-results.js) · [evidence/contact-log.csv](evidence/contact-log.csv) |
| Repo documentation | This README · [README.ar.md](README.ar.md) · [docs/video-script.md](docs/video-script.md) · [evidence/README.md](evidence/README.md) |

### Hard questions

**Why not just use Google Maps?** Maps answer "how do I get from A to B". We answer "what fits between my two trains, and when must I leave". That means opening hours, a fixed train home, 30 minutes to spare, replanning when late, and no signal needed. We did not test every maps app, so we do not claim they can't do it. We only say we did not find one that does.

**What if no taxi comes?** The app cannot make a taxi appear, and we say so. It plans with 30 minutes to spare and adds 25% to every drive. The **Get a ride** list has the taxi number, rental cars and, as a backup, the X60 bus (last one 20:30 from Liwa town). If you miss the train, **Now** shows the next train and the railway's number. We have **not** checked that a taxi can be booked from the station, so we do not tell people to book one.

**How do you know it helps businesses?** **We don't yet.** It puts local places in plans and lets visitors message them first. The Visitor Board counts real arrivals ("They came"), and the board can download its daily totals. No owner has agreed yet, so there is nothing to count. If no owner says yes, we have not shown business impact, and we will say so.

**What happens after 3 January?** No later timetable is published. The app says "We have no timetable for this day. Check your ticket." instead of guessing. When Etihad Rail publishes one, it is one data edit. Dunes, forts, cafes and date shops are there all year. See [docs/scalability.md](docs/scalability.md).

**Why does every plan include Liwa Dates?** The planner prefers local businesses, and only Liwa Dates' two shops are marked as local, because only they say so themselves (its own website). We will not mark a business as local unless its owner tells us, so we are asking owners. Until then, this bias is real and we show it.

**How will visitors find the app?** **Not solved yet.** Today it is a link, and plans can be shared on WhatsApp. Our idea: a QR poster at the station or partner cafes, only with permission. It is not in place. (The plan already prints on one page, so a printed copy can be handed on.)

### Limits and honesty

- **No test results yet.** No owner has agreed. No real visitor has used the Visitor Board.
- **The timetable ends on 3 January 2027.** Always use the time on your ticket. Some train times are reported by others, not read on Etihad Rail's own page ([docs/sources.md](docs/sources.md)).
- **The plan assumes a car is there each time you leave.** Taxis come from far away, and there may be few.
- **Drive times come from a map service with no traffic.** The 25% extra and the 30 minutes are our own choices. Liwa Station's position is right to about 1 km.
- **Most opening hours come from map listings**, not from owners.
- **It cannot wake a closed phone itself.** The calendar alarms are meant to do that job, but we have not yet tested them on a real phone.
- **The Visitor Board runs on one computer today.** It needs a host that both phones and cafes can reach.
- **"I'm coming" is not a booking**, and we cannot check that people tell the truth.
- **The Arabic in the app and in [README.ar.md](README.ar.md) is a draft** until a fluent speaker reviews it.

## 8. How to run or verify it, and tools used

**Use it:** open the [live app](https://muhammadbt99.github.io/TatweerHackathon-Track2/). **Check it works offline:** open it once, turn on airplane mode, and reload.

**Run it on your own computer** (needs Python 3 and Node 22, nothing to install):

```
python serve.py                         then open http://localhost:8000  (the Visitor Board works here too)
npm test                                all JavaScript tests
python -m unittest discover tests       the Visitor Board server tests
node scripts/check-data.js              every fact has a source, a date and a drive time
node scripts/score-results.js           the test results, scored by the pre-registered rule
node scripts/check-docs.js              every link in the docs works, and both READMEs match
```

The Visitor Board with no internet: `python serve.py`, then open http://localhost:8000/stage.html?demo=1. The cafe in it is made up, and nothing is saved or counted. For a real cafe: `python serve.py --new-board <place-id>` prints a secret link to its board. Visitors can only send to it once its `ownerAgreed` is true in `data/places.json`.

**How it is built:** plain HTML, CSS and JavaScript, with no framework and no build step. The planner (`js/planner.js`) and the day (`js/live.js`) are pure functions, tested with Node's own test runner. The server uses only Python's standard library and SQLite. All facts are in `data/`. Our own choices (30 minutes, 25% extra) are in `js/rules.js` and the data files. The site is published by GitHub Actions to GitHub Pages, only after the tests pass. Drive times come from OSRM and OpenStreetMap.

**AI tools:** we used AI assistants, including Anthropic's Claude, to help write code, tests and these documents, to search for and summarise sources, and to draft the Arabic. People on the team choose what goes in, check facts against the sources, and do everything involving real people: testing, contacting businesses, and recording the video. AI drafts are not reviews: the Arabic is still marked as a draft.

Fonts: Lalezar and Alexandria, [SIL Open Font License](fonts/).

---

<a id="note-1"></a>**[1]** On 12 and 13 December 2026 we read the READMEs of 22 other Track 2 entries, out of 94 Track 2 repos we found. None planned the day around a train home or replanned when you are late. Some work offline, but none we read did all of this. We have not seen every entry, and entries change, so we say "we found no other", not "the only".
