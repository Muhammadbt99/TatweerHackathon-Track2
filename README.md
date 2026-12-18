# Qadimoon · قادمون

▶ **[Try the app](https://track2.technebula.org/)** · **[Watch the 2-minute demo](https://track2.technebula.org/demo/)** (the real app, playing itself) · **[Watch 3 real people test it](https://drive.google.com/drive/folders/1zVIekfqEyTkED-IAV1v7v1vdFw98WhuQ?usp=sharing)** (video calls, names blacked out) · **43 of 50 people a volunteer asked said they would use it**

**The train tells Liwa who is coming.**

The train tells us when visitors arrive and when they must leave. We turn that into **a plan for the visitor**, **a heads-up for Liwa's cafes**, and **two weeks ahead for every business: when visitors come, and about how many**.

Tatweer Hackathon Edition 2, Track 2: Community · Team TechNebula, GEMS Westminster School Sharjah · A school project, **not an official railway app**.

### For the judges: each score, and its proof

| Criterion | What we show | Proof |
| --- | --- | --- |
| **Working MVP** (30) | ✅ The live app, in English and Arabic, offline after the first visit. ✅ A 2-minute demo that is the real app playing itself. ✅ About 400 JavaScript, 86 server and many browser tests. | [Live app](https://track2.technebula.org/) · [Demo](https://track2.technebula.org/demo/) · [tests/](tests/) |
| **Problem and fit** (20) | ✅ Trains to Liwa began on 30 Nov 2026; taxis come from 65 km away; owners want train visitors. Every fact dated and sourced. | [§1](#1-the-problem) · [docs/sources.md](docs/sources.md) |
| **Evidence from real users** (20) | ✅ 3 people outside the team tested it on video. ✅ What they said, and what we changed. ⚠️ A survey: 43 of 50 would use it; the answers are being added. ❌ Our 3 claims are not tested yet. | [evidence/testing.md](evidence/testing.md) · [evidence/survey.md](evidence/survey.md) · [§4](#4-testable-claims) |
| **Novelty** (15) | ✅ The train itself is the signal: a cafe learns who is coming on which train, and every business sees its busy hours from the timetable. | [What's new about it](#whats-new-about-it) |
| **Feasibility and impact** (15) | ✅ Zero cost: free static hosting for the app, the board on a server we already own. ✅ One volunteer runs it, with no coding. | [docs/feasibility.md](docs/feasibility.md) · [docs/handover.md](docs/handover.md) |
| **Partnership** (bonus) | ✅ La Familia Farm, Liwa, agreed in writing on 18 Dec 2026 and gave permission to show its emails. It shows in the app as **Coming soon**: egg sales are paused and it takes no visitors. | [evidence/partnership-la-familia-farm.md](evidence/partnership-la-familia-farm.md) |

✅ done · ⚠️ partly · ❌ not yet

### Try it in 3 minutes

1. **As a visitor:** open the [app](https://track2.technebula.org/), tap **I'm visiting by train**, pick two train times, then **Plan my day**.
2. **As a cafe:** open the [stage](https://track2.technebula.org/stage.html?demo=1). On the phone tap **Plan my day**, then **I'm coming**, then **Send**, and the cafe's board on the right counts them in by train.
3. **As any business:** open [For businesses](https://track2.technebula.org/business.html): the next two weeks, and about how many train visitors each day and hour.

| Home | The owner's board | My day, after the owner says "Closed today" |
| --- | --- | --- |
| ![The home screen](docs/screenshots/home-en.png) | ![The example board: who is coming today, train by train](docs/screenshots/board-390.png) | ![My day: the owner says it is closed today, with one tap to take it out](docs/screenshots/day-closed.png) |

The screenshots use example data (`?demo=1`): the cafe and its visitors are made up.

## 1. The problem

**Track 2 asks who in Al Dhafra gains from visitors.** Passenger trains to Liwa began on 30 November 2026. Every fact here is in [docs/sources.md](docs/sources.md), with the date we checked it.

- **The train makes visits predictable.** Four trains each way every day of the festival timetable (to 3 January 2027). Each visitor arrives and must leave at a known time.
- **Getting around is hard.** Taxis come from Madinat Zayed, about 65 km away, and the festival's page still said train-visitor transport was "being confirmed" on 10 December.
- **Owners want these visitors.** Emirati owners told Aletihad they want train visitors.

**The problem:** a Liwa cafe doesn't know who is coming, when, or on which train, and a visitor without a car doesn't know what fits before the train home. So the visit isn't turned into business, and its value leaves on the train.

## 2. Who it is for

- **Owners of Liwa's cafes, farms and shops:** a heads-up by train, a free listing with their menu, and how many visitors to expect.
- **Young locals who want to sell:** which days and hours bring the most visitors, so a stall knows when to set up.
- **Day visitors by train,** mostly from Abu Dhabi, often without a car.

**How many?** No passenger count is published. Etihad Rail sold 120,000 tickets in its first 30 days, about **286 people a train** (71% of its 400 seats). The business pages start from that, and always show "about" with a range.

## 3. The solution

A free phone web app. **No account, no tracking, no location.** English and Arabic, and it works offline.

| For | What it does |
| --- | --- |
| **Visitors** | Type your two train times; it plans open places and gets you back **30 minutes before your train**. On the day, **Now** counts down; **Running late** moves the stops, never the train. |
| **Cafes** | When a visitor taps **I'm coming**, the cafe's board adds them up by train and time. The cafe taps **They came** when they arrive, and can say **Open**, **Busy** or **Closed today**. |
| **Any business** | Two weeks ahead: about how many train visitors each day and hour, and what to do about it (when to open, when to have the most staff). |

<!-- FEATURES -->
### Also in the app

- **Local businesses list themselves, free:** name, photo, menu with prices, WhatsApp. No account; we check each listing before it shows.
- **Food near the station:** those menus, directions and a WhatsApp order, then other places to eat from the map. Until real businesses join, made-up examples show how it works, each marked "Example: made up".
- **"Couldn't find something?":** visitors tap what they looked for and didn't find (coffee, shade, a toilet, phone charging…). Only the station and the choice are sent. The page for businesses shows the counts for the last 14 days, and at what hours, so owners and young sellers know what to sell and when.
- **Today's visitors for an owner:** about how many come by train today, per train, each with a ready post.
- **Cost of the day:** the train there and back (from Dh59 each way), taxis and festival tickets. Food and discounts aren't counted, and it says so.
- **Help on the day:** the UAE's emergency numbers (999, 998, 997), what to do if you miss the train, and the nearest pharmacies, clinics, mosques and fuel, with how far each is.
- **Phrases to show a seller,** in the other language, large.
- **Fort history** from the boards at the forts, and the festival's events on the day you pick.
- **Weather and what to bring,** from the forecast for that date.
- **Past trips and a link to share a day,** kept on the phone only.
- **Ask about Liwa (built, switched off):** questions answered by Claude only from our checked data. It is off on the live site until we add an API key, so the app hides it.
- **Train times checked every morning** against Etihad Rail's own feed.
<!-- /FEATURES -->

**Privacy.** "I'm coming" sends the place, the day, the number of people and the times. No name, no phone number, no location. Visits are deleted after the cafe's day ends; only daily counts stay.

### What's new about it

Map apps show what's in Liwa, the rail app sells the ticket, and delivery apps take orders. None of them uses **the train itself** as the signal. Qadimoon does:

- **The cafe learns before the visitor arrives:** how many people, on which train, around what time. It's an anonymous tap, not a booking or an account.
- **Every business sees its busy hours from the timetable,** two weeks ahead, before a single customer has used the app.
- **The day is planned backwards from the train home,** so a visitor without a car never misses the last train.

## 4. Testable claims

Written before testing, with what makes each one fail: [evidence/test-plan.md](evidence/test-plan.md).

| | Claim | We are wrong if | Result |
| --- | --- | --- | --- |
| **1. Owners** | At least 40% of "I'm coming" taps become a "They came", and at least 70% of those arrive within ±20 minutes of the predicted time. | Either number is lower. Demo taps never count. | **Not yet tested** |
| **2. Young locals** | At least 3 of 5 local owners or residents name, unprompted, both of our gap analysis's "dead hours". | Fewer than 3 of 5 do. | **Not yet tested** |
| **3. Visitors** | People who plan with the app make a plan that gets them back for their train more often than people who plan on their own. | The app group doesn't pass more often. | **Not yet tested** |

The claims are frozen in commits `7c0ea27` and `650de58`, before anyone was tested. We will publish every result, including a failure.

**The dead hours** (from our data, `npm run gaps`): nothing to eat or buy near Tal Moreeb and Liwa Village from 10:30 to 16:00 for the morning train, and no shop open in Mezaira'a from 22:00 to midnight for the late train ([evidence/gaps.md](evidence/gaps.md)).

## 5. Feasibility

- **Zero cost, one volunteer.** The visitor app is plain files, so any free host serves it (GitHub Pages, Vercel). The cafe board is one tiny Python server with one SQLite file, running on a server we already own. One volunteer keeps the data up to date; no coding needed.
- **Owners opt in.** Visitors can only send to a place whose owner agreed.
- **The data is plain JSON.** A new timetable is a data edit, not a code change.
- **The main risks are outside the app:** the first partner cafe, taxis at the station, and no timetable after 3 January. Plans for each: [docs/feasibility.md](docs/feasibility.md).

## 6. Scalability

- **No place names in the code.** A new station is a data pack: trains, places, hours, drive times.
- **Two stations work today** (Liwa, Madinat Zayed); Al Mirfa, Al Dhannah and Al Sila are in the data as "coming soon".
- **Any festival or season** where visitors arrive at known times works the same way.

More: [docs/scalability.md](docs/scalability.md)

## 7. Evidence

- **Every Liwa train time matches Etihad Rail's own feed,** checked every morning.
- **Every fact has a source and a date,** plus a list of what we could not confirm: [docs/sources.md](docs/sources.md).
- **Scripts score the claims exactly as written:** `node scripts/claim1.js`, `node scripts/score-results.js`.
- **3 people outside our team tried the app** over video calls (names blacked out). What they did, said and what we changed: [evidence/testing.md](evidence/testing.md).
  - In short, from each video (our summary; the quotes are their words):
    - **Person 1:** liked the look ("it matches the vibe") and trusted the business numbers because they come from seats and train times, "not just a guesstimation". Would use it. Wants an easier-to-read blue, a lighter hour-by-hour page and a short guide at the start.
    - **Person 2:** "Overall well built, quite easy to understand", and the visitor side is "perfect". Asked for a link from the business page to add their own place (now added).
    - **Person 3:** "details seem good", "lot of places", "very informative". Suggested direct links to book taxis.
  - Videos: [Person 1](https://drive.google.com/file/d/1GMhi_HZ-eBowJXQWhMO3KryxM6nlFSWZ/view) · [Person 2](https://drive.google.com/file/d/1iN7pO7ICd-M98JHNNGNzTothCe47dMjU/view) · [Person 3](https://drive.google.com/file/d/1TWdL83GCb41xwo1lR6dBn0Nsurzx8cff/view) · [all in one folder](https://drive.google.com/drive/folders/1zVIekfqEyTkED-IAV1v7v1vdFw98WhuQ?usp=sharing)
- **A local business agreed in writing:** La Familia Farm in Liwa approved its listing in Qadimoon on 18 December 2026. The emails, word for word: [evidence/partnership-la-familia-farm.md](evidence/partnership-la-familia-farm.md).
- **Survey:** a volunteer asked 50 people, some of them in Al Dhafra, whether they would use the app; 43 said yes (86%). The answers are not in the repo yet. The form, in English and Arabic, is [evidence/survey.md](evidence/survey.md); new answers go in [evidence/survey.csv](evidence/survey.csv).
- **Automated tests:** about 400 JavaScript tests, 86 server tests, and browser tests of every page in English and Arabic on phone and desktop, with accessibility checks.

**Limits**
- The claims' own tests (above) come next.
- No passenger counts are published, so visitor numbers are estimates with a range.
- One business has agreed in writing: La Familia Farm in Liwa (18 December 2026). Its egg sales are paused and it takes no visitors, so the app shows it as **Coming soon**. No cafe that visitors can go to has joined yet, so the food page also shows made-up examples, labelled as such.
- No timetable is published after 3 January 2027; the app says so instead of guessing.
- Drive times have no traffic, so we add 25% and a 30-minute margin.

## 8. Run it yourself

Needs Python 3 and Node 22.

```bash
git clone https://github.com/Muhammadbt99/TatweerHackathon-Track2.git
cd TatweerHackathon-Track2
python serve.py
```

Then open <http://localhost:8000>. Add `?demo=1` to see it with example data.

| Command | What it does |
| --- | --- |
| `npm test` | All JavaScript tests, and the data and docs checks |
| `npm run test:e2e` | Browser tests (first: `npm ci`, then `npx playwright install chromium`) |
| `python -m unittest discover tests` | Server tests |
| `npm run gaps` | Recompute the dead hours into `evidence/gaps.md` |

**Built with** plain HTML, CSS and JavaScript (no framework, no build step) and Python's standard library. Fonts: Lalezar and Alexandria ([SIL Open Font License](fonts/)).

**AI tools:** we used AI assistants, including Anthropic's Claude, for code, tests, research and drafts. The team checks facts against the sources and does everything with real people.
