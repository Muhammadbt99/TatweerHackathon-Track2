# Scalability: more stations, more towns, after the festival

Written 13 Dec 2026, updated 19 Dec 2026. Facts about trains and stations come from [sources.md](sources.md). Facts about the code come from the files named.

## The short version

- **A new station or town is a data pack, not new code.** The planner has no place names in it. Some pages around it, such as the two-week forecast and the drivers' page, are set to Liwa.
- **We already run two stations.** Liwa and Madinat Zayed both plan days today.
- **Three more are waiting in the data.** Al Mirfa, Al Dhannah and Al Sila are in `data/stations.json` as "coming", and the app shows them as "coming soon". Sources say more stations open in "early January" ([sources.md](sources.md): `er-inauguration`, `national-dhafra`). We do not know the dates.
- **After 3 January there are fewer trains.** On 19 December the feed listed one each way a day from 4 to 15 January. The live site added them by itself. Past the last listed day the app says it has no timetable and does not guess.
- **The gap map, the demand board and Rides wanted move with the data.** All three work from the same data pack as the planner, so a new station gets them too.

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
4. **Drive times.** Add minutes and km between the station and every place, and between the places. We used the public OSRM server ([sources.md](sources.md): `osrm`). If the station's own road is too new for the map, compare with another map ([how we did Liwa](sources.md#how-we-placed-liwa-station)). For a new place, `node scripts/drives.js <place id> --write` asks OSRM for all of its drives and adds the missing ones.
5. **Rides.** Add the station id to each ride that serves it, only if a source says so.
6. **Check.** Run `npm run gaps`, `node scripts/check-data.js` and `npm test`. Push. GitHub runs the tests again on every push (`.github/workflows/tests.yml`).

No step needs JavaScript. A fluent reader should check the Arabic names of any new place.

## The gap map for any station's timetable

The gap map (`js/gaps.js`, run by `npm run gaps`) only uses what is in the data pack: the trains, the places and their hours, and the drive times. It has no station or place names in it. So for any station that has a data pack:

1. Add or update the station's trains, places and drive times, as above.
2. Run `npm run gaps`. It runs the planner over every train pair and every day the trains are valid, and writes `evidence/gaps.md` and `evidence/gaps.json`.
3. Read the top rows: "a stall here, at these hours, fits N train windows".
4. Before telling anyone to set up a stall, check the top 3 with five locals, the same way as claim 2 ([evidence/test-plan.md](../evidence/test-plan.md)).

**Its limits:** it counts train windows, not people, because no passenger counts are published. A station with few places in our data will show many "dead hours" that are really places we have not added. That is why step 4 asks locals first.
**Madinat Zayed, the second station, is already in the run** ([evidence/gaps.md](../evidence/gaps.md), 13 Dec 2026). Our data has only one train pair there, 15:02 in and 19:46 home, so 25 of the 306 train windows. The result:
- **No dead hours to eat, drink or buy.** Madinat Zayed has no row in that table: in our data, Latte Cafe (City Mall) and the Liwa Dates shop there are open while these visitors are in town.
- **One gap in things to do:** nothing to do near Madinat Zayed, 15:30–19:00, fitting 25 train windows on 25 days (10 Dec – 3 Jan). It is outside claim 2, which asks only about food, drink and shops.
- Madinat Zayed has three places in our data (two counted as open, and Al Dhafra Walk, not checked) and one train pair, so this row may change as places are added, and step 4 checks it with locals first.

## Other festivals and seasons

The idea works wherever **visitors arrive and leave at known times, and the places worth visiting are a ride away.** For a new event, the steps are the same: add the trains for its dates, add its places and hours with sources, run `npm run gaps`, and sign one owner for the board.

| What changes | What stays the same | What needs people |
| --- | --- | --- |
| The trains for the event's dates (`validFrom`, `validTo`) | The planner, the gap map, the demand board, the words in two languages | Sources for every new fact, and owners who say yes |
| Places that only open for the event, with their own `validTo` (as Liwa Village has today) | Privacy: no accounts, no names, no location | Five locals to check the gap map's top 3 |
| | | Someone to host the board for the event |

No other event's timetable is in the data yet, so this is the plan for the next one.

## After the festival season

| What changes | What happens in the app | What we would do |
| --- | --- | --- |
| The festival timetable ends on 3 Jan 2027 | The live site already has trains listed past 20 January, and adds more as Etihad Rail lists them. Later days show "We have no timetable for this day. Check your ticket." | Nothing: the live site reads the feed every day |
| Liwa Village closes on 2 Jan (`validTo` in `data/places.json`) | It is never planned after that date | Nothing. Dunes, forts, cafes and date shops stay. |
| Sunset gets later (17:52 on 3 Jan, 18:11 on 31 Jan) | The app still ends dune and fort visits at 17:40 (`js/rules.js`), which is too cautious, not unsafe ([sources.md](sources.md): `tad-sun-moreeb`) | Add a sourced dusk time for each month to `daylightByMonth` in `js/rules.js`. This is a data edit, not new code. |
| A festival shuttle starts | Nothing yet | Add it to `data/rides.json` as `confirmed` with its source |

## Other Etihad Rail stations and towns

The idea works anywhere the trouble is the same: **you arrive by train, the last train home is fixed, and the places worth visiting are a taxi ride away.** The parts that move with it:

- the planner (`js/planner.js`) and the "on the day" logic (`js/live.js`), which only use ids and minutes
- English and Arabic words, kept in one file (`js/words.js`)
- offline use, with no account and no location
- the demand board, which works for any place in `data/places.json`
- the gap map, which works for any station with a data pack

What does **not** move by itself, and needs people:

- **Sources.** Every new fact needs a source and a date. That is slow, on purpose.
- **Owners.** Each business must agree before visitors can send to its board.
- **Drive times** need fetching (see step 4 above).
- **The board server** is one small Python program with one SQLite file. We make no claim about how many cafes one server carries.
- **Time zone.** The app works in UAE time (`js/time.js`). Every Etihad Rail station is in the UAE, so this only matters outside the country.
