# Who tested Qadimoon, and what we learned

Three people outside our team tried the live app on video calls in December 2026. Person 2 used it on their own phone; with Persons 1 and 3, one of us shared the screen and went through it with them while they asked questions and commented. Videos: [Person 1](https://drive.google.com/file/d/1GMhi_HZ-eBowJXQWhMO3KryxM6nlFSWZ/view), [Person 2](https://drive.google.com/file/d/1iN7pO7ICd-M98JHNNGNzTothCe47dMjU/view), [Person 3](https://drive.google.com/file/d/1TWdL83GCb41xwo1lR6dBn0Nsurzx8cff/view), or [the folder](https://drive.google.com/drive/folders/1zVIekfqEyTkED-IAV1v7v1vdFw98WhuQ?usp=sharing). Their names are blacked out; we give no names here.

The Liwa data in the app is real (Etihad Rail's timetable, real places and their coordinates). The cafe and its visitors on the example board and the stage are made up, and the board says so under the cafe's name.

## What each tester did

| | What they used | What they said |
| --- | --- | --- |
| **[Person 1](https://drive.google.com/file/d/1GMhi_HZ-eBowJXQWhMO3KryxM6nlFSWZ/view)** | Home, My train (12 people), My day (moved and removed places, shared and printed the plan), Now, and the page for businesses | Liked the look ("it matches the vibe") and that the business numbers come from seats and train times, "not just a guesstimation". Said they would use it. Found the blue hard to read, the hour-by-hour page too full, and asked what "96 train windows" meant. Asked for a short guide at the start, and to see it on a phone. |
| **[Person 2](https://drive.google.com/file/d/1iN7pO7ICd-M98JHNNGNzTothCe47dMjU/view)** | My train, My day (the three-dots menu to remove, swap and add), rides, Now, and the page for businesses | "Overall well built, quite easy to understand." The visitor side is "perfect". Asked whether train times are fixed, and for **a link from the business page to set up their own place**. |
| **[Person 3](https://drive.google.com/file/d/1TWdL83GCb41xwo1lR6dBn0Nsurzx8cff/view)** | My train, My day (rearranging places), rides, Now with Running late | Wrote in the chat: "details seem good", "lot of places", "very informative". Asked "so if it's on the day it acts like a tracker?" before Now made sense. Suggested direct links to book taxis. |

## What we learned, and what we changed

| What we saw | What we did |
| --- | --- |
| A business owner couldn't get from the business page to listing their own place (Person 2). | **Done:** the business page now opens with **Add your business, free**, which goes straight to the listing page. |
| "Train windows" meant nothing to a tester (Person 1). | **Done:** the gap analysis left the app; businesses now see visitors and trains, not train windows. |
| It wasn't obvious to Person 3 that Now is a live guide for the day (they asked if it "acts like a tracker"). | Now also carries the day's help: emergency numbers, what to do if you miss the train, and what's near the station. |
| Person 1 and Person 2 asked whether the app books trains or rides. | It doesn't. It plans around the times on your ticket and gives the ride numbers. **Done:** Home now says "Free. It plans around the train you already booked. It doesn’t sell tickets or book rides." |
| The page for businesses holds a lot, and the blue is hard to read (Person 1). | It now says at the bottom that the numbers are estimates and what they come from. |
| Person 1 used a laptop and wanted to see a phone. | The app is built phone first and tested at 320 and 390 px wide; Person 2 used it on a phone. |

## Since these sessions

- **A local business is working with us:** La Familia Farm in Liwa agreed to be listed on 18 December 2026, and confirmed in writing on 19 December that it is working with us ([partnership-la-familia-farm.md](partnership-la-familia-farm.md)).
- **A survey,** run partly in Al Dhafra by a volunteer: of 50 people, 28 said they would use the app, 16 said maybe and 6 said no. Everyone asked after the app was running went through it first, then answered. The answers were voice-recorded and then transcribed and summarised with AI. 15 of them are dated 5 to 9 December. The people asked then saw an early version of the app that we had on our own computers and had not yet pushed to GitHub, so the code history here starts later, on 10 December. All 50 answers: [survey.csv](survey.csv). The form: [survey.md](survey.md).

## What these sessions show

That people can use the app, and what confused them. Whether it brings visitors to a cafe is what the [pilot](../docs/pilot.md) measures, using the claims in [test-plan.md](test-plan.md).
