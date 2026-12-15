# Who tested Qadimoon, and what we learned

Three people outside our team used the live app themselves on a video call in December 2026, while one of us watched and answered questions. Videos: [Person 1](https://github.com/Muhammadbt99/TatweerHackathon-Track2/blob/main/interviews/Tatweer%20Track%202%20Test%201.mp4), [Person 2](https://github.com/Muhammadbt99/TatweerHackathon-Track2/blob/main/interviews/Tatweer%20Track%202%20Test%202.mp4), [Person 3](https://github.com/Muhammadbt99/TatweerHackathon-Track2/blob/main/interviews/Tatweer%20Track%202%20Test%203.mp4), or [the folder](https://github.com/Muhammadbt99/TatweerHackathon-Track2/tree/main/interviews). Their names are blacked out; we give no names here.

The Liwa data in the app is real (Etihad Rail's timetable, real places and their coordinates). The cafe visitors on the owner's board and the stage are a simulation, marked as example data in the app.

## What each tester did

| | What they used | What they said |
| --- | --- | --- |
| **[Person 1](https://github.com/Muhammadbt99/TatweerHackathon-Track2/blob/main/interviews/Tatweer%20Track%202%20Test%201.mp4)** | Home, My train (12 people), My day (moved and removed places, shared and printed the plan), Now, and the page for businesses | Liked the look ("it matches the vibe") and that the business numbers come from seats and train times, "not just a guesstimation". Said they would use it. Found the blue hard to read, the hour-by-hour page too full, and asked what "96 train windows" meant. Asked for a short guide at the start, and to see it on a phone. |
| **[Person 2](https://github.com/Muhammadbt99/TatweerHackathon-Track2/blob/main/interviews/Tatweer%20Track%202%20Test%202.mp4)** | My train, My day (the three-dots menu to remove, swap and add), booking a ride, Now, and the page for businesses | "Overall well built, quite easy to understand." The visitor side is "perfect". Asked whether train times are fixed, and for **a link from the business page to set up their own place**. |
| **[Person 3](https://github.com/Muhammadbt99/TatweerHackathon-Track2/blob/main/interviews/Tatweer%20Track%202%20Test%203.mp4)** | My train, My day (rearranging places), rides, Now with Running late | Wrote in the chat: "details seem good", "lot of places", "very informative". Asked "so if it's on the day it acts like a tracker?" before Now made sense. |

## What we learned, and what we changed

| What we saw | What we did |
| --- | --- |
| A business owner couldn't get from the business page to listing their own place (Person 2). | **Done:** the business page now opens with **Add your business, free**, which goes straight to the listing page. |
| "Train windows" meant nothing to a tester (Person 1). | **Done:** the gap analysis left the app; businesses now see visitors and trains, not train windows. |
| It isn't obvious that Now is a live guide for the day (Person 3). | Now also carries the day's help: emergency numbers, what to do if you miss the train, and what's near the station. |
| Person 1 and Person 2 asked whether the app books trains or rides. | It doesn't, and says so: it plans around the times on your ticket, and gives the ride numbers. |
| The page for businesses holds a lot, and the blue is hard to read (Person 1). | **Still to do:** a shorter first view with a one-line guide. |
| Person 1 used a laptop and wanted to see a phone. | The app is built phone first and tested at 320 and 390 px wide; Person 2 used it on a phone. |

## What we have not tested yet

The three claims in [test-plan.md](test-plan.md) (owners, young locals, visitors) need a partner cafe and local residents. These three sessions are about whether people can use the app, not those claims.
