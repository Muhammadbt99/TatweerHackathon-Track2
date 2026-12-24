# Handover: running Qadimoon with one volunteer

Everything one person needs to keep the app going after the hackathon. No coding is needed, only a few typed commands, all listed here.

## What it costs

| Part | Where it runs | Cost |
| --- | --- | --- |
| The visitor app (plain files, about 2 MB) | The team's own server today; any free static host works (GitHub Pages, Vercel's free plan) | AED 0 |
| The cafe board and listings (`serve.py`, one SQLite file) | The team's own server | AED 0 extra |
| Train times | Etihad Rail's own feed, checked every morning by a GitHub Action | AED 0 |
| Weather | Open-Meteo's free forecast, no key | AED 0 |
| Accounts, paid maps | None used | AED 0 |
| "Ask", questions answered by a paid AI | Switched off. It only runs if someone adds a key | AED 0 |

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
   Do the same for gatherings that ask to be public: `python serve.py --gatherings`, then `--show-gathering ID`, or `--remove-gathering ID` to delete one.
4. Open a cafe board on a phone with mobile data, to check it works.
5. Copy `/data` somewhere safe.

After any data edit, run `npm run gaps`, `npm test` and `node scripts/check-data.js`, then push.

## When a business says yes

1. Write it in [evidence/contact-log.csv](../evidence/contact-log.csv): date, name, how they replied.
2. On the server, run `python serve.py --owner-yes <place-id>` with the same `--db` and `--allow-host` as the site. Visitors can tap **I'm coming** for it from then on; the app does not need a new version.
3. It prints the board's secret link. Give it to the owner in person. `--new-board` makes a new link if one is lost, and `--owner-no` switches the place off. Running `--owner-yes` or `--new-board` again stops the old link.
4. Test it with the owner, using the code button on their own board. Those taps are marked as a test and never counted. A tap in the normal app counts as a real visitor, so the team never does that.

A business that agreed but can't take visitors yet goes in `js/info-only.js`. The app shows it as **Coming soon**, with no directions.

## When a driver wants to help

Give licensed drivers this link: <https://track2.technebula.org/business.html#rides>. It shows how many people asked for a ride off each train. There is nothing to set up, and it books nothing: the visitor still calls or books a car.

## At the end of a season

Download the day totals from the board, then delete the visits file. The totals have no names or phone numbers.
