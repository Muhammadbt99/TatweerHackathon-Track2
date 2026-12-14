# Qadimoon · قادمون

▶ **[Try the app](https://track2.technebula.org/)** · **[Watch the 90-second demo](https://track2.technebula.org/demo/)**, where the real app plays the whole story by itself.

**The train tells Liwa who is coming.**

The train tells us when visitors arrive and when they must leave. We turn that into **a heads-up for Liwa's cafes**, and **two weeks ahead for every business: when visitors come, and about how many**.

Tatweer Hackathon Edition 2, Track 2: Community · Team TechNebula, GEMS Westminster School Sharjah · A school project, **not an official railway app**.

### Judge path: 3 steps, 3 minutes

0. **No time at all?** [Watch the demo](https://track2.technebula.org/demo/). It is the real app in frames, played by a script: a visitor plans, taps **I'm coming**, the cafe's board climbs, and the page for businesses shows the days ahead. Press nothing; it loops.
1. **The demo moment.** Open the [stage](https://track2.technebula.org/stage.html?demo=1): a visitor's phone and a cafe's screen, side by side. On the phone, tap **Plan my day**, then **I'm coming** on the example cafe, then **Send**. The cafe's board climbs at once: "4 people, 1 group", on the right train. Its **Audience QR** shows what the final looks like: there, the audience's own phones make the board climb. **Taps from the stage or the QR never count as evidence.**
2. **For any business.** On the home screen, tap **I run a place in Liwa**, or open [For businesses](https://track2.technebula.org/business.html): the next two weeks, each day's busy and quiet hours, and about how many visitors come by train, worked out from the timetable and Etihad Rail's published ticket numbers. Each day says what to do (when to open, when to have the most staff, a quieter time to restock), the trains arriving with about how many on board, and a chart through the day with the half hour we are in marked **Now**. **Share this day** sends it as plain words to WhatsApp or anywhere the phone's share sheet goes, and **Print the two weeks** gives one A4 sheet for a counter wall. Weekends, holidays, Friday afternoons, the school break and the live weather all move the numbers.
3. **The owner's view.** On the stage, open the cafe's screen. It shows **who is coming today, train by train**, a **They came** button for each visit, and **Open**, **Busy** and **Closed today**. Press **Closed today**, and the visitor's plan says so straight away, with one tap to take the cafe out of the day. (The [example board](https://track2.technebula.org/board.html?demo=1) on its own starts empty, with no visitors yet.) The cafe is made up, and nothing counts.

| Home | The owner's board | My day, after the owner says "Closed today" |
| --- | --- | --- |
| ![Home: two doors, I'm visiting by train and I run a place in Liwa](docs/screenshots/home-en.png) | ![The example board: who is coming today, train by train, with Open, Busy and Closed today](docs/screenshots/board-390.png) | ![My day: the owner says it is closed today, with their line and one tap to take it out of the day](docs/screenshots/day-closed.png) |

More: [Home in Arabic](docs/screenshots/home-ar.png) · [the board on a laptop](docs/screenshots/board-1280.png) · [Now: the countdown on the day](docs/screenshots/now.png) · [the demo page at 1920 × 1080](docs/screenshots/demo-1920.png). All are from the example (`?demo=1`): the cafe, its visitors and the times are made up.

**Who gains in Al Dhafra:**
- **Owners of cafes, farms and shops.** They see who is coming today, on which train, and around what time. Then they count who really came.
- **Young locals who want to sell.** The page for businesses shows which days and hours bring the most train visitors, so a stall or cart knows when to set up.
- **Visitors** still get a day planner that gets them back for the train home. It is now how the demand is collected.

| | |
| --- | --- |
| **Try it now** | **https://track2.technebula.org/** (works offline after the first visit) |
| **Demo video** | Script and captions ready: [docs/video-script.md](docs/video-script.md). Until it is recorded, the [self-playing demo](https://track2.technebula.org/demo/) shows the same story. |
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

- **Owners of Liwa's cafes, farms and shops.** They want train visitors (`aletihad-business`), but cannot see them coming, so staff and stock are guesswork. Qadimoon gives them a heads-up by train, and claim 1 measures whether it matches who really comes.
- **Young people from Al Dhafra who want to sell**: a stall, a cart, a pop-up. The brief asks for a role for young people, including "running something of their own". The page for businesses tells them which days and hours bring visitors. Claim 2 checks our research on empty hours with locals.
- **Day visitors who come by train**, mostly from Abu Dhabi, often without a car in Liwa. They are the source of the demand.

**How many?** No passenger count has been published, so the gap analysis counts **train windows** (one train in and one train home on one day). For businesses, an estimate uses only published numbers: Etihad Rail sold 120,000 tickets in its first 30 days on lines running 14 trains a day, about **286 people a train**, 71% of its 400 seats (`riders.json`). Trains sell out at weekends, so weekday trains are about 60% full. The school break adds 25% (winter-holiday bookings, Khaleej Times). Day trips peak near 21°C and fall on hot or rainy days, and rain sends some people the next day instead (33 years of daily visits, Aylen et al. 2014); how many points per degree or millimetre is our own guess, and the page says so. Government staff finish at noon on Fridays (u.ae), so Fridays get more. Each date also gets its own random swing of up to 12%, labelled as such, because real days are never alike. Each day is played out 200 times with a little variation in each train's load and when each group arrives and leaves (over the hour after its train, and 30 to 90 minutes before its train home; on hot days more come later), and the page shows the middle answer and the range that holds 8 in 10. Two published numbers give the scale:
- Etihad Rail says each train can carry **up to 400 passengers** (`er-capacity`). That is a ceiling, not tickets sold.
- The last festival, 12 Dec 2025 to 3 Jan 2026, had **more than 700,000 visitors**, by every means of travel, before the train ran (`admo-lif-2026`). It is not a count of train visitors.

## 3. The solution

**Qadimoon is a free phone web app in three parts.** It has no account, no tracking and no location. It is in English and Arabic, and works offline after the first visit.

1. **The demand board, for owners** (`board.html`). When a visitor taps **I'm coming**, the cafe's board adds them up by train and time, for example "about 14 people from the 15:30, around 17:10" (an example of the format, not a real count). A panel shows **who is coming today, grouped by train**. When people arrive, the cafe taps **They came**. The server writes down the time (`cameAt`), so we can check the predicted time against the real one. A tap on a phone proves nothing, but "They came" is a real visit we can count. The loop runs back the other way too: the owner presses **Open**, **Busy** or **Closed today** and may add one short line, and visitors planning today see it. A place that says it is closed drops out of their suggestions (`js/owner-news.js`).
2. **For businesses** (`business.html`, `js/visitors.js`). Two weeks ahead for any shop, cafe or stall: about how many train visitors come each day and through the day, what to do about it, and the trains arriving. It needs no sign-up and no partner. A research run of the planner over every train pair and day, `npm run gaps`, is kept in `evidence/gaps.md` for claim 2; it is no longer a page of the app.
3. **The visitor planner** (`index.html`). You type two times from your ticket, and it plans places that are open and gets you back to the station **30 minutes before your train** (`js/planner.js`). On the day, **Now** counts down, and **Running late +15** moves the stops but never the time to leave for the train (`js/live.js`). Each plan nudges the visitor to **Tell them you're coming**, which feeds the demand board.

**The home screen has two doors:** I'm visiting by train · I run a place in Liwa.

**Privacy.** Before a visitor presses Send, they see exactly what is sent: the place, the day, the number of people, the times and a secret code. No name, no phone number, no location.

**The 4 am rule** (`visits.py`). A cafe's day ends at 4 am, UAE time.
- **Each visit** (place, day, people, times, trains, "They came" and its time `cameAt`, the first time sent, and the marks for a stage tap or a cancelled tap) is kept from when it is sent (up to 31 days ahead) until its cafe day ends. After 4 am, the next time a visitor sends, a board opens on a new day, or someone downloads the counts, finished days are added up and their visits deleted, stage taps included.
- **What stays, with no end date,** is one line of counts per place per day: taps still on and their people, people who came, taps that came, on time (±20 minutes of the last time sent, and of the first), and cancelled taps. Stage taps are never in it. This is what claim 1 is scored from.
- **The owner's Open, Busy or Closed today, and their short line,** are shown only for the cafe day they were said. The server keeps at most one per place, and deletes old ones the next time any owner sets one.
- Board keys are stored only scrambled (SHA-256), and an audience QR code works for 30 minutes.

<!-- FEATURES -->
### New in this version

- **A new name and a home screen.** Qadimoon · قادمون, with two doors: I'm visiting by train, and I run a place in Liwa.
- **Who is coming today.** The cafe's board groups expected visitors by train, with the number of people and the time they should arrive.
- **"They came" with a time.** The board writes down when each visitor really arrived, so the predicted time can be checked (claim 1).
- **For businesses.** One page for every shop, cafe or stall: two weeks of busy and quiet hours and about how many visitors, with the reasons (weekend, holidays, school break, festival, live weather). Share a day on WhatsApp, or print the fortnight for the wall.
- **Local businesses list themselves, free** (`mine.html`). A name, what it is, one tap for "I am at my business now", a phone (WhatsApp on the same number unless unticked), a photo and a menu with prices. No account: the server answers a secret edit key that stays on the owner's phone, and an edit link moves it to another phone. Every new or changed listing waits until we have looked at it (`python serve.py --listings`, `--show ID`, `--hide ID`). The owner then sees how many visitors saw it, scanned its QR code, opened the menu and asked for directions, today and over 14 days (totals only, nothing about who), shares its link, and prints a QR code that opens its menu. Photos are made small on the phone and drawn again, which drops where and when they were taken.
- **Food near the station** (`food.html`, linked from Home, My day and Now). Those businesses with their photos, menus and prices, directions in the phone's maps, a call and a WhatsApp message, and a Share button whose link opens that menu; then the other places to eat near the station, from our own data and OpenStreetMap.
- **Ask about Liwa** (`ask.html`, linked from Home and Now when it is switched on). A visitor types a question about trains, places, food or getting around, in English or Arabic, and gets a short answer. The server (`guide.py`) sends the question to Claude (Anthropic's AI) together with our checked data files and the listings visitors can see, and tells it to answer only from those, to say when it does not know, and to point to the ticket for train times. Nothing is kept: not the question, not the answer, not who asked. The page says the question goes to an AI service. One follow-up can refer to the two questions before it. A ceiling of 500 questions a day for the whole site keeps the cost fixed. It needs `ANTHROPIC_API_KEY` on the server; without it the link does not show and everything else works the same.
- **Near the station** (My day and Now). Toilets, mosques, cash machines and banks, pharmacies, clinics and hospitals, and fuel: the nearest three of each, with the distance and a map link. From OpenStreetMap (`data/essentials.json`, made by `npm run essentials`); a kind the map has nothing for is left out, and the sheet says the map may not show everything.
- **Emergency in the UAE** (Now). 999 police, 998 ambulance, 997 fire and civil defence, each one tap to call, and Etihad Rail's 24-hour help line. For visitors who don't know the UAE's numbers; works with no signal.
- **If you miss the train** (Now). The next train home from our timetable (after the last one, the next morning's), Liwa Hotel to call for a room, the taxi number and Etihad Rail's help line. It opens by itself once the train is at risk or gone.
- **Phrases to show a seller** (Now). Ten short phrases (how much, can I taste, one kilo, can I pay by card, can you call me a taxi to the station). An English speaker sees the Arabic large; an Arabic speaker sees the English large, for sellers who read English.
- **Your past trips** (Home). Pressing "Start my day" keeps that trip on the phone: the station, the date, the trains and the places. Home lists them, with "Plan this again" (same trains and places, from today) and Share. They stay after "End my trip" and are never sent anywhere; "Clear past trips" removes them.
- **A day to share** (`trip.html`). "Share my plan" now adds a link that opens the day, read-only, on any phone: the trains, each place with its time, when to leave, and the weather. The trip rides inside the link after the `#`, which browsers never send to a server, so nothing about it reaches us.
- **Weather and what to bring** (My day, Now and a shared day). The forecast for Liwa for that date (Open-Meteo, the same one the business pages use): the high, the night low, and a short list (water and a hat in the heat, a warm layer for the evening train, sunglasses and a scarf when the wind blows sand, slow roads in rain). Only days the forecast covers, about two weeks ahead.
- **The festival on the day you pick** (My train). The festival's events on the chosen date, under the train times, to help choose a day. Names only, as no times are published.
- **Today's visitors for a business** (`mine.html`). The owner sees about how many visitors come by train to their station today, and on each train still to come: the same estimate as `business.html`, now worked out in one place (`js/expect.js`). Once the listing is shown, each train has a ready post: "open for the 15:30 train at Liwa station", with the link to their menu.
- **Did this plan help?** Once the train home has gone, Now asks once: yes or no, and a few words if you like. Only the date, the station and the answer reach the board server (no name, no id, no time; anything that looks like a phone number is taken out). Whoever runs the server reads them with `python serve.py --feedback`. Train times refresh themselves every morning from Etihad Rail's feed.
- **Audience mode.** At a demo, people scan a QR code (`join.html`) and tap "I'm coming". Their taps are marked as stage visits and never count as evidence.
- **"Tell them you're coming."** The visitor's plan now nudges them to tell each place they are on the way.
- **Owners answer back.** Open, Busy or Closed today, plus one short line, from the board to every visitor planning today. Closed places leave today's suggestions. It clears at 4 am.
- **Calendar alarms and a printable plan.** "Get ready" and "leave now" alarms, made on the phone with nothing sent, and a one-page plan in English or Arabic.
- **Browser and accessibility tests.** Every page is tested in a real browser at 320, 390 and 1280 px wide, in English and Arabic, with axe accessibility checks.
- **A demo that plays itself** ([/demo/](https://track2.technebula.org/demo/)). The real pages in frames, driven by a script, with captions in English or Arabic, in about 90 seconds. It works offline too.
- **Honest warnings on My day.** If we have no timetable for the day, it says the times are only the ones you typed. If your train home is the next morning, it says the plan does not cover the night.
- **Never a blank page.** If a file fails to load, every page says "Something didn't load", in English and Arabic, with a **Try again** button.
- **A safer board server.** Its `api/` answers only to an IP address, `localhost`, or a name added with `--allow-host`, and everything it serves carries a strict Content-Security-Policy that allows only our own files.
- **Train times checked every day.** A GitHub Action compares every Liwa train with Etihad Rail's own timetable feed each morning, and opens an issue for the team if anything changes (`npm run check-trains`). It already caught one: on Mondays the morning train leaves at 07:35, not 08:00.
- **A real desktop app.** On a screen 900 px or wider, the app uses the width: a top bar with the steps as tabs, a slim illustrated band, My train with a trip card beside the form, My day with its summary, buttons and places to add beside the timeline, and Now with the board beside it. Phones are unchanged.
- **A calmer demo.** One big phone with the story in big words beside it; the cafe's screen comes in, in a tablet, only for the scenes about it.
- **Small sounds, made in code.** A ding on the cafe's board when a visitor appears (with a mute button), a quiet sound when "I'm coming" is sent, and taps, a whoosh and a station chime in the demo (with a Sound button). No sound files, nothing before a tap, and the choice is remembered.
- **Only trains that run that day.** A train time kept from another day snaps to the nearest train that really runs on the chosen date, so a Monday never shows the 09:20.
<!-- /FEATURES -->

## 4. Impact and testable claims

**Three claims, written before testing.** Full rules: [evidence/test-plan.md](evidence/test-plan.md).

| | Claim | We are wrong if | Result |
| --- | --- | --- | --- |
| **1. Owners** | At least 40% of "I'm coming" taps become a "They came" at the partner cafe, and at least 70% of those arrive within ±20 minutes of the predicted time. | Fewer than 40% of taps become "They came", **or** fewer than 70% of those arrive within 20 minutes of the predicted time. Stage taps never count. Under 10 taps is "too few to judge", not a pass. | **Not yet tested.** |
| **2. Young locals** | At least 3 of 5 local owners or residents confirm, without being prompted, at least 2 of the gap analysis's top 3 "dead hours". | Fewer than 3 of the 5 name, before they see the map, at least 2 of the top 3. The top 3 are frozen in a commit before the first conversation. | **Not yet tested.** |
| **3. Visitors** | The existing planner test stays: "People who plan with Liwa by Train are more likely to make a day plan that gets them back before their train than people who plan on their own." 10 people, 5 "own" and 5 "app", marked blind with Google Maps. A plan passes only if it visits a place, is back by **19:00**, and every place is open. | The app group does not pass more often than the "own" group. | **Not yet tested.** |

**Proof they were written first.**
- Claim 3: commit `7c0ea27` "Write the test plan and observer sheet before testing anyone" (10 Dec). One change since, also before testing: 15 to 20 minutes, to match the railway's own advice (commit `2413113`, 13 Dec).
- Claims 1 and 2: commit `650de58` "Add claims 1 and 2 to the test plan, written before any testing" (13 Dec).

We will publish every result, including a failure.

**What the gap analysis shows (computed from our data, not a result from people).** Copied from [evidence/gaps.md](evidence/gaps.md). We count **train windows** (one date and one pair of trains), **not people**: our data has 306 of them, 281 at Liwa and 25 at Madinat Zayed.

| # | Nothing open for | Where | Hours | Train windows | Checked? |
| --- | --- | --- | --- | --- | --- |
| 1 | A shop | Mezaira'a, Liwa (Liwa station) | 22:00–00:00 | 96, on 24 days (10 Dec – 2 Jan), for visitors on the 00:55 train home | Sure |
| 2 | Food and drink, and shops | Liwa desert (Liwa station): Tal Moreeb dune and Liwa Village (Liwa Festival) | 10:30–16:00 | 74, on 25 days (10 Dec – 3 Jan), for visitors on the morning train in (09:20, or 08:55 on Mondays) | **Depends on an unchecked place:** the Liwa Walk food trucks might be open the whole time. |

Before the list is frozen, we check both rows on the ground: a late shop in Mezaira'a we may have missed, and the Liwa Walk food trucks ([evidence/gap-check.md](evidence/gap-check.md)).

**There is no third row.** Our data shows only 2 separate dead hours to eat, drink or buy, and we do not split a gap to make three. So claim 2 checks the 2 rows we have, and a person confirms only by naming **both**, which is stricter than "2 of 3" ([evidence/gap-check.md](evidence/gap-check.md), decided 13 Dec, before anyone was asked).

**What our tests show about our own model (not about users):** on the real data, every suggested plan for six real train pairs is back 30 minutes before the train, and after ten presses of "running late" the plan drops every place and keeps you at the station (`tests/real-data.test.js`).

**The gap analysis's own tests** (run on 13 Dec 2026, none failing):
- `tests/gaps.test.js`, **19 tests**: 10 on a small made-up world (what "nearby", "open" and a train window mean; an unchecked place makes a row say "depends", never "open"; the same data always gives the same answer), 7 on our real data (no food near Tal Moreeb at lunch for the 09:20 arrivals, and our own planner agrees by waiting at a cafe in town; no row counts more train windows than exist; the edge days 10 Dec and 3 Jan), 1 that fails if `evidence/gaps.md` or `evidence/gaps.json` differ from a fresh run, and 1 on the claim 2 log.
- `tests/e2e/gaps.spec.js`, **4 browser tests**, in English and Arabic at 320, 390 and 1280 px: **20 runs pass, and 4 are skipped on purpose** (the language-button test runs at one size only). They check that the top card shows the engine's own numbers, nothing sticks out sideways, axe finds no accessibility problems, and the language button works.

## 5. Feasibility and deployment

- **Everything runs from one small server we already own** (node1, at https://track2.technebula.org): `serve.py`, Python's standard library and one SQLite file (plus Anthropic's SDK for Ask about Liwa), in the Docker image from `Dockerfile`, behind Traefik with a Let's Encrypt certificate (`deploy/qadimoon-swarm.yml`). It serves the app's files, the Visitor Board and the local businesses, and brings the train times up to date from Etihad Rail's feed every day (`deploy/start.sh`). No accounts. The one paid key is optional: Claude's, for Ask about Liwa, read from `/data/ai.env` on the server. The planner still works from plain files with no server at all (`.github/workflows/pages.yml` can publish it to GitHub Pages); only the board, the listings and the feedback need the server.
- **Owners opt in.** A visitor can only send to a place whose owner has agreed, so no business is listed without its consent.
- **Train times are checked every day** against Etihad Rail's own timetable feed, and the team is alerted by a GitHub issue if they change ([.github/workflows/check-trains.yml](.github/workflows/check-trains.yml)).
- **One data keeper keeps it right** by editing JSON files. When the timetable changes, they run `npm run gaps` again. No code changes.
- **The main risks are outside the app:** getting the first partner cafe, taxi supply at the station, and no published timetable after 3 January. Each has a plan in [docs/feasibility.md](docs/feasibility.md).

Details, sources and every risk: **[docs/feasibility.md](docs/feasibility.md)**

## 6. Scalability

- **Any station's timetable works.** The planner and the gap analysis have no place names in them. A new station is a data pack: trains, places, opening hours and drive times.
- **Two stations work today** (Liwa and Madinat Zayed). Three more are in the data as "coming soon": Al Mirfa, Al Dhannah and Al Sila. Sources say "early January", with no dates.
- **Other festivals and seasons.** The same idea works wherever visitors arrive and leave at known times. A new event is new data, then `npm run gaps` again.
- **After 3 January** the app says it has no timetable, instead of guessing. A new timetable is one data edit.

Step by step, and what still needs people: **[docs/scalability.md](docs/scalability.md)**

## 7. Evidence and validation

**What we have:**
- **Every Liwa train time matches Etihad Rail's own timetable feed**, for every day of the festival timetable, and a daily check keeps it that way (`npm run check-trains`).
- **Every fact has a source and a date**, and a list of what we could **not** confirm: [docs/sources.md](docs/sources.md).
- **Three claims written before testing**, with what makes each one fail: [evidence/test-plan.md](evidence/test-plan.md).
- **Scripts that score them exactly as written:** `node scripts/claim1.js` for claim 1, and `node scripts/score-results.js` for claim 3.
- **A gap analysis anyone can recompute:** `npm run gaps` writes `evidence/gaps.md` from the data in the repo.
- **Automated tests, all passing** (14 Dec 2026): **387** JavaScript tests (`npm test`: the planner, the board, the gap analysis, the real data, offline use, and the data and docs checks), **61** server tests (`python -m unittest discover tests`, including attacks on the board server), and **438** browser runs (`npm run test:e2e`: every page in English and Arabic at 320, 390 and 1280 px (and the desktop app at 1280, 1440 and 1920), with axe accessibility checks; 101 more are skipped on purpose because they run at one size only).
- **Logs that start empty**, so nothing is claimed that isn't written down: [evidence/README.md](evidence/README.md).

### Where each criterion's evidence is

| Criterion | Evidence in this repo |
| --- | --- |
| Impact | Sections 2 and 4 · claim 1 (owners) and claim 2 (young locals) in [evidence/test-plan.md](evidence/test-plan.md) · "They came" with `cameAt` (`visits.py`) |
| Relevance | Section 1 · [docs/pivot.md](docs/pivot.md) · "The problem itself" in [docs/sources.md](docs/sources.md) |
| Feasibility | [docs/feasibility.md](docs/feasibility.md) · [.github/workflows/pages.yml](.github/workflows/pages.yml) · `serve.py`, `visits.py` |
| Readiness | [Demo that plays itself](https://track2.technebula.org/demo/) · [Live app](https://track2.technebula.org/) · [stage demo](https://track2.technebula.org/stage.html?demo=1) · [for businesses](https://track2.technebula.org/business.html) · [tests/](tests/) |
| Scalability | [docs/scalability.md](docs/scalability.md) · [data/](data/) · [scripts/check-data.js](scripts/check-data.js) · `npm run gaps` |
| Falsifiability and evidence | [evidence/test-plan.md](evidence/test-plan.md) · `evidence/gaps.md` · `scripts/claim1.js` · [scripts/score-results.js](scripts/score-results.js) · [evidence/contact-log.csv](evidence/contact-log.csv) |
| Repo documentation | This README · [docs/pivot.md](docs/pivot.md) · [evidence/README.md](evidence/README.md) |
| Presentation and live demo (final) | [/demo/](https://track2.technebula.org/demo/) · [docs/video-script.md](docs/video-script.md) · the stage with its QR code: the audience taps, and the board climbs |

### Hard questions

**What if no cafe signs up?** The page for businesses and the visitor planner work with no partner at all. Claim 1 waits for its first partner cafe, and signing one is the team's first job ([docs/humans-todo.md](docs/humans-todo.md)).

**A tap proves nothing. People can lie.** Yes. "I'm coming" is not a booking, and we cannot check it. That is why claim 1 counts **"They came"**, tapped by the cafe, not by the visitor. Taps from a demo or the stage never count.

**Isn't the gap analysis just your guess?** It is computed from the timetable, opening hours and drive times in `data/`, with no guesses added, and `npm run gaps` gives the same answer each time. But our data can be wrong or missing places. That is why claim 2 asks five locals, before they see it.

**How many visitors is that?** **No passenger count** for Liwa is published that we found. The gap analysis counts train windows only. For businesses we estimate people from Etihad Rail's published ticket sales, always as "about" with a range, and say which parts are our own guesses. We never turn anything into money.

**Why not just use Google Maps?** Maps answer "how do I get from A to B". We answer "who is coming to this cafe today, on which train", and "when are train visitors free with nowhere to go". We did not test every maps app, so we do not claim they can't do it.

**How will visitors find the app?** A link and a QR code: plans are shared on WhatsApp, and for claim 1 we hand out small QR cards on a field day, with the partner cafe's permission. A partner cafe's own sign is the natural next step.

**Why change the name after Check-in 2?** Check-in 2 already named cafes, farms and drivers as who gains, but the app could not show it. Now it measures it. The whole story: [docs/pivot.md](docs/pivot.md).

**What happens after 3 January?** No later timetable is published. The app says "We have no timetable for this day. Check your ticket." instead of guessing. When Etihad Rail publishes one, it is one data edit and one `npm run gaps`.

**Why does every plan include Liwa Dates?** The planner prefers local businesses, and today only Liwa Dates says so itself (on its own website). We mark a business as local only when its owner tells us, so the list grows as owners join.

### Limits

- **The people tests come next.** All three claims are written and frozen in commits before anyone was tested, and every result will be published here, pass or fail.
- **We count train windows, not people,** because no passenger numbers are published.
- **No timetable is published after 3 January 2027,** so the app asks you to use the time on your ticket ([docs/sources.md](docs/sources.md)).
- **The gap analysis is only as good as our data.** That is why claim 2 asks locals before they see it.
- **Drive times come from a map service without traffic,** so we add 25% and a 30-minute margin (`js/rules.js`).
- **"I'm coming" is not a booking,** so claim 1 counts the cafe's own "They came" instead.
- **The calendar alarms are not yet tried on a real iPhone or Android phone,** and the Arabic awaits a review by a fluent speaker.

## 8. How to run or verify it, and tools used

**Use it:** open the [live app](https://track2.technebula.org/). **Check it works offline:** open it once, turn on airplane mode, and reload.

**Run it on your own computer** (needs Python 3 and Node 22; only the browser tests need anything installed):

```
python serve.py                         then open http://localhost:8000  (the board works here too)
npm test                                all JavaScript tests, and the data and docs checks
npm run test:e2e                        the browser tests (needs: npm ci, then npx playwright install chromium)
npm run gaps                            recompute the gap analysis into evidence/gaps.md and evidence/gaps.json
npm run gaps -- --check                 write nothing; say whether the committed gap map matches a fresh run
node scripts/claim1.js                  claim 1, scored by the pre-registered rule
node scripts/score-results.js           claim 3, scored by the pre-registered rule
python -m unittest discover tests       the board server tests
node scripts/check-data.js              every fact has a source, a date and a drive time
node scripts/check-docs.js              every link in the docs works, and the README keeps its sections
```

The board with no internet: `python serve.py`, then open http://localhost:8000/stage.html?demo=1. The cafe in it is made up, and nothing is saved or counted. For a real cafe: `python serve.py --new-board <place-id>` prints a secret link to its board. Visitors can only send to it once its `ownerAgreed` is true in `data/places.json`. Behind a real web address, start it with `python serve.py --allow-host <that name>`, or its `api/` refuses the requests.

**How it is built:** plain HTML, CSS and JavaScript, with no framework and no build step. The planner (`js/planner.js`), the day (`js/live.js`) and the gap analysis (`js/gaps.js`) are pure functions, tested with Node's own test runner. The server uses only Python's standard library and SQLite. All facts are in `data/`. Our own choices (30 minutes, 25% extra) are in `js/rules.js` and the data files. The site is published by GitHub Actions to GitHub Pages on every push to `main`. Drive times come from OSRM and OpenStreetMap.

**AI tools:** we used AI assistants, including Anthropic's Claude, to help write code, tests and these documents, to search for and summarise sources, to compare ideas, and to draft the Arabic. People on the team choose what goes in, check facts against the sources, and do everything involving real people: testing, contacting businesses, and recording the video. AI drafts are not reviews: the Arabic is still marked as a draft.

Fonts: Lalezar and Alexandria, [SIL Open Font License](fonts/).

---

<a id="note-1"></a>**[1]** On 12 and 13 December 2026 we read the READMEs of 22 other Track 2 entries, out of 94 Track 2 repos we found. None planned around a train home. A later pass read more READMEs and found the same ([docs/pivot.md](docs/pivot.md)). We have not seen every entry, and entries change, so we say "we found no other", not "the only".
