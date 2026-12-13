# Feasibility: what it costs, who runs it, what could go wrong

Written 13 Dec 2026. Facts about Liwa come from [sources.md](sources.md). Facts about the code come from the files named.

## The short version

- **The trip planner costs nothing to run today.** It is about half a megabyte of plain files on GitHub Pages (measured 13 Dec), with no server, no database, no paid keys and no accounts.
- **Keeping it right takes one person editing data files.** No code changes are needed when trains, places or rides change.
- **The Visitor Board needs one small server.** We have built and tested it, but it is **not online yet**, and we have **not checked any host's price**.
- **The biggest risks are outside the app:** taxis, no confirmed shuttle, a timetable that ends on 3 January, and no business owner has agreed yet.

## 1. The trip planner (what visitors use)

| Question | Answer | Where to check |
| --- | --- | --- |
| Where does it run? | GitHub Pages: https://muhammadbt99.github.io/TatweerHackathon-Track2/ | `.github/workflows/pages.yml` |
| What does hosting cost? | Nothing once the repo is public (it is private today; making it public is on [humans-todo.md](humans-todo.md)). GitHub's plans page lists "GitHub Pages in public repositories" under GitHub Free. | [GitHub's plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans), read 13 Dec 2026 |
| Will it fit? | On 13 Dec the published app was 56 files, about 483 KB. GitHub's limits are 1 GB per site and a soft 100 GB of traffic a month. | [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits), read 13 Dec 2026 |
| Does it need signal in the desert? | Only for the first visit. After that a service worker keeps every file on the phone. | `sw.js`, `tests/offline.test.js` |
| Does it call anyone else's servers? | No. A test fails if any app file contains a web address (apart from WhatsApp links the user taps). | `tests/offline.test.js` |
| Accounts, tracking, location? | None. The trip is kept in the phone's own storage. | `js/store.js` |
| Can a broken change go live? | The publish job runs `npm test` first, and stops if any test fails. | `.github/workflows/pages.yml` |

**So the planner can run for a whole season at no cost.** The only ongoing work is keeping the data true.

## 2. Keeping the data true

All facts live in four files in `data/`. Each fact has its sources and the date we checked it.

| File | What changes | How often it may change |
| --- | --- | --- |
| `data/stations.json` | Train times, with `validFrom` and `validTo` dates | When Etihad Rail publishes a new timetable. The current one ends on 3 Jan 2027 ([sources.md](sources.md)). |
| `data/places.json` | Places, opening hours, phone numbers, `ownerAgreed`, `localOwned` | When an owner replies, or a listing changes |
| `data/rides.json` | Taxis, buses, rental cars, the festival shuttle | When a shuttle is confirmed, or a fare changes |
| `data/drive-times.json` | Minutes and km between every pair of places | When a place is added |

**Who:** one named **data keeper** in the team (the team decides who: see [humans-todo.md](humans-todo.md)). Their job:

1. Check the official sources in [sources.md](sources.md) each week, and the festival page for a shuttle each day in the season.
2. Edit only the JSON file and the matching row in `docs/sources.md`, with the date checked.
3. Run `npm test` and `node scripts/check-data.js`. The check refuses a fact with no source, a place with no date or no drive time, and a ride called "confirmed" with only one unofficial source.
4. Push. The site updates itself if the tests pass.

**When data runs out, the app says so.** A day with no known trains shows "We have no timetable for this day. Check your ticket." (`js/words.js`, `noTimes`). The Village is never planned after its `validTo` date, 2 Jan.

## 3. The Visitor Board ("I'm coming" and "They came")

### What exists

- `serve.py` and `visits.py`: a server that uses only what comes with Python, and keeps visits in one SQLite file (`private/visits.db`, which git ignores).
- Each cafe gets a secret board link (`python serve.py --new-board <place-id>`). Only a scrambled copy of the key is stored (`scramble` in `visits.py`, SHA-256).
- At 4 in the morning the cafe's day ends: visits are deleted and only the day's totals stay (`close_old_days` in `visits.py`).
- Visitors can only send to a place whose `ownerAgreed` is true in `data/places.json`. Today **no place** has it.
- Tested in `tests/test_server.py` and `tests/visits.test.js`.

### What it needs to go online

The phone asks the board server at the address `api/...` **on the same site the app came from** (`js/post-server.js`). So:

- The GitHub Pages copy can plan days, but it cannot send "I'm coming". It never even asks, because no owner has agreed.
- To go live, the **whole app** must also be served by `serve.py` on one host, with HTTPS in front of it.
- `serve.py` only listens on the computer itself (`127.0.0.1`), so the host needs a web server in front of it (for example Caddy or nginx) that adds HTTPS and passes requests on. That needs no code change.
- The host needs a disk that keeps `private/visits.db` between restarts.
- `--new-board` prints a `localhost` link. On a real host, the team swaps in the host's address before giving the link to the owner.

### Hosting options (prices not checked)

| Option | Good | Bad |
| --- | --- | --- |
| A small always-on Linux server from any cloud company, with Caddy or nginx in front | Simple. Matches how `serve.py` already works. | Costs money each month. Someone must update it. |
| A computer at school or at home, reached through a tunnel service | Maybe free | Goes down when the computer sleeps. Not good enough for a real cafe. |
| The cafe's own computer on its Wi-Fi | No outside host | Visitors on mobile data cannot reach it, so it does not work for this idea. |

**We have not compared prices.** We will not write a price until a team member has read it on the host's own page and dated it. That is on [humans-todo.md](humans-todo.md).

## 4. Honest risks

| Risk | How bad | What we do about it |
| --- | --- | --- |
| **Not enough taxis**, especially for late trains. About 50 were expected, and drivers come from about 65 km away. | High: the plan assumes a car is there each time. | The "Get a ride" list says taxis may be few, and shows the X60 bus as a backup if you miss the train. "Running late" replans the day. We have not checked that a taxi can be booked from the station ([sources.md](sources.md), items 4 and 16). |
| **No festival shuttle is confirmed.** | Medium. If one starts, it helps visitors and changes our plans. | The shuttle is in `data/rides.json` as "planned". When it is confirmed, it is a data change. |
| **The timetable ends on 3 January 2027.** | High after that date. | The app says when it has no timetable. See [scalability.md](scalability.md). |
| **No business owner has agreed yet.** | High for the business side. | We message only public numbers, and log every answer in `evidence/contact-log.csv`. We write "Owner agreed" only when it is true. |
| **Nearly every plan includes Liwa Dates**, because only its two shops are marked as locally owned (from its own website). | Medium: it looks unfair to other shops. | We mark other shops only when an owner tells us. |
| **Opening hours come from map listings**, not owners. | Medium | The plan says "Check it's open" for places with no known hours or that we could not confirm are open (`needsCheck` in `js/planner.js`). Owners who reply can correct their hours. |
| **Drive times have no traffic.** | Medium on festival nights | We add 25% to every drive. This is our own choice, not a measured figure (`data/drive-times.json`). A hand check is planned (`evidence/drive-check.csv`). |
| **The Arabic is a draft.** | Medium for Arabic speakers | A fluent reader must review it before real use. |
| **We are a school team.** After the hackathon, our time is limited. | Medium | The data keeper job is small and needs no coding. Anyone can follow [scalability.md](scalability.md). |
