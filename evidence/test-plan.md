# Test plan: do people get back in time?

**We wrote this on 10 December 2026, before testing anybody. No results yet.**

**Changed on 13 December 2026, still before testing anybody:** the time to be back at the station went from 15 to **20 minutes** before the train (so back by **19:00**, not 19:05). Etihad Rail's Passenger Charter asks people to arrive 20 minutes early ([`er-charter` in docs/sources.md](../docs/sources.md)), so 15 minutes was below the railway's own advice. We will not change the rules again once testing starts.

## Our claim

People who plan with Liwa by Train are more likely to make a day plan that gets them back before their train than people who plan on their own.

## The task (the same for everybody)

> You are taking the train to Liwa with one friend on a Saturday. Your train arrives at **15:30**. Your train home leaves at **19:20**. Plan your visit: where you will go, and when you will leave each place. You must be back at Liwa Station **at least 20 minutes before your train**. You have 10 minutes.

## Who

- Ten people who have not seen the app: five plan **on their own** with any apps they like, five plan **with our app**.
- **Random:** write "own" on five cards and "app" on five, shuffle, and take the top card for each new person.
- Nobody helps them. The observer uses [observer-sheet.md](observer-sheet.md).
- If we cannot find ten, we test fewer and say how many. **Two people is the least we need for Milestone 3**, and two people cannot prove the claim.

## How we mark a plan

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

## Fair warnings

- Our app was built to get people back early, so this test suits it. That is why both groups are told the 20-minute rule.
- A pretend trip is not a real trip.
- Ten people is a small test. It can show us something, but it is not proof.
- **It does not show that local businesses earn more.** We would need businesses to tell us that.
- The Visitor Board can count people who really came, but only once an owner agrees to use it. Visits in the demo never count.

## Looking after people

- No names. Each person gets a code: P01, P02...
- Anyone under 18 needs a parent's OK first.
- People can stop at any time.
