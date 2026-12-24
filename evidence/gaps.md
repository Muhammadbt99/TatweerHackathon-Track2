# Gap map: where would a stall sell?

<!-- Written by `npm run gaps` (scripts/gaps.js) from data/. Do not edit by hand: tests/gaps.test.js fails if it differs from a fresh run. -->

## Dead hours: nothing to eat, drink or buy

| # | Area, and what draws visitors there | Nothing open for | Hours | Train windows | Trains (in → home) | Days | Checked? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Mezaira'a, Liwa** (Liwa station): Liwa Dates Shop · Almaha Cafe · Zorba Snacks · Mezaira'a Fort | Shop | 22:00–00:00 | 96 | 08:55 → 00:55; 09:20 → 00:55; 15:30 → 00:55; 16:45 → 00:55; 18:40 → 00:55 | 24 days, 10 Dec – 2 Jan (16 Sun–Thu, 8 Fri–Sat) | **Hours unconfirmed:** Spar Liwa might be open the whole time |
| 2 | **Liwa desert** (Liwa station): Tal Moreeb dune · Liwa Village (Liwa Festival) | Food and drink, shop | 10:00–16:00 | 74 | 08:55 → 19:20, 21:20, 00:55; 09:20 → 19:20, 21:20, 00:55 | 25 days, 10 Dec – 3 Jan (17 Sun–Thu, 8 Fri–Sat) | **Hours unconfirmed:** Liwa Walk food trucks might be open the whole time |

**Only 2 rows.** Our data shows 2 separate dead hours to eat, drink or buy. We do not split one gap into several rows to make three.

- Row 1 also: shop near Dhafeer, Liwa, 22:00–00:00, 96 train windows on 24 days (hours unconfirmed).
- Row 1 also: shop near Mougab, Liwa, 22:00–00:00, 96 train windows on 24 days (hours unconfirmed).
- Row 2 also: food and drink, shop near Liwa desert, 10:00–23:30, 24 train windows on 12 days (hours unconfirmed).
- Row 2 also: nothing at all near Liwa desert, 18:00–23:30, 10 train windows on 2 days (hours unconfirmed).

Claim 2 in [test-plan.md](test-plan.md) uses the first rows of the dead-hours table above as its top 3. Its question asks only about places to eat, drink or buy, so gaps in things to do are in their own table below, outside the claim.

## Hours to confirm

These places have no confirmed hours. If one is open during a gap, that row gets smaller or goes away. We confirm them before the check with locals (see [gap-check.md](gap-check.md)).

- **Durrat Al Nukhba date farm** (row do 1): Hours from a listing. Visitors welcome: unconfirmed.
- **Liwa Walk food trucks** (row 2): Not checked. One unofficial 2026-27 guide says 09:00 to 02:00 and more than 150 food trucks. The official page still shows last season. Dates not published. Map pin and drives are Tal Moreeb's, where the official site places it.
- **Spar Liwa** (row 1): One leaflet site lists it in Mezaira'a, open 08:00 to midnight every day (read 24 December 2026). It is not in the app, as the listing has no map position.

## Nothing to do (outside claim 2)

| # | Area, and what draws visitors there | Nothing open for | Hours | Train windows | Trains (in → home) | Days | Checked? |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Mezaira'a, Liwa** (Liwa station): Liwa Dates Shop · Almaha Cafe · Zorba Snacks · Mezaira'a Fort | Something to do | 18:00–00:00 | 281 | 08:55 → 19:20, 21:20, 00:55; 09:20 → 19:20, 21:20, 00:55; 15:30 → 19:20, 21:20, 00:55; 15:45 → 19:20; 16:45 → 19:20, 21:20, 00:55; 18:40 → 21:20, 00:55 | 35 days, 30 Nov – 3 Jan (25 Sun–Thu, 10 Fri–Sat) | Sure. Might be smaller: Durrat Al Nukhba date farm (hours unconfirmed) |
| 2 | **Madinat Zayed** (Madinat Zayed station): Latte Cafe, City Mall · Liwa Dates shop, Madinat Zayed | Something to do | 15:30–19:00 | 25 | 15:02 → 19:46 | 25 days, 10 Dec – 3 Jan (17 Sun–Thu, 8 Fri–Sat) | Sure |
| 3 | **Liwa desert** (Liwa station): Tal Moreeb dune · Liwa Village (Liwa Festival) | Something to do | 18:00–23:30 | 10 | 09:20 → 21:20, 00:55; 15:30 → 21:20, 00:55; 16:45 → 21:20, 00:55; 18:40 → 00:55 | 2 days, 10 Dec – 3 Jan (2 Sun–Thu, 0 Fri–Sat) | Sure |

- Row 1 also: something to do near Dhafeer, Liwa, 18:00–00:00, 281 train windows on 35 days.
- Row 1 also: something to do near Mougab, Liwa, 18:00–00:00, 196 train windows on 25 days.

## How we worked it out

- **We count train windows, not people.** A train window is one date and one pair of trains (in, and home that night). There are 306 in our data: 281 at Liwa, 25 at Madinat Zayed, over 35 dates, 30 Nov 2026 to 3 Jan 2027. 10 of them are from the launch timetable (one train each way, before 10 December), the rest from the festival timetable. Nobody publishes how many people get off at Liwa. Each train can carry up to 400 passengers (Etihad Rail, `er-capacity` in [docs/sources.md](../docs/sources.md)). That is a ceiling, and we never multiply it into a number of people.
- **Free time** is from 15 minutes after the train gets in (out of the station) until 30 minutes before the train home: the planner's own rules (`js/rules.js`). To be in an area, take off the drive there and back. Drive times are a map route plus 25% (`data/drive-times.json`), not measured.
- **Nearby** means up to 22 minutes' drive each way: half of the 45 minutes of extra driving the planner accepts to eat or wait less (`RULES.extraDrive`).
- **Open** means a place the planner may suggest, open at some minute of the half hour by its listed hours. Liwa Village (Liwa Festival) counts only from 16:00, and only from 11 Dec to 2 Jan. Forts and dunes count in daylight only (until 17:40). We look in 30-minute steps, and a gap is a run of half hours with nothing open.
- **Hours unconfirmed:** a place with status `check`, or with no published hours, never counts as open. It is named in the last column. If it might be open at every half hour of a gap, the row says **Hours unconfirmed** and comes after the gaps we are sure of.
- **Which windows fit a gap:** the visitor can be in the area for at least one whole half hour of it, on a date when every half hour of it is dead. Days with the same opening hours give the same gap. A gap of the same kind at overlapping hours, in an area a short drive away, is folded into the bigger row ("also"), so nothing is counted twice.
- **Sun–Thu and Fri–Sat:** the dead hours are the same in our data while visitors are about, so the page has no day filter.
- **The planner:** the gap map uses the planner's own rules (which trains pair up, when people must be back, which places it may suggest, opening hours), for every train pair on every date. It does not run the planner's search for every day; the table at the end does that for two dates, as a check.

## How far would "nearby" have to stretch?

| Row | Nearest place that is open during the gap | Each way |
| --- | --- | --- |
| 1 | Liwa Village (Liwa Festival) | 38 min |
| 2 | Almaha Cafe | 39 min |
| do 1 | Liwa Village (Liwa Festival) | 38 min |
| do 2 | none open anywhere for this station's visitors | – |
| do 3 | none open anywhere for this station's visitors | – |

With "nearby" at 45 minutes each way, the dead hours to eat, drink or buy are: 1. shop near Liwa desert, 22:00–23:30, 4 windows.
With "nearby" at 60 minutes each way, the dead hours to eat, drink or buy are: 1. shop near Liwa desert, 22:00–23:30, 4 windows.

## What the planner itself suggests

Our planner's suggested day for every train pair on one festival Friday or Saturday, and one Sunday to Thursday. "Waiting" is time spent staying on because the next place is not open yet.

| Date | Station | Trains | Suggested day | Waiting |
| --- | --- | --- | --- | --- |
| 11 Dec (Fri–Sat) | Liwa | 09:20 → 19:20 | Liwa Dates Shop 09:47–10:32 → Mezaira'a Fort 10:39–11:24 → Almaha Cafe 11:28–12:38 → Tal Moreeb dune 13:16–15:11 | 0 min |
| 11 Dec (Fri–Sat) | Liwa | 09:20 → 21:20 | Liwa Dates Shop 09:47–10:52 → Almaha Cafe 10:59–12:39 → Tal Moreeb dune 13:17–15:58 → Liwa Village (Liwa Festival) 16:00–18:30 | 176 min; a busier day drives 68 min more |
| 11 Dec (Fri–Sat) | Liwa | 09:20 → 00:55 | Liwa Dates Shop 09:47–10:52 → Almaha Cafe 10:59–12:39 → Tal Moreeb dune 13:17–15:58 → Liwa Village (Liwa Festival) 16:00–19:45 | 96 min; a busier day drives 68 min more |
| 11 Dec (Fri–Sat) | Liwa | 15:30 → 19:20 | Almaha Cafe 15:58–16:43 → Dhafeer Fort 16:46–17:16 → Liwa Dates Shop 17:25–17:55 | 0 min |
| 11 Dec (Fri–Sat) | Liwa | 15:30 → 21:20 | Liwa Dates Shop 15:57–16:27 → Dhafeer Fort 16:35–17:05 → Liwa Village (Liwa Festival) 17:40–20:10 | 0 min |
| 11 Dec (Fri–Sat) | Liwa | 15:30 → 00:55 | Liwa Dates Shop 15:57–16:37 → Mezaira'a Fort 16:44–17:24 → Almaha Cafe 17:28–18:33 → Liwa Village (Liwa Festival) 19:11–22:41 | 0 min |
| 11 Dec (Fri–Sat) | Liwa | 16:45 → 19:20 | Zorba Snacks 17:14–17:44 → Liwa Dates Shop 17:47–18:17 | 0 min |
| 11 Dec (Fri–Sat) | Liwa | 16:45 → 21:20 | Liwa Dates Shop 17:12–17:42 → Liwa Village (Liwa Festival) 18:22–19:52 | 0 min |
| 11 Dec (Fri–Sat) | Liwa | 16:45 → 00:55 | Liwa Dates Shop 17:12–17:47 → Almaha Cafe 17:54–18:49 → Liwa Village (Liwa Festival) 19:27–22:27 | 0 min |
| 11 Dec (Fri–Sat) | Liwa | 18:40 → 21:20 | Zorba Snacks 19:09–19:39 → Liwa Dates Shop 19:42–20:12 | 0 min |
| 11 Dec (Fri–Sat) | Liwa | 18:40 → 00:55 | Zorba Snacks 19:09–19:39 → Liwa Dates Shop 19:42–20:12 → Liwa Village (Liwa Festival) 20:52–23:22 | 0 min |
| 11 Dec (Fri–Sat) | Madinat Zayed | 15:02 → 19:46 | Liwa Dates shop, Madinat Zayed 15:29–16:14 → Latte Cafe, City Mall 16:22–17:32 | 0 min |
| 13 Dec (Sun–Thu) | Liwa | 09:20 → 19:20 | Liwa Dates Shop 09:47–10:32 → Mezaira'a Fort 10:39–11:24 → Almaha Cafe 11:28–12:38 → Tal Moreeb dune 13:16–15:11 | 0 min |
| 13 Dec (Sun–Thu) | Liwa | 09:20 → 21:20 | Liwa Dates Shop 09:47–10:52 → Almaha Cafe 10:59–12:39 → Tal Moreeb dune 13:17–15:58 → Liwa Village (Liwa Festival) 16:00–18:30 | 176 min; a busier day drives 68 min more |
| 13 Dec (Sun–Thu) | Liwa | 09:20 → 00:55 | Liwa Dates Shop 09:47–10:52 → Almaha Cafe 10:59–12:39 → Tal Moreeb dune 13:17–15:58 → Liwa Village (Liwa Festival) 16:00–19:45 | 96 min; a busier day drives 68 min more |
| 13 Dec (Sun–Thu) | Liwa | 15:30 → 19:20 | Almaha Cafe 15:58–16:43 → Dhafeer Fort 16:46–17:16 → Liwa Dates Shop 17:25–17:55 | 0 min |
| 13 Dec (Sun–Thu) | Liwa | 15:30 → 21:20 | Liwa Dates Shop 15:57–16:27 → Dhafeer Fort 16:35–17:05 → Liwa Village (Liwa Festival) 17:40–20:10 | 0 min |
| 13 Dec (Sun–Thu) | Liwa | 15:30 → 00:55 | Liwa Dates Shop 15:57–16:37 → Mezaira'a Fort 16:44–17:24 → Almaha Cafe 17:28–18:33 → Liwa Village (Liwa Festival) 19:11–22:41 | 0 min |
| 13 Dec (Sun–Thu) | Liwa | 16:45 → 19:20 | Zorba Snacks 17:14–17:44 → Liwa Dates Shop 17:47–18:17 | 0 min |
| 13 Dec (Sun–Thu) | Liwa | 16:45 → 21:20 | Liwa Dates Shop 17:12–17:42 → Liwa Village (Liwa Festival) 18:22–19:52 | 0 min |
| 13 Dec (Sun–Thu) | Liwa | 16:45 → 00:55 | Liwa Dates Shop 17:12–17:47 → Almaha Cafe 17:54–18:49 → Liwa Village (Liwa Festival) 19:27–22:27 | 0 min |
| 13 Dec (Sun–Thu) | Liwa | 18:40 → 21:20 | Zorba Snacks 19:09–19:39 → Liwa Dates Shop 19:42–20:12 | 0 min |
| 13 Dec (Sun–Thu) | Liwa | 18:40 → 00:55 | Zorba Snacks 19:09–19:39 → Liwa Dates Shop 19:42–20:12 → Liwa Village (Liwa Festival) 20:52–23:22 | 0 min |
| 13 Dec (Sun–Thu) | Madinat Zayed | 15:02 → 19:46 | Liwa Dates shop, Madinat Zayed 15:29–16:14 → Latte Cafe, City Mall 16:22–17:32 | 0 min |

## What we don't know

- **How many people.** No passenger numbers are published, so a gap that fits 96 train windows may have few visitors in it, or many.
- **Drive times are estimates:** a map route plus 25%, not driven by us (see `drive-check.csv`).
- **Places we have not added.** A shop or café that is not in `data/places.json` makes a dead hour look worse than it is. That is why claim 2 asks locals first.
- **Hours from listings.** Most opening hours come from business listings, not from the owners.
- **Things you have already seen.** A fort counts as something to do all day, even after you have seen it.

## Every gap, by place

| Area | Nothing open for | Hours | Train windows | Days | Checked? |
| --- | --- | --- | --- | --- | --- |
| Liwa desert | Food and drink | 10:00–16:00 | 74 | 25 days, 10 Dec – 3 Jan (17 Sun–Thu, 8 Fri–Sat) | **Hours unconfirmed:** Liwa Walk food trucks might be open the whole time |
| Liwa desert | Food and drink | 10:00–23:30 | 24 | 12 days, 30 Nov – 3 Jan (10 Sun–Thu, 2 Fri–Sat) | **Hours unconfirmed:** Liwa Walk food trucks might be open the whole time |
| Liwa desert | Shop | 10:00–16:00 | 74 | 25 days, 10 Dec – 3 Jan (17 Sun–Thu, 8 Fri–Sat) | **Hours unconfirmed:** Liwa Walk food trucks might be open the whole time |
| Liwa desert | Shop | 10:00–23:30 | 24 | 12 days, 30 Nov – 3 Jan (10 Sun–Thu, 2 Fri–Sat) | **Hours unconfirmed:** Liwa Walk food trucks might be open the whole time |
| Liwa desert | Something to do | 18:00–23:30 | 10 | 2 days, 10 Dec – 3 Jan (2 Sun–Thu, 0 Fri–Sat) | Sure |
| Liwa desert | Nothing at all | 18:00–23:30 | 10 | 2 days, 10 Dec – 3 Jan (2 Sun–Thu, 0 Fri–Sat) | **Hours unconfirmed:** Liwa Walk food trucks might be open the whole time |
| Mezaira'a, Liwa | Something to do | 18:00–00:00 | 281 | 35 days, 30 Nov – 3 Jan (25 Sun–Thu, 10 Fri–Sat) | Sure. Might be smaller: Durrat Al Nukhba date farm (hours unconfirmed) |
| Mezaira'a, Liwa | Shop | 22:00–00:00 | 96 | 24 days, 10 Dec – 2 Jan (16 Sun–Thu, 8 Fri–Sat) | **Hours unconfirmed:** Spar Liwa might be open the whole time |
| Dhafeer, Liwa | Something to do | 18:00–00:00 | 281 | 35 days, 30 Nov – 3 Jan (25 Sun–Thu, 10 Fri–Sat) | Sure. Might be smaller: Durrat Al Nukhba date farm (hours unconfirmed) |
| Dhafeer, Liwa | Shop | 22:00–00:00 | 96 | 24 days, 10 Dec – 2 Jan (16 Sun–Thu, 8 Fri–Sat) | **Hours unconfirmed:** Spar Liwa might be open the whole time |
| Madinat Zayed | Something to do | 15:30–19:00 | 25 | 25 days, 10 Dec – 3 Jan (17 Sun–Thu, 8 Fri–Sat) | Sure |
| Mougab, Liwa | Something to do | 18:00–00:00 | 196 | 25 days, 10 Dec – 3 Jan (17 Sun–Thu, 8 Fri–Sat) | Sure. Might be smaller: Durrat Al Nukhba date farm (hours unconfirmed) |
| Mougab, Liwa | Shop | 22:00–00:00 | 96 | 24 days, 10 Dec – 2 Jan (16 Sun–Thu, 8 Fri–Sat) | **Hours unconfirmed:** Spar Liwa might be open the whole time |
