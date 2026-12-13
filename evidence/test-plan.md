# Test plan: three claims, written before testing

**Claims 1 and 2 were added on 13 December 2026, before any testing of them.** No tap, visit or interview had happened. The project is now called Qadimoon (`docs/pivot.md` says why).

**Claim 3 is the planner test we wrote on 10 December 2026**, before testing anybody (commit `7c0ea27`). Its one change, 15 to 20 minutes, was also made before testing (commit `2413113`). Its text below is unchanged, apart from its headings moving down one level. It still uses the planner's old name, Liwa by Train.

**No results yet for any claim.** We will not change these rules once testing starts. If a claim fails, we publish that too.

| | The claim | It fails if |
| --- | --- | --- |
| **1** | At least 40% of "I'm coming" taps become a "They came" at the partner cafe, and at least 70% of those arrive within ±20 minutes of the predicted time. | Fewer than 40% of taps become "They came", **or** fewer than 70% of those visits arrive within 20 minutes of the predicted time. |
| **2** | At least 3 of 5 local owners or residents confirm, without being prompted, at least 2 of the gap map's top 3 "dead hours". | Fewer than 3 of the 5 people name, without a prompt, at least 2 of the top 3 dead hours. |
| **3** | People who plan with Liwa by Train are more likely to make a day plan that gets them back before their train than people who plan on their own. | The app group does not pass more often than the "own" group (rules below). |

## Claim 1: do "I'm coming" taps turn into real visits, on time?

**Where and when.** At one partner cafe whose owner said yes (a row with `said_yes` = `yes` in [contact-log.csv](contact-log.csv)), on its board on the hosted server. We count every real train day from the first day its board is live until **3 January 2027**, the last day of the published timetable. A report before then is labelled "interim" and gives its dates.

**What counts.**
- **A tap** is one "I'm coming" sent from a visitor's phone to that cafe's board. One tap is one visit, whatever the number of people in it.
- **A tap that was later cancelled still counts**, as a tap that did not come.
- **Taps from the stage or the audience QR at a demo never count.** The server marks them as stage visits.
- **Team members and their families do not send taps** to the partner cafe.
- **"They came"** means the cafe tapped **They came** for that visit and did not undo it. The server writes down the time of that tap (`cameAt`).
- **The predicted time** is the arrival time the board showed for that visit. If the visitor sent a new time, it is the last one sent before the cafe tapped They came.
- **On time** means `cameAt` is no more than 20 minutes before or after the predicted time.

**The two numbers.**
1. "They came" visits ÷ all taps. The claim needs **at least 40%**.
2. On-time visits ÷ "They came" visits. The claim needs **at least 70%**.

**It passes only if both hold. It fails if either one does not.**

**Too few to judge.** If there are fewer than **10 taps** by 3 January, we say "too few taps to judge" and do not call it a pass. If no owner says yes, claim 1 is **not tested**, and we say so.

**Fair warnings.**
- "They came" depends on the cafe remembering to tap. A busy cafe may forget, which makes our number lower. We do not adjust for it.
- One cafe is one cafe. It can show us something, but it is not proof for every business in Liwa.
- The board keeps no names or phone numbers, so we cannot check who a visitor was. We count taps and visits, not people.

## Claim 2: do locals recognise the gap map's dead hours?

**What a dead hour is.** An hour when train visitors are in Liwa with free time, but nothing suitable is open or near. `npm run gaps` finds them by running the planner over every train pair and day, and writes them to `evidence/gaps.md`.

**Freeze the list first.** Before the first conversation, commit `evidence/gaps.md`. The **top 3 dead hours** are its first three rows. Write that commit's hash at the top of the log. Do not re-run or change the list during the check.

**Who.** Five adults who run a business in Liwa or live there. Not team members, and not their families. Codes only, no names. Only the first five, in time order, count. We log any others too.

**Ask before you show.** Do not show the app or the map first. Read out the same open question to everyone:

> On a day when the train brings visitors to Liwa, at what times, and in which areas, would a visitor find nothing open nearby to eat, drink or buy?

- Write the answer down word for word.
- Do not give hints, or name any place or time. "Anything else?" is the only follow-up allowed.
- Only after that, you may show the map and write down what they say. **That second part never counts toward the claim.**

**Marking.** A second team member, who did not hear the conversation, reads each written answer next to the frozen top 3. An answer confirms a dead hour if it names the same area (the place or area named in `evidence/gaps.md`) **and** a time that overlaps its hours.

**It passes if** at least 3 of the 5 people each confirm at least 2 of the top 3. **It fails if** fewer than 3 do. If we talk to fewer than five people, we say how many and do not call it a pass.

**Where it goes.** One row per person in `evidence/gap-check.csv`, with the summary in `evidence/gap-check.md`.

**Fair warnings.**
- Five people is a small check. It can show the map is not nonsense, but not that a stall would earn money.
- People who live in Liwa may not travel by train, so they may not know the station's hours well.
- The marker has to judge what "the same area" means. That is why a second person marks, from the written words.

## Claim 3: do people get back in time?

**Changed on 13 December 2026, still before testing anybody:** the time to be back at the station went from 15 to **20 minutes** before the train (so back by **19:00**, not 19:05). Etihad Rail's Passenger Charter asks people to arrive 20 minutes early ([`er-charter` in docs/sources.md](../docs/sources.md)), so 15 minutes was below the railway's own advice. We will not change the rules again once testing starts.

### Our claim

People who plan with Liwa by Train are more likely to make a day plan that gets them back before their train than people who plan on their own.

### The task (the same for everybody)

> You are taking the train to Liwa with one friend on a Saturday. Your train arrives at **15:30**. Your train home leaves at **19:20**. Plan your visit: where you will go, and when you will leave each place. You must be back at Liwa Station **at least 20 minutes before your train**. You have 10 minutes.

### Who

- Ten people who have not seen the app: five plan **on their own** with any apps they like, five plan **with our app**.
- **Random:** write "own" on five cards and "app" on five, shuffle, and take the top card for each new person.
- Nobody helps them. The observer uses [observer-sheet.md](observer-sheet.md).
- If we cannot find ten, we test fewer and say how many. **Two people is the least we need for Milestone 3**, and two people cannot prove the claim.

### How we mark a plan

We do not mark with our own app's numbers. One person marks every plan **without knowing which group it came from**, using Google Maps on the day of the test:

1. Start at 15:30. Add 15 minutes to leave the station.
2. For each drive, use the Google Maps time set to "depart at" that moment. Add 5 minutes to find the car.
3. Use the time the person said they would stay. If they did not say, use 30 minutes.
4. A place counts as open if Google Maps shows it open. Places with no hours count as open.

**A plan passes only if all three are true:**
- it visits at least one place outside the station,
- it is back at the station by **19:00**,
- every place is open when they get there.

We count passes in each group, and write down every plan, including the ones that fail.

### Fair warnings

- Our app was built to get people back early, so this test suits it. That is why both groups are told the 20-minute rule.
- A pretend trip is not a real trip.
- Ten people is a small test. It can show us something, but it is not proof.
- **It does not show that local businesses earn more.** We would need businesses to tell us that.
- The Visitor Board can count people who really came, but only once an owner agrees to use it. Visits in the demo never count.

## Looking after people

- No names. Each person gets a code: P01, P02...
- Anyone under 18 needs a parent's OK first.
- People can stop at any time.
- Claim 1 stores no names, phone numbers or locations at all: the board only knows the place, the day, the number of people and the times.
- Claim 2 talks only to adults, and only about their business or their town, never about other people.
