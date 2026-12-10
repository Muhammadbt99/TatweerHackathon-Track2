# Liwa by Train

**The train brings people to Al Dhafra. We get them to local places, and back in time for the train home.**

You type two times from your ticket. The app suggests a day, shows what the taxis may cost, and tells you one thing very loudly: **when to leave, so you don't miss your train.**

| My train | My day | Now |
| --- | --- | --- |
| ![The first screen](docs/screenshots/1-my-train.png) | ![The plan](docs/screenshots/2-my-day.png) | ![On the day](docs/screenshots/3-now.png) |

Track 2 (Community), Tatweer Hackathon Edition 2. Team TechNebula, GEMS Westminster School Sharjah.
This is a school project, **not an official railway app**.

## The problem

Passenger trains to Liwa began on 30 November 2026. The hard part is what comes after the train: [taxis come from about 65 km away](docs/sources.md), and no bus to the festival was confirmed when we checked on 10 December. If visitors cannot get around, we think local cafes, farms and shops lose customers.

## Who in Al Dhafra gains

Local cafes, farms, shops and drivers. The app puts local businesses in the plan first, and helps visitors call or message them before they come. We only write "Owner agreed" when an owner really has. **None has agreed yet.**

## The Visitor Board

![A visitor taps "I'm coming" and the cafe's board shows 4 people at 15:55](docs/screenshots/8-visitor-board.png)

A visitor taps **I'm coming**. The cafe's screen shows it straight away: how many people, which train, and when to expect them. When they really arrive, the cafe taps **They came**. A tap on a phone proves nothing, but "They came" is a real visit we can count.

**See it now:** run `python serve.py` and open http://localhost:8000/stage.html?demo=1. It needs no internet. The cafe in it is made up, and nothing in the demo is saved or counted. ([The cafe's screen on a busy day](docs/screenshots/9-cafe-screen.png).)

**What is sent, and only when you press Send:** the place, the day, the number of people, the expected time, the two train times, and a secret code so only your phone can change or cancel it. No name, no phone number, no location. The cafe's day ends at 4 in the morning. After that the visit is deleted, and only the day's totals stay.

**For a real cafe:** `python serve.py --new-board <place-id>` prints a secret link to its board. Visitors can only send to it when its `ownerAgreed` is true in `data/places.json`, which we only change when the owner has really said yes. The board can download its totals: `date, place, expected` (groups), `people` (in those groups) and `came` (people who came).

## Try it

Open the app with `?demo=1`, plan the day, press **Start my day**, then press play: a whole day in about 20 seconds. It presses "We've left" for you, after showing "Leave now". `?demo=1&day=long` shows a long day. The demo never touches a real trip.

## How it works

- `js/planner.js` tries every order of up to four places and keeps the best one. It must be open, have a known driving time, and get you back **30 minutes before your train**.
- Then it prefers: a meal at mealtime, local businesses, different kinds of place, less driving, more time to spare.
- `js/live.js` decides what to say on the day. It works from the clock, so it is right even after the phone has been asleep.
- Our own choices (30 minutes, 25% extra on every drive) are in `js/rules.js` and the data files. You can raise the 30 minutes but not lower it.
- All facts are in `data/`, each with its source and the date we checked it: [docs/sources.md](docs/sources.md). To add a ride, such as a new festival bus, add it to `data/rides.json`. No code changes.
- Plain HTML, CSS and JavaScript. Nothing to install, no tracking, no account, no location. Your trip stays on your phone, unless you press Send on "I'm coming". It works with no signal after the first visit.
- The Visitor Board is `js/board.js`, `js/coming.js` and `js/visits.js`. `serve.py` and `visits.py` carry real visits, using only what comes with Python.

## Run it

```
python serve.py                       then open http://localhost:8000
npm test                              needs Node 22, nothing to install
python -m unittest discover tests     tests the server
```

## What it cannot do

- **We have no test results yet.** The plan for testing is in [evidence/test-plan.md](evidence/test-plan.md).
- Our train times end on 3 January 2027. Always use the time on your ticket.
- **The plan assumes a car is waiting each time you leave.** Book rides early: taxis come from far away.
- Driving times come from a map service without traffic, and Liwa Station's position is right to about 1 km.
- Most opening hours come from map listings, not from the owners.
- It cannot warn you when the app is closed.
- **No real cafe has a Visitor Board yet**, so real visitors do not see "I'm coming". It also needs our server somewhere both phones and cafes can reach; today it runs on one computer.
- "I'm coming" is not a booking, and we cannot check that people tell the truth.
- The Arabic is a draft until a fluent speaker has read it.

An AI assistant helped us write the code and look up the facts. We choose what goes in, and we check it.

Code: [Apache 2.0](LICENSE). Fonts: Lalezar and Alexandria, [SIL Open Font License](fonts/).
