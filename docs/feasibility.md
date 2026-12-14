# Feasibility: what it costs, who runs it, what could go wrong

Written 13 Dec 2026, and updated the same day for the change of name to Qadimoon ([pivot.md](pivot.md)). Facts about Liwa come from [sources.md](sources.md). Facts about the code come from the files named.

## The short version

- **The trip planner and the gap map cost nothing to run today.** They are plain files on GitHub Pages, with no server, no database, no paid keys and no accounts. Everything the site publishes, the demo page included, was about 0.7 MB when measured on 13 Dec.
- **Keeping it right takes one person editing data files**, then running `npm run gaps` again. No code changes are needed when trains, places or rides change.
- **The demand board (the Visitor Board) runs on one small server.** It is built, tested and hardened. Going online takes one small host with HTTPS in front (section 4).
- **Owners opt in.** Visitors can only send to a cafe whose owner said yes, and claim 1 starts with the first partner cafe.
- **The main risks are outside the app:** signing the first partner cafe, taxi supply at the station, no confirmed shuttle yet, and a timetable that ends on 3 January. Each has a plan in section 5.

## 1. The trip planner (what visitors use)

| Question | Answer | Where to check |
| --- | --- | --- |
| Where does it run? | GitHub Pages: https://track2.technebula.org/ | `.github/workflows/pages.yml` |
| What does hosting cost? | Nothing. GitHub's plans page lists "GitHub Pages in public repositories" under GitHub Free. | [GitHub's plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans), read 13 Dec 2026 |
| Will it fit? | Late on 13 Dec, with the gap map and the demo page, the published app was 75 files, about 702 KB (the files the publish job copies from the list in `sw.js`). GitHub's limits are 1 GB per site and a soft 100 GB of traffic a month. | [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), read 13 Dec 2026 |
| Does it need signal in the desert? | Only for the first visit. After that a service worker keeps every file on the phone. | `sw.js`, `tests/offline.test.js` |
| Does it call anyone else's servers? | No. A test fails if any app file contains a web address (apart from WhatsApp links the user taps). | `tests/offline.test.js` |
| Accounts, tracking, location? | None. The trip is kept in the phone's own storage. | `js/store.js` |
| Can a broken change go live? | The publish job runs `npm test` and the browser tests first, and stops if any test fails. The browser tests also run on every pull request. | `.github/workflows/pages.yml`, `.github/workflows/e2e.yml` |
| What if a file fails to load? | Every page has a small "Something didn't load" note in English and Arabic, with a **Try again** button, that shows if the page's script never starts. So a visitor never sees a blank page. | `tests/fallback.test.js` |
| What if we have no timetable for the day, or the train home is the next morning? | My day says so above the plan: the times are only the visitor's own, or the plan does not cover the night. | `tripWarnings` in `js/planner.js` |

**So the planner can run for a whole season at no cost.** The only ongoing work is keeping the data true.

## 2. The gap map (what young locals and would-be sellers use)

| Question | Answer | Where to check |
| --- | --- | --- |
| What does it cost? | Nothing. `npm run gaps` runs the planner over every train pair and day on a laptop, and writes `evidence/gaps.md` and `evidence/gaps.json`. The page `gaps.html` shows the gap map on GitHub Pages, with no server: it works the map out **in the browser**, from the same `data/` files and the same `gapMap()` in `js/gaps.js`, so it needs no precomputed file and works offline. `evidence/gaps.md` and `evidence/gaps.json` are the written copy; a test fails if they differ from a fresh run. | `scripts/gaps.js`, `js/gaps.js`, `js/gaps-page.js`, `tests/gaps.test.js` |
| Does it need users or a server? | No. It is computed from the data in `data/`, so it works before anyone signs up. | `js/gaps.js` |
| When must it be run again? | Each time the timetable, a place's hours or a drive time changes. The data keeper does it in the same step as the data edit. | step 3 below |
| Can anyone check it? | Yes. The same data gives the same result, and both files are in the repo. | `evidence/gaps.md` |

**How long it takes:** measured on 13 Dec 2026 with `time npm run gaps -- --check` (it works out the whole map and compares it with the committed files, writing nothing): **4.0 to 5.5 seconds** of wall time over three runs (about 2 seconds of CPU), each ending "Gap map evidence is up to date." The machine was a laptop with an 11th Gen Intel Core i7-1185G7 (`x86_64`, 8 threads, 16 GB of memory), on Linux. `npm run gaps`, which also writes the files, does the same work.

## 3. Keeping the data true

All facts live in four files in `data/`. Each fact has its sources and the date we checked it.

| File | What changes | How often it may change |
| --- | --- | --- |
| `data/stations.json` | Train times, with `validFrom` and `validTo` dates | When Etihad Rail publishes a new timetable. The current one ends on 3 Jan 2027 ([sources.md](sources.md)). A GitHub Action checks every Liwa train against Etihad Rail's own timetable feed each day, and opens an issue if anything changes or a new timetable appears (`scripts/check-trains.js`). |
| `data/places.json` | Places, opening hours, phone numbers, `ownerAgreed`, `localOwned` | When an owner replies, or a listing changes |
| `data/rides.json` | Taxis, buses, rental cars, the festival shuttle | When a shuttle is confirmed, or a fare changes |
| `data/drive-times.json` | Minutes and km between every pair of places | When a place is added |

**Who:** one named **data keeper** in the team (the team decides who: see [humans-todo.md](humans-todo.md)). Their job:

1. Check the official sources in [sources.md](sources.md) each week, and the festival page for a shuttle each day in the season.
2. Edit only the JSON file and the matching row in `docs/sources.md`, with the date checked.
3. Run `npm test`, `node scripts/check-data.js` and `npm run gaps`, and commit the new `evidence/gaps.md` with the data change. The check refuses a fact with no source, a place with no date or no drive time, and a ride called "confirmed" with only one unofficial source.
4. Push. The site updates itself if the tests pass.

**When data runs out, the app says so.** A day with no known trains shows "We have no timetable for this day. Check your ticket." (`js/words.js`, `noTimes`). The Village is never planned after its `validTo` date, 2 Jan.

## 4. The demand board ("I'm coming" and "They came")

### What exists

- `serve.py` and `visits.py`: a server that uses only what comes with Python, and keeps visits in one SQLite file (`private/visits.db`, which git ignores).
- Each cafe gets a secret board link (`python serve.py --new-board <place-id>`). Only a scrambled copy of the key is stored (`scramble` in `visits.py`, SHA-256).
- At 4 in the morning (UAE time) the cafe's day ends. After that, the next time the server is used (a visitor sends, a board opens on a new day, or someone downloads counts), each finished day's visits are added up into one line of counts and then **deleted**, stage taps included (`close_old_days` in `visits.py`). Exactly what is kept, and for how long, is under "What is stored, and for how long" below.
- Visitors can only send to a place whose `ownerAgreed` is true in `data/places.json`, set only once the owner says yes.
- When the cafe taps **They came**, the server writes down the time (`cameAt`), so claim 1 can compare it with the predicted time.
- Visits sent from the stage or the audience QR (`join.html`) are marked as stage visits, and claim 1 never counts them.
- The owner can press **Open**, **Busy** or **Closed today** and add one line of up to 80 characters (`POST api/boards/<place>/status`, with the key). Anyone can read today's answers (`GET api/says`); they are gone at 4 am. The phone keeps the last answer and, with no signal, says how old it is. A place that says it is closed is treated as closed for that date, so the planner leaves it out (`js/owner-news.js`).
- Tested in `tests/test_server.py` and `tests/visits.test.js`.

### What is stored, and for how long

Everything is in one SQLite file, `private/visits.db` (`visits.py`). There are no names, phone numbers or locations anywhere in it.

| Table | What one row holds | How long it is kept |
| --- | --- | --- |
| `visits` | One "I'm coming" tap: a secret id, place, date, number of people, expected time and the **first** time sent (`firstExpected`), train in and train home, `came`, **`cameAt`** (cafe minutes when "They came" was pressed), `demo` (a stage or audience tap) and `cancelled` | From when it is sent (up to 31 days ahead) until its cafe day ends at 4 am. Then, at the next send, first board look of a new day, or counts download, it is counted into `days` and deleted. A cancelled tap stays until then, because the test plan counts it as a tap that did not come. Demo taps are deleted the same way and never counted. |
| `days` | One place on one date: taps still on (`expected`, cancelled ones left out) and the people on them, people who came, taps that came (`arrived`), on time within ±20 min of the last time sent (`onTime`) and of the first (`onTimeFirst`), and `cancelled`. Demo taps are never in it. | No end date. This is what claim 1 is scored from (`python serve.py --counts`, or "Download counts" on the board, then `node scripts/claim1.js`). Days closed before 13 Dec 2026 have blanks for the newer columns, never zeros. |
| `says` | One place's Open, Busy or Closed today, its short line (up to 80 characters) and when it was said | Shown only for the cafe day it was said. At most one row per place; an old one is replaced when that owner speaks again, and every old one is deleted the next time any owner sets a status. |
| `boards` | A place, its board key **scrambled** with SHA-256, and the audience QR code with the time it stops | Until the team makes a new key. A QR code works for 30 minutes. |

The "too many writes" counter (40 a minute from one computer) lives only in memory and is never saved.

### What it needs to go online

The phone asks the board server at the address `api/...` **on the same site the app came from** (`js/post-server.js`). So:

- The GitHub Pages copy plans days, but has no board server behind it to send "I'm coming" to.
- To go live, the **whole app** must also be served by `serve.py` on one host, with HTTPS in front of it.
- `serve.py` only listens on the computer itself (`127.0.0.1`), so the host needs a web server in front of it (for example Caddy or nginx) that adds HTTPS and passes requests on. That needs no code change.
- The host needs a disk that keeps `private/visits.db` between restarts (or another file, with `--db PATH`).
- The board's `api/` only answers when the address typed was an IP address or `localhost`, so another website cannot point its own name at the server (DNS rebinding). On a real host, add its public name: `python serve.py --allow-host qadimoon.example` (repeat it for more names). Every answer also carries a Content-Security-Policy that only allows our own files, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer` and `nosniff`.
- `--new-board` prints a `localhost` link. On a real host, the team swaps in the host's address before giving the link to the owner.

### Hosting options

| Option | Good | Bad |
| --- | --- | --- |
| A small always-on Linux server from any cloud company, with Caddy or nginx in front | Simple. Matches how `serve.py` already works. | Costs money each month. Someone must update it. |
| A computer at school or at home, reached through a tunnel service | Maybe free | Goes down when the computer sleeps. Not good enough for a real cafe. |
| The cafe's own computer on its Wi-Fi | No outside host | Visitors on mobile data cannot reach it, so it does not work for this idea. |

**Prices:** a price goes in this file only once a team member has read it on the host's own page and dated it ([humans-todo.md](humans-todo.md)).

### Hosting the board: cost, who runs it, upkeep

| | |
| --- | --- |
| **Cost** | A small always-on Linux server is the likely choice. Its price goes here, read from the host's own page and dated, before the board goes live. |
| **Who pays** | The team decides, before the board goes live. The first goal is the season: until 3 January 2027, the end of the published timetable. |
| **Who runs it** | One named team member, the **board keeper**. It can be the same person as the data keeper. |
| **Weekly upkeep** | Check the board opens on a phone with mobile data. Install the host's security updates. Copy `private/visits.db` somewhere safe. |
| **For each new cafe** | Only after the owner says yes, logged in `evidence/contact-log.csv`: set `ownerAgreed` to true, run `python serve.py --new-board <place-id>`, swap `localhost` for the host's address, and give the owner the link in person. |
| **If it goes down** | Visitors can still plan their day, because the planner is on GitHub Pages. "I'm coming" says it could not reach the board. The cafe misses taps for that time, and claim 1's report says so. |
| **At the end** | Download the day totals, then delete `private/visits.db` and switch the server off. Totals have no names or phone numbers. |

## 5. Risks, and the plan for each

| Risk | How bad | What we do about it |
| --- | --- | --- |
| **Not enough taxis**, especially for late trains. About 50 were expected, and drivers come from about 65 km away. | High: the plan assumes a car is there each time. | The "Get a ride" list says taxis may be few, and shows the X60 bus as a backup if you miss the train. "Running late" replans the day. We have not checked that a taxi can be booked from the station ([sources.md](sources.md), items 4 and 16). |
| **No festival shuttle is confirmed.** | Medium. If one starts, it helps visitors and changes our plans. | The shuttle is in `data/rides.json` as "planned". When it is confirmed, it is a data change. |
| **The timetable ends on 3 January 2027.** | High after that date. | The app says when it has no timetable, and the daily train check opens an issue as soon as Etihad Rail lists trains after 3 January. See [scalability.md](scalability.md). |
| **Signing the first partner cafe.** | High: claim 1 starts only with a partner. | We message only public numbers, and log every answer in `evidence/contact-log.csv`. We write "Owner agreed" only when it is true. Signing one real cafe is first on [humans-todo.md](humans-todo.md). |
| **Hosting the board server.** | High for claim 1 and for the live final. | One small host with HTTPS, as in "What it needs to go online" and "Hosting the board" above. The planner and the gap map work without it. |
| **The gap map is only as good as our data.** | Medium: a missing cafe makes a false "dead hour". | Claim 2 asks five locals before they see the map. Places they name are added with a source, then `npm run gaps` again. |
| **Nearly every plan includes Liwa Dates**, because only its two shops are marked as locally owned (from its own website). | Medium: other local shops should get the same boost. | We mark other shops as local as soon as an owner tells us. |
| **Opening hours come from map listings**, not owners. | Medium | The plan says "Check it's open" for places with no known hours or that we could not confirm are open (`needsCheck` in `js/planner.js`). Owners who reply can correct their hours. |
| **Drive times have no traffic.** | Medium on festival nights | We add 25% to every drive. This is our own choice, not a measured figure (`data/drive-times.json`). A hand check is planned (`evidence/drive-check.csv`). |
| **The Arabic is a draft.** | Medium for Arabic speakers | A fluent reader must review it before real use. |
| **Keeping it going after the hackathon.** | Medium | The data keeper job is small and needs no coding. Anyone can follow [scalability.md](scalability.md). |
