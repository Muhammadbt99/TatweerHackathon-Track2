# Scalability: more stations, more towns, after the festival

Written 13 Dec 2026. Facts about trains and stations come from [sources.md](sources.md). Facts about the code come from the files named.

## The short version

- **A new station or town is a data pack, not new code.** The planner has no place names in it. Only the station picked on first open (`js/app.js`) and the demo (`js/demo.js`) say "liwa".
- **We already run two stations.** Liwa and Madinat Zayed both plan days today.
- **Three more are waiting in the data.** Al Mirfa, Al Dhannah and Al Sila are in `data/stations.json` as "coming", and the app shows them as "coming soon". Sources say more stations open in "early January" ([sources.md](sources.md): `er-inauguration`, `national-dhafra`). We do not know the dates.
- **After 3 January the timetable is unknown.** The app says so and does not guess. A new timetable is one data edit.

## What a data pack is

Everything about a place lives in four JSON files. `js/data.js` (`shape`) loads them, and the planner (`js/planner.js`) only ever sees ids, times and minutes.

| Piece | File | What it must have |
| --- | --- | --- |
| The station | `data/stations.json` → `stations` | `id`, names in English and Arabic, `status` (`open` or `coming`), `lat`/`lon` once open |
| Its trains | `data/stations.json` → `trains` | `fromStation`, `toStation`, `departs`, `arrives`, `validFrom`, `validTo`, `confidence` (`official` or `reported`), `sourceIds` |
| Places near it | `data/places.json` | `nearestStation`, opening hours by weekday, how long people stay (`minutes`), `kind`, `localOwned`, `ownerAgreed`, `lastChecked`, `sourceIds` |
| Getting around | `data/rides.json` | `stations` it serves, `status` (`confirmed`, `reported` or `planned`), prices if published, `sourceIds` |
| Drive times | `data/drive-times.json` | minutes and km for every pair, as `"a\|b"` |
| Sources | `docs/sources.md` | one row per source id, with the date checked |

A station appears in the station list as soon as it is `coming`, or once it has drive times (`shape` in `js/data.js`). The day picker, the leave-by time, "running late", the taxi estimate and the "Get a ride" list then work for it with no code change.

## Proof that it is not Liwa-only

- **Madinat Zayed already works.** `node scripts/check-data.js` plans a 10:00 to 18:00 day from every station you can pick in the app, and a test (`tests/check-data.test.js`) fails if any station gets no place. On 13 Dec it planned Liwa Dates (Madinat Zayed), then Latte Cafe. Its limit is data, not code: we only found its stop times for one train each way, so people type the times from their ticket.
- **The tests check both stations.** `tests/real-data.test.js` checks that both stations are open and both have a taxi.
- **The data check guards new packs.** The same script refuses a new place with no source, no checked date, or no drive time from its station. It also refuses a ride called "confirmed" with only one unofficial source.

## How to add a station (for example Al Mirfa, once it opens)

1. **Station.** In `data/stations.json`, set its `status` to `open` and add `lat` and `lon` from a source.
2. **Trains.** Add each train with `validFrom`, `validTo` and its sources. Use `official` only for times read on Etihad Rail's own pages.
3. **Places.** Add a few places near it, each with hours, a source and `lastChecked`. Leave `localOwned` as `null` and `ownerAgreed` as `false` until an owner tells us.
4. **Drive times.** Add minutes and km between the station and every place, and between the places. We used the public OSRM server ([sources.md](sources.md): `osrm`). **There is no script for this in the repo yet**, so today it is done by hand. With n places that is about n² pairs, so a fetch script is the next thing to build if we add many stations.
5. **Rides.** Add the station id to each ride that serves it, only if a source says so.
6. **Check.** Run `node scripts/check-data.js` and `npm test`. Push. The site updates only if every test passes.

No step needs JavaScript. The Arabic names still need a fluent reader.

## After the festival season

| What changes | What happens in the app | What we would do |
| --- | --- | --- |
| The festival timetable ends on 3 Jan 2027 | Days after it show "We have no timetable for this day. Check your ticket." | Add the new trains when Etihad Rail publishes them |
| Liwa Village closes on 2 Jan (`validTo` in `data/places.json`) | It is never planned after that date | Nothing. Dunes, forts, cafes and date shops stay. |
| Sunset gets later (17:52 on 3 Jan, 18:11 on 31 Jan) | The app still ends dune and fort visits at 17:40 (`js/rules.js`), which is too cautious, not unsafe ([sources.md](sources.md): `tad-sun-moreeb`) | Add a sourced dusk time for each month to `daylightByMonth` in `js/rules.js`. This is a data edit, not new code. |
| A festival shuttle starts | Nothing yet | Add it to `data/rides.json` as `confirmed` with its source |

## Other Etihad Rail stations and towns

The idea works anywhere the trouble is the same: **you arrive by train, the last train home is fixed, and the places worth visiting are a taxi ride away.** The parts that move with it:

- the planner (`js/planner.js`) and the "on the day" logic (`js/live.js`), which only use ids and minutes
- English and Arabic words, kept in one file (`js/words.js`)
- offline use, with no account and no location
- the Visitor Board, which works for any place in `data/places.json`

What does **not** move by itself, and needs people:

- **Sources.** Every new fact needs a source and a date. That is slow, on purpose.
- **Owners.** Each business must agree before visitors can send to its board.
- **Drive times** need fetching (see step 4 above).
- **The Visitor Board server** is one small Python program with one SQLite file. **We have not load-tested it**, so we make no claim about how many cafes it can carry.
- **Time zone.** The app works in UAE time (`js/time.js`). Every Etihad Rail station is in the UAE, so this only matters outside the country.
