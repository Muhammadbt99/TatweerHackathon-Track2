# Handover: running Qadimoon with one volunteer

Everything one person needs to keep the app going after the hackathon. No coding is needed, only a few typed commands, all listed here.

## What it costs

| Part | Where it runs | Cost |
| --- | --- | --- |
| The visitor app (plain files, about 0.7 MB) | The team's own server today; any free static host works (GitHub Pages, Vercel's free plan) | AED 0 |
| The cafe board and listings (`serve.py`, one SQLite file) | The team's own server | AED 0 extra |
| Train times | Etihad Rail's own feed, checked every morning by a GitHub Action | AED 0 |
| Weather | Open-Meteo's free forecast, no key | AED 0 |
| Accounts, paid maps, paid APIs | None used | AED 0 |

## Start it

```bash
docker build -t qadimoon .
docker run -p 8000:8000 -v qadimoon-data:/data qadimoon
```

Or without Docker: `python serve.py`. Put HTTPS in front (Caddy or nginx), and keep `/data` on the host: it holds the visits, listings and photos.

## Each week (about 30 minutes)

1. Read the issues the train check opened, if any. A new timetable is an edit to `data/stations.json`.
2. Check the sources in [sources.md](sources.md) for changed hours or a festival shuttle.
3. Look at new business listings and show the ones that are real: `python serve.py --listings`, then `--show ID` or `--hide ID`.
4. Open a cafe board on a phone with mobile data, to check it works.
5. Copy `/data` somewhere safe.

After any data edit, run `npm test` and `node scripts/check-data.js`, then push.

## When a business says yes

1. Write it in [evidence/contact-log.csv](../evidence/contact-log.csv): date, name, how they replied.
2. Set `ownerAgreed` to `true` for the place in `data/places.json`.
3. Make its board link: `python serve.py --new-board <place-id>`, and give the link to the owner in person.

A business that agreed but can't take visitors yet goes in `js/info-only.js`. The app shows it as **Coming soon**, with no directions.

## When a driver wants to help

Give licensed drivers this link: <https://track2.technebula.org/business.html#rides>. It shows how many people asked for a ride off each train. There is nothing to set up, and it books nothing: the visitor still calls or books a car.

## At the end of a season

Download the day totals from the board, then delete the visits file. The totals have no names or phone numbers.
