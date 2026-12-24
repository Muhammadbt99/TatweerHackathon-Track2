# Feasibility: what it costs, who runs it, what could go wrong

Written 13 Dec 2026, updated 19 Dec 2026. Facts about Liwa come from [sources.md](sources.md). Facts about the code come from the files named.

## The short version

- **It costs nothing to run, and needs one volunteer.**
- **The visitor app is plain files:** HTML, CSS and JavaScript, about 1.5 MB, with no build step, no paid keys and no accounts. Any free static host can serve it: GitHub Pages (`.github/workflows/pages.yml`), or Vercel's free plan.
- **The cafe board needs one tiny server:** Python's standard library and one SQLite file (`serve.py`). Today it runs on a server the team already owns, so it costs us nothing extra. If that server went away, the same few `api/` calls could move to a free serverless host such as Vercel, with a small free database.
- **A cost table and the volunteer's weekly steps** are in [handover.md](handover.md).
- **One volunteer keeps it going:** they edit the data files when trains, places or rides change, and add a cafe when its owner says yes. No coding is needed, only a few typed commands, all listed in the [handover guide](handover.md).
- **Owners opt in.** Visitors can only send to a place whose owner said yes.
- **The main risks are outside the app:** cafes joining, taxis at the station, no confirmed shuttle, and fewer trains after 3 January. Each has a plan in section 5.

## 1. The visitor app

| Question | Answer | Where to check |
| --- | --- | --- |
| Where does it run? | https://track2.technebula.org/, on the team's own server. The same files also publish to GitHub Pages. | `Dockerfile`, `.github/workflows/pages.yml` |
| What does hosting cost? | Nothing. The files are small and static, so any free static host works. | `sw.js` lists every file |
| Does it need signal in the desert? | Only for the first visit. After that a service worker keeps every file on the phone. | `sw.js`, `tests/offline.test.js` |
| Does it call anyone else's servers? | Only the weather forecast (Open-Meteo, free, no key). A test fails if any other app file contains a web address (apart from WhatsApp and map links the user taps). | `tests/offline.test.js` |
| Accounts, tracking, location? | None. The trip is kept in the phone's own storage. | `js/store.js` |
| Can a broken change go live? | The team runs the tests before each push, and GitHub runs the unit, server, data and docs checks again on every push. | `package.json`, `.github/workflows/tests.yml`, [tests/](../tests/) |
| What if a file fails to load? | Every page has a small "Something didn't load" note in English and Arabic, with a **Try again** button. | `tests/fallback.test.js` |

## 2. Who runs it

**One volunteer**, the keeper. They:

1. Check the sources in [sources.md](sources.md) once a week, and the festival page for a shuttle in the season.
2. Edit the JSON file in `data/` and the matching row in `docs/sources.md`, with the date checked.
3. Run the tests and push. The site updates itself.
4. When an owner says yes: log it in `evidence/contact-log.csv`, run `python serve.py --owner-yes <place-id>` on the server, and give them the board link it prints.

A GitHub Action checks every Liwa train against Etihad Rail's own feed each morning and opens an issue if anything changes (`.github/workflows/check-trains.yml`), so the keeper doesn't have to watch the timetable by hand.

## 3. Keeping the data true

All facts live in the files in `data/`. These four hold the trains, places, rides and drives. Each fact has its sources and the date we checked it.

| File | What changes | How often it may change |
| --- | --- | --- |
| `data/stations.json` | Train times, with `validFrom` and `validTo` dates | When Etihad Rail publishes a new timetable. The festival one ends on 3 Jan 2027, and the live site adds newer trains from the feed every day ([sources.md](sources.md)). A GitHub Action checks every Liwa train against Etihad Rail's own timetable feed each day, and opens an issue if anything changes or a new timetable appears (`scripts/check-trains.js`). |
| `data/places.json` | Places, opening hours, phone numbers, `ownerAgreed`, `localOwned` | When an owner replies, or a listing changes |
| `data/rides.json` | Taxis, buses, rental cars, the festival shuttle | When a shuttle is confirmed, or a fare changes |
| `data/drive-times.json` | Minutes and km between every pair of places | When a place is added |

**Who:** the one volunteer from section 2. Before pushing they run `npm test` and `node scripts/check-data.js`, which refuses a fact with no source, a place with no date or no drive time, and a ride called "confirmed" with only one unofficial source.

**When data runs out, the app says so.** A day with no known trains shows "We have no timetable for this day. Check your ticket." (`js/words.js`, `noTimes`). The Village is never planned after its `validTo` date, 2 Jan.

## 4. The demand board ("I'm coming" and "They came")

### What exists

- `serve.py` and `visits.py`: a server that uses only what comes with Python, and keeps visits in one SQLite file (`private/visits.db`, which git ignores).
- Each cafe gets a secret board link (`python serve.py --new-board <place-id>`). Only a scrambled copy of the key is stored (`scramble` in `visits.py`, SHA-256).
- When someone on an iPhone adds a trip to their calendar, the calendar file waits in the server's memory for 5 minutes so the phone can open it. It is never written down.
- At 4 in the morning (UAE time) the cafe's day ends. After that, the next time the server is used (a visitor sends, a board opens on a new day, or someone downloads counts), each finished day's visits are added up into one line of counts and then **deleted**, stage taps included (`close_old_days` in `visits.py`). Exactly what is kept, and for how long, is under "What is stored, and for how long" below.
- Visitors can only send to a place whose `ownerAgreed` is true in `data/places.json`, set only once the owner says yes.
- When the cafe taps **They came**, the server writes down the time (`cameAt`), so claim 1 can compare it with the predicted time.
- Visits sent from the stage or the audience QR (`join.html`) are marked as stage visits, and claim 1 never counts them.
- The owner can press **Open**, **Busy** or **Closed today** and add one line of up to 80 characters (`POST api/boards/<place>/status`, with the key). Anyone can read today's answers (`GET api/says`); they are gone at 4 am. The phone keeps the last answer and, with no signal, says how old it is. A place that says it is closed is treated as closed for that date, so the planner leaves it out (`js/owner-news.js`).
- Tested in `tests/test_server.py` and `tests/visits.test.js`.

### What is stored, and for how long

Everything is in one SQLite file, `private/visits.db` (`visits.py`). It holds no visitor's name, phone number or location. The same file keeps what businesses and hosts choose to publish about themselves, reviews with no name, and plan feedback.

| Table | What one row holds | How long it is kept |
| --- | --- | --- |
| `visits` | One "I'm coming" tap: a secret id, place, date, number of people, expected time and the **first** time sent (`firstExpected`), train in and train home, `came`, **`cameAt`** (cafe minutes when "They came" was pressed), `demo` (a stage or audience tap) and `cancelled` | From when it is sent (up to 31 days ahead) until its cafe day ends at 4 am. Then, at the next send, first board look of a new day, or counts download, it is counted into `days` and deleted. A cancelled tap stays until then, because the test plan counts it as a tap that did not come. Demo taps are deleted the same way and never counted. |
| `days` | One place on one date: taps still on (`expected`, cancelled ones left out) and the people on them, people who came, taps that came (`arrived`), on time within ±20 min of the last time sent (`onTime`) and of the first (`onTimeFirst`), and `cancelled`. Demo taps are never in it. | No end date. This is what claim 1 is scored from (`python serve.py --counts`, or "Download counts" on the board, then `node scripts/claim1.js`). Days closed before 13 Dec 2026 have blanks for the newer columns, never zeros. |
| `says` | One place's Open, Busy or Closed today, its short line (up to 80 characters) and when it was said | Shown only for the cafe day it was said. At most one row per place; an old one is replaced when that owner speaks again, and every old one is deleted the next time any owner sets a status. |
| `rideAsks` | One "We need a ride": a secret id, date, station, train and number of people, or a pick-up place, a place to go and a half hour (`data/pickups.json`: public places only). Drivers see only the totals (`GET api/rides`). | Until the visitor takes it back or ends their trip. After its day it is no longer shown, and it is deleted the next time anyone asks for a ride. |
| `boards` | A place, its board key **scrambled** with SHA-256, and the audience QR code with the time it stops | Until the team makes a new key. A QR code works for 30 minutes. |

The "too many writes" counters (by address, for up to a day) live only in memory and are never saved or printed.

### How it runs online

The phone asks the board server at the address `api/...` **on the same site the app came from** (`js/post-server.js`). So:

- A copy on a static host alone (GitHub Pages, Vercel) plans days, but has no board behind it to send "I'm coming" to.
- On the live site, `serve.py` serves the **whole app** on one host, with HTTPS in front of it.
- `serve.py` only listens on the computer itself (`127.0.0.1`), so the host needs a web server in front of it (for example Caddy or nginx) that adds HTTPS and passes requests on. That needs no code change.
- The host needs a disk that keeps `private/visits.db` between restarts (or another file, with `--db PATH`).
- The board's `api/` only answers when the address typed was an IP address or `localhost`, so another website cannot point its own name at the server (DNS rebinding). On a real host, add its public name: `python serve.py --allow-host qadimoon.example` (repeat it for more names). Every answer also carries a Content-Security-Policy that only allows our own files, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer` and `nosniff`.
- `--owner-yes` and `--new-board` print the link with the site's own address when `--allow-host` is given, as on our server. Without it they print a `localhost` link.

### Hosting the board: cost, who runs it, upkeep

| | |
| --- | --- |
| **Cost** | Nothing. It runs on a server the team already owns. It needs very little: one Python process and one small SQLite file. |
| **If that server goes** | Move the `api/` calls to a free serverless host (for example Vercel's free plan) with a small free database. |
| **Who runs it** | The same one volunteer as above. |
| **Weekly upkeep** | Check the board opens on a phone with mobile data, and copy `private/visits.db` somewhere safe. |
| **If it goes down** | Visitors can still plan their day, because the app works offline. "I'm coming" says it could not reach the board. |
| **At the end** | Download the day totals, then delete `private/visits.db`. Totals have no names or phone numbers. |

### What it could be worth to an owner

The page for businesses multiplies three numbers, and shows them all: the train visitors we expect over two weeks, how many of every 100 would come in, and the average sale. The owner chooses the last two, and nothing they type leaves the page.

**An example, not a result:** on 19 December, with 1 visitor in 100 and a made-up average sale of Dh 25, it showed about 186 customers and Dh 4,650 in two weeks. Our visitor numbers are high estimates, and some of those customers might have come anyway. It costs the owner nothing to join, so one extra customer already covers it. Only the [pilot](pilot.md) can show the real number.

## 5. Risks, and the plan for each

| Risk | How bad | What we do about it |
| --- | --- | --- |
| **Not enough taxis**, especially for late trains. About 50 were expected, and drivers come from about 65 km away. | High: the plan assumes a car is there each time. | **Rides wanted** shows drivers how many people need a car off each train, before it gets in. The "Get a ride" list says taxis may be few, and shows the X60 bus as a backup if you miss the train. "Running late" replans the day. Sources: [sources.md](sources.md), items 4 and 16. |
| **False ride requests.** Anyone can tap the button. | Medium | A request must match a real train on that date, and each train has a limit of 80 groups. We can't prove a request is real, so the page shows counts, not promises. |
| **Who may drive visitors.** Carrying paying passengers needs a licence. | Medium | Rides wanted only shows a count, on a page written for licensed taxi and ride drivers. It has no names, no prices, no payments and no way to accept a passenger, so it is not a ride-hailing service. The visitor still calls or books a licensed taxi. Before the pilot we will ask the driver's company if it is happy with this. |
| **No festival shuttle is confirmed.** | Medium. If one starts, it helps visitors and changes our plans. | The shuttle is in `data/rides.json` as "planned". When it is confirmed, it is a data change. |
| **The festival timetable ends on 3 January 2027.** | High after that date: from 4 January the feed lists one train each way a day, reaching Liwa at 16:03 and leaving at 19:35 (read 19 Dec, up to 15 January). | The live site reads the feed every day and already plans with the new trains. Where it has none, it says so, and a daily check opens an issue when times change. See [scalability.md](scalability.md). |
| **Signing the first partner cafe.** | High: claim 1 starts only with a partner. | We message only public numbers, and log every answer in `evidence/contact-log.csv`. We write "Owner agreed" only when it is true. The [pilot](pilot.md) starts with one real cafe. |
| **Hosting the board server.** | Low: it runs today at no cost. | If the team's server goes, the board moves to a free serverless host. The planner works without it. |
| **The gap map is only as good as our data.** | Medium: a missing cafe makes a false "dead hour". | Claim 2 asks five locals before they see the map. Places they name are added with a source, then `npm run gaps` again. |
| **Nearly every plan includes Liwa Dates**, because only its two shops are marked as locally owned (from its own website). | Medium: other local shops should get the same boost. | We mark other shops as local as soon as an owner tells us. |
| **Opening hours come from map listings**, not owners. | Medium | The plan says "Check it's open" for places with no known hours or that we could not confirm are open (`needsCheck` in `js/planner.js`). Owners who reply can correct their hours. |
| **Drive times have no traffic.** | Medium on festival nights | We add 25% to every drive. This is our own choice, not a measured figure (`data/drive-times.json`). |
| **New Arabic text can have mistakes.** | Low | A fluent Arabic speaker checked the app. The volunteer asks a fluent reader to check new text. |
| **Keeping it going after the hackathon.** | Medium | The data keeper job is small: editing data files and a few typed commands. Anyone can follow [scalability.md](scalability.md). |

## 6. After the festival: from 4 January

Etihad Rail's feed lists one train each way a day: reaching Liwa at 16:03 and leaving at 19:35 (read 19 December, up to 15 January). Fewer trains means far fewer visitors. Our high estimate falls from about 1,550 on 26 December to about 220 to 270 on a January weekday, and up to 400 at a weekend, which is one full train.

| What changes | What it means for Qadimoon |
| --- | --- |
| One arrival a day | A cafe or driver looks at the board once a day, before one known time. |
| One train home | Missing it means a night in Liwa, so the countdown and "leave by" time matter more. |
| About three and a half hours between the two trains | The planner still fits three places: a fort, food and a date shop. It already uses these trains. |
| Fewer visitors | Each one a small business knows about in advance counts for more than on a festival night. |

**What we do:** run the [four-week pilot](pilot.md) with one cafe and one driver. If the numbers hold, add a second of each, then Madinat Zayed. The same app serves the next event with a timetable: the trains and places are data, not code ([scalability.md](scalability.md)).
