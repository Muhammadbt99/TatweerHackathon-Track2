# Why "Liwa by Train" became Qadimoon · قادمون

**For the organisers.** Written 13 Dec 2026. We submitted Check-in 2 on 10 Dec as "Liwa by Train" ([checkin-2.md](checkin-2.md), kept as we sent it). Since then we have changed the name and the centre of the project. This page says what changed, what did not, and why.

## In one paragraph

Check-in 2 described a visitor day planner, and named **"local cafes, farms, shops and drivers"** as who in Al Dhafra gains. The planner could not show that gain. It could only show that visitors plan better. So we turned the project around: the same planner and train data now feed **a heads-up for Liwa's cafes** (who is coming, on which train, around what time) and **a map of the hours where a local stall would sell**. The new name, Qadimoon (قادمون, "they are coming"), says what the owner sees. The new tagline: **"The train tells Liwa who is coming."**

## What changed, and what did not

| | Check-in 2 (10 Dec): Liwa by Train | Now: Qadimoon |
| --- | --- | --- |
| Headline user | The visitor | **The owner** of a cafe, farm or shop, and **young locals** who might sell |
| Who gains | "Local cafes, farms, shops and drivers" (named, not measured) | The same people. Two parts are now **measured**: real visits counted at one partner cafe, and dead hours checked with five locals |
| Main screen | Plan my day | A home screen with three doors: I’m visiting by train, I run a place in Liwa, Where would a stall sell? |
| Visitor planner | The product | **Kept.** It is now how demand is collected: each plan nudges the visitor to "Tell them you're coming" |
| Visitor Board | One extra feature | **The demand board:** "who is coming today", grouped by train, plus "They came" with the time of arrival |
| New | | **The gap map:** the planner run over every train pair and day, to find hours when visitors are free but nothing suitable is open or near |
| Claims | One: the planner test | Three. The planner test is kept unchanged. Two new ones were added before any testing: [evidence/test-plan.md](../evidence/test-plan.md) |

**Not changed:** the facts and their sources ([sources.md](sources.md)), the train data, the privacy rules (no accounts, no names, no phone numbers, no location), and the planner test with its 20-minute rule (commits `7c0ea27` and `2413113`).

## Why: the brief asks who gains

The Track 2 brief asks how "the people of Al Dhafra" can turn visits into lasting opportunity, and a strong entry shows "who in Al Dhafra gains, what they gain, and proof that it works". Liwa by Train answered for visitors. For businesses, our own README had to say "we don't yet" know. The pivot moves the proof to the people the brief is about.

## Why: the rival field

Our research read the other Track 2 entries more than once: for our README on 12 and 13 Dec, then again for `idea-candidates.md` on 13 Dec, including a critic's check. The counts differ because each pass read a different number of repos, so we name where each comes from.

- **The field is crowded with marketplaces and AI guides.** [research/idea-candidates.md](../research/idea-candidates.md) sorted 93 Track 2 rival repos (about 87 distinct projects): 38 producer marketplaces, QR reorder or AI seller apps, and 17 AI guides, trip planners or maps.
- **No rival plans around the train.** Our README's note 1 says we read 22 of 94 Track 2 repos on 12 and 13 Dec and found none built around a train home. The critic in `idea-candidates.md` read 100 rival READMEs and says this still **held**.
- **Two overlaps, and we say so.** The critic found that the demand board overlaps **dhafra-harvest**, which also turns interest into a forecast. Only the train timing is new. The gap map overlaps **Ask Liwa's Opportunity Board**. Ask Liwa's comes from questions and needs Gemini. Ours is computed from the timetable and needs no users.
- **No results yet.** `idea-candidates.md` says none of the about 30 rival READMEs read there had real results yet. Neither do we. Our claims are written down before testing, so a result either way will be public.

## The critic's scores (our own estimates)

An independent critic, one of our own AI research passes, scored the candidates against the official rubric, out of 75. **These are our own guesses, not judges' scores.**

| Idea | Out of 75 (our estimate) |
| --- | --- |
| Demand board plus gap map (this pivot) | 59 |
| Fair Price Tag | 59 (the pivot wins the tiebreak on Impact) |
| Demand board alone | 56 |
| Gap map alone | 55 |
| Liwa by Train as it was | 54 |

The critic's warning, which we keep in view: **if no real cafe signs up, there are no real taps, and it reads as a visitor app again.** That is why signing one real cafe is first on [humans-todo.md](humans-todo.md).

## Check-in 2 already named these people

We did not change who we are helping. Check-in 2's box "Who in Al Dhafra gains" said: local cafes, farms, shops and drivers, with a business only called a partner if its owner agrees. Its tests included "ask Al Dhafra businesses if they want to be included. We aim for at least one yes." The build now measures that directly:

- **Owners:** claim 1 counts how many "I'm coming" taps become real visits at a partner cafe, and how close to the predicted time they arrive.
- **Young locals and would-be sellers:** claim 2 asks five locals, before they see the map, where and when a visitor finds nothing open, and checks that against the gap map's top 3.
- **Visitors:** claim 3, the planner test from Check-in 2, is unchanged.

## What we are not claiming

- We have **no passenger counts**. The gap map counts **train windows** (a train in and a train home), not people.
- The timetable is published only until **3 January 2027**.
- **No owner has agreed yet.** The board needs a hosted server and an owner who says yes.
- **Farms and drivers are not measured.** Check-in 2 named them, and they are still on the board and in plans, but no claim tests what they gain. Claim 1 measures one partner cafe.
- The Arabic is a draft until a fluent speaker reviews it.
