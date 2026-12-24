# Why "Liwa by Train" became Qadimoon · قادمون

**For the organisers.** Written 13 Dec 2026. We submitted Check-in 2 on 10 Dec as "Liwa by Train" ([checkin-2.md](checkin-2.md), kept as we sent it). Since then the project has a new name and a new centre. This page explains what changed, what stayed, and why.

**Updated 19 Dec 2026:** after a tester found "train windows" confusing, the gap map left the app on 14 December. Its results are in [evidence/gaps.md](../evidence/gaps.md), and businesses now see visitors by train, day and hour.

## In one paragraph

Check-in 2 described a visitor day planner, and named **"local cafes, farms, shops and drivers"** as who in Al Dhafra gains. We have now built the part that delivers that gain. The same planner and train data feed **a heads-up for Liwa's cafes** (who is coming, on which train, around what time) and **a map of the hours where a local stall would sell**. Owners also answer back: Open, Busy or Closed today, which visitors' plans use straight away. The new name, Qadimoon (قادمون, "they are coming"), says what the owner sees. The tagline: **"The train tells Liwa who is coming."**

## What changed, and what stayed

| | Check-in 2 (10 Dec): Liwa by Train | Now: Qadimoon |
| --- | --- | --- |
| Headline user | The visitor | **The owner** of a cafe, farm or shop, and **young locals** who might sell |
| Who gains | "Local cafes, farms, shops and drivers" | The same people, now with two **measurable** claims: real visits counted at a partner cafe, and dead hours checked with five locals |
| Main screen | Plan my day | A home screen with three doors: I'm visiting by train, I run a place in Liwa, Where would a stall sell? |
| Visitor planner | The product | **Kept.** It now also collects demand: each plan nudges the visitor to "Tell them you're coming" |
| Visitor Board | One extra feature | **The demand board:** "who is coming today", grouped by train, "They came" with the time of arrival, and Open / Busy / Closed today for visitors |
| New | | **The gap map:** the planner run over every train pair and day, to find the hours when visitors are free but nothing suitable is open or near |
| Claims | One: the planner test | Three. The planner test is kept unchanged, and two new ones were added before any testing: [evidence/test-plan.md](../evidence/test-plan.md) |

**Not changed:** the facts and their sources ([sources.md](sources.md)), the train data, the privacy rules (no accounts, no names, no phone numbers, no location), and the planner test with its 20-minute rule (commits `7c0ea27` and `2413113`).

## Why: the brief asks who gains

The Track 2 brief asks how "the people of Al Dhafra" can turn visits into lasting opportunity, and says a strong entry shows "who in Al Dhafra gains, what they gain, and proof that it works". The planner answered that question for visitors. Qadimoon answers it for the owners and young locals the brief is about, and sets out how to measure it.

## Why: what is unique about it

The train is the one thing in Al Dhafra that makes visitor demand predictable: every visitor arrives at a known time and must leave at a known time. Qadimoon turns that timetable into a signal that owners can act on.

## How each group is measured

- **Owners:** claim 1 counts how many "I'm coming" taps become real visits at a partner cafe, and how close to the predicted time they arrive.
- **Young locals and would-be sellers:** claim 2 asks five locals, before they see the map, where and when a visitor finds nothing open, and checks that against the gap map.
- **Visitors:** claim 3, the planner test from Check-in 2, is unchanged.

## What we count, and what we don't

- The gap map counts **train windows** (a train in and a train home), because no passenger numbers are published.
- The festival timetable runs until **3 January 2027**. From 4 January there is one train each way a day, and the live site picks it up by itself.
- A business appears on the board only once its owner agrees.
