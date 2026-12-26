# For the judges: Qadimoon · قادمون

Everything you need to check our work, on one page. The story is in the [README](README.md).

**What it is:** a free phone app that helps people coming to Liwa, and the people who welcome them, get ready for each other. It works for visitors by car, bus, taxi, tour or train.

**The rubric, and where each part is proved**

| Criterion | What we built | Check it |
| --- | --- | --- |
| **Problem and fit** (15) | **The train knew. The cafe didn't.** Six of eight trains to Liwa were fully booked days before, and we found nothing that told a Liwa cafe how many people were coming. Visitors don't know what's open, or how they'll get around. | [Who says so](docs/problem.md) |
| **Working product** (25) | A live app in English and Arabic: a tap on a visitor's phone shows on a cafe's board within seconds. | [The stage](https://track2.technebula.org/stage.html?demo=1) (example cafe) |
| **Evidence and progress since 19 December** (20) | 10 people outside our team have tested the app on recorded video calls with us, and we built seven of their ideas the same day they asked. In our survey of 10 people who have been to Liwa, [all 10 said it would have helped](evidence/testing.md#10-people-who-have-been-to-liwa). Since then, Sables Cafe in Liwa has joined the app, and Al Dhafra Honey has confirmed in writing that it is working with us. | [What they said, and what we changed](evidence/testing.md) |
| **Feasibility and impact** (15) | It costs AED 0 to run on a server we already own, and one volunteer can keep it going. | [Costs, risks and plans](docs/feasibility.md) |
| **Novelty** | One tap tells a cafe who is coming before they arrive, by road or by train. | [How it compares](docs/what-exists.md) |
| **Partnership** | La Familia Farm in Liwa and Al Dhafra Honey in Al Sila' each confirmed in writing that they are working with us on Qadimoon. Sables Cafe in Liwa agreed in writing to be listed: “we’re proud to be part of your inspiring project”. | [Sables Cafe’s message](evidence/sables-cafe.md) · [The farm’s emails](evidence/partnership-la-familia-farm.md) · [Al Dhafra Honey’s message](evidence/al-dhafra-honey.md) · [Screenshots](#6-partnership-and-users) |

| You want to | Go to |
| --- | --- |
| See it work | [1. The working MVP](#1-the-working-mvp) |
| See how the data flows | [2. How it works](#2-how-it-works) |
| Run it and read the code | [3. Technical notes](#3-technical-notes) |
| Find what is new | [4. Novelty](#4-novelty) |
| Know what is real and what is an example | [5. What is real](#5-what-is-real) |
| See who we worked with and who tried it | [6. Partnership and users](#6-partnership-and-users) |
| See what we added since Milestone 3 | [7. Changes since Milestone 3](#7-changes-since-milestone-3) |

## 1. The working MVP

Nothing to install, and no account. It works on a phone or a computer, in English and Arabic.

| Time | Open | What you will see |
| --- | --- | --- |
| 1 min | [Try every side](https://track2.technebula.org/try.html) | One tap each for the visitor, cafe, owner and host |
| 2 min | [The stage](https://track2.technebula.org/stage.html?demo=1) | A phone beside a cafe's board. On the phone tap **Plan my day**, **I'm coming**, then **Send**. The board counts them in. Then tap **Tell them we’re ready**, **Skip to 15:55** and **They came**: both sides update. |
| 2 min | [The demo](https://track2.technebula.org/demo/) | The whole story, playing by itself |
| 1 min | [The real app](https://track2.technebula.org/) | Tap **I’m coming to Liwa**, then **Train** or **Car**, pick your two times, then **Plan my day** |

**Try it offline:** open the app once, switch the phone to flight mode, and open it again. It still plans your day.

**Hardware:** we built none. Qadimoon is software, and runs on the phone people already have. Here it is working:

<img src="docs/readme/screens.png" width="100%" alt="Four real screens: plan the day, tap I'm coming, the cafe sees how many are coming and when, and a countdown to leave on time.">

**Videos:** [people outside our team trying it](https://drive.google.com/drive/folders/1zVIekfqEyTkED-IAV1v7v1vdFw98WhuQ?usp=sharing) · [pitch video from 19 December, 69 seconds](docs/pitch/qadimoon-video-en.mp4) · [بالعربية](docs/pitch/qadimoon-video-ar.mp4) · [the video and slides as text](docs/pitch-text.md)

## 2. How it works

```mermaid
flowchart TB
  feed["Etihad Rail timetable feed"] -->|"read once a day"| data
  facts["Places, opening hours, fares, drive times"] -->|"each with a source"| data
  data["data/*.json"] --> app

  subgraph phone ["Visitor's phone, works offline"]
    app["Planner<br>js/planner.js"] --> day["My day, then Now<br>countdown to going home"]
  end

  day -->|"I'm coming: people and times"| server

  subgraph small ["One small server"]
    server["serve.py + visits.py"] --- db[("SQLite file")]
  end

  server -->|"who is coming, and when"| board["Cafe's board"]
  board -->|"Open, Busy or Closed today"| server
```

1. **The plan is made on the phone.** The planner takes your two times, by road or by train, and finds open places that fit. By train, it ends 30 minutes before the train home. No server is needed for this part.
2. **The visitor chooses to tell someone.** "I'm coming" sends the cafe, the date, how many people, when they should arrive and, by train, which two trains. It sends no name, phone number or location.
3. **The cafe sees it within seconds.** Its board asks the server for news every second and a half.
4. **Visits don't stay.** A cafe's day ends at 4 am. Then its visits are deleted and only the totals are kept. Reviews and plan feedback stay too, with no name.

## 3. Technical notes

### Run it

Needs Python 3 and nothing else. No install, no build and no keys.

```bash
git clone https://github.com/Muhammadbt99/TatweerHackathon-Track2.git
cd TatweerHackathon-Track2
python3 serve.py
```

On Windows, type `python` instead of `python3`. Then open:

- <http://localhost:8000> for the app
- <http://localhost:8000/stage.html?demo=1> for the phone and the cafe's board side by side

### Run the tests

More than 600 automatic tests. The first command needs Node 22, and neither needs an install.

```bash
npm test
python3 -m unittest discover tests
```

GitHub runs them on every push: [see the results](https://github.com/Muhammadbt99/TatweerHackathon-Track2/actions/workflows/tests.yml).

### Where things are

| Part | File | What it does |
| --- | --- | --- |
| Planner | [js/planner.js](js/planner.js) | Chooses and orders places that are open, reachable, and leave time for the train |
| Our rules | [js/rules.js](js/rules.js) | Every number we chose ourselves, in one place |
| On the day | [js/live.js](js/live.js) | What to do next, and what changes when you run late |
| Cafe's board | [js/visits.js](js/visits.js), [visits.py](visits.py) | Groups visitors by train, or by the time they arrive by road. The server checks everything again. |
| Server | [serve.py](serve.py) | Python's standard library and SQLite |
| Works offline | [sw.js](sw.js) | Keeps the app on the phone after the first visit |
| Train times | [scripts/refresh-trains.js](scripts/refresh-trains.js) | Reads Etihad Rail's feed each day. If it can't be read, the last good times stay. |
| Facts | [data/](data/) | Stations, places, fares and rides, with [their sources](docs/sources.md) |

**How we built it:** plain HTML, CSS, JavaScript and Python, in small steps you can follow in the [commit history](https://github.com/Muhammadbt99/TatweerHackathon-Track2/commits/main). AI (Anthropic's Claude) wrote most of the code. We chose the problem, decided what the app does, tested it with people and wrote to businesses.

## 4. Novelty

**Know before they arrive.** Popular-times tools look at past visits. Here, visitors say they are coming, so a cafe can get ready. [How it compares with what exists](docs/what-exists.md).

| What is new here | See it | In the code |
| --- | --- | --- |
| A cafe sees its visitors **before they arrive**, by train or by road | [The stage](https://track2.technebula.org/stage.html?demo=1) | `trainsToday` in [js/visits.js](js/visits.js) |
| The day is planned **backwards from the time you go home** | [The app](https://track2.technebula.org/) | `mustBeBack` and `choosePlans` in [js/planner.js](js/planner.js) |
| The cafe's board scores itself: how many taps became visits, and how many came on time | Last panel of [the board](https://track2.technebula.org/board.html?demo=1) (example numbers) | [js/score.js](js/score.js) |
| A door poster that tells any customer when to leave for their train | [Make a poster](https://track2.technebula.org/door.html) | [js/door-page.js](js/door-page.js) |

**After 3 January** Etihad Rail's timetable has one train each way a day. It reaches Liwa at 16:03, and the train home leaves at 19:35. Our high estimate falls from about 1,550 visitors on 26 December to about 220 to 270 on a January weekday. The app already plans with the new trains, and a cafe then needs one look at its board a day. [The plan from 4 January](docs/feasibility.md#6-after-the-festival-from-4-january).

## 5. What is real

**In the app, example data always says so.** It shows in the demo, on the stage, and as sample menus on the food page.

| Part | Status |
| --- | --- |
| Train times | **Live.** Read each day from Etihad Rail's own timetable feed |
| Places, opening hours, fares | **Real,** collected from public sources, each with a date |
| Day planner, countdown, offline use | **Live** |
| "I'm coming", cafe's board | **Live and working.** The cafe and the numbers you see in the demo are **examples** |
| La Familia Farm's listing | **Real,** with the farm's written permission. Shown as "Coming soon" |
| Sables Cafe Liwa's listing | **Real,** the cafe agreed on Instagram on 24 December ([its message](evidence/sables-cafe.md)) |
| Al Dhafra Honey's listing | **Real,** the shop sent us its words, photos and prices ([its message](evidence/al-dhafra-honey.md)) |
| Sample menus and their photos on the food page | **Examples,** each business marked "Example: made up" |
| Drive times | **Calculated** from road maps, plus 25% to be safe |
| Taxi prices | **Our estimate,** from Abu Dhabi's published fares. The top of the range adds booking and slow traffic |
| Number of visitors expected | **Our estimate,** from published ticket sales. It is a high one, because nobody publishes how many people get off at Liwa |
| [Live numbers](https://track2.technebula.org/numbers.html) | **Real counts** from the app. “I'm coming” taps show once three cafes use it, so nobody can work out one cafe's numbers |
| AI: questions about Liwa, and sorting what visitors type | **Built, but switched off.** It needs a paid key, and we keep the app free to run. Without it, the phone matches typed words to the closest buttons |

## 6. Partnership and users

Three Al Dhafra businesses said yes in writing: La Familia Farm and Al Dhafra Honey say they are working with us, and Sables Cafe agreed to be listed.

**La Familia Farm, an egg farm in Liwa, confirmed in writing that it is working with us** on 19 December 2026:

> "We are happy to confirm that we are working with Team TechNebula on Qadimoon and that La Familia Farm is listed in the app for informational purposes. You have our permission to share this confirmation publicly."
>
> Al Anood Al Mansoori, Manager, La Familia Farm

It first agreed on 18 December, with two conditions. The [listing](https://track2.technebula.org/food.html) follows both: it says egg sales are paused, and that the farm takes no visitors.

**The farm's manager confirmed we are working together** (19 December, 9:59 PM)

<img src="evidence/la-familia-farm-email-3.png" width="600" alt="La Familia Farm's email in Gmail, 9:59 PM on 19 December: we are happy to confirm that we are working with Team TechNebula on Qadimoon and that La Familia Farm is listed in the app for informational purposes. Signed Al Anood Al Mansoori, Manager.">

**The farm said yes** (18 December, 1:29 PM)

<img src="evidence/la-familia-farm-email-1.png" width="600" alt="La Familia Farm's email in Gmail, Friday 18 December, 1:29 PM: we would be happy for you to include La Familia Farm in your app. Egg sales are paused and the farm is not open to public visits.">

**It approved the listing** (18 December, 1:54 PM)

<img src="evidence/la-familia-farm-email-2.png" width="600" alt="La Familia Farm's email in Gmail, Friday 18 December, 1:54 PM: we are happy to confirm our approval of the listing and give you permission to include our correspondence in your hackathon submission.">

[The emails, word for word](evidence/partnership-la-familia-farm.md).

**Al Dhafra Honey confirmed it is working with us** (25 December, 3:18 PM, on WhatsApp): "Yes, we're working with Team TechNebula on Qadimoon". [The message and its screenshot](evidence/al-dhafra-honey.md). It also told us by email what would help: "Understanding visitor demand would also help local businesses better prepare their products and services." [Its email](evidence/al-dhafra-honey.md#what-is-hard-for-them-their-email).

<img src="evidence/al-dhafra-honey-whatsapp.png" width="400" alt="WhatsApp chat with dhafrahoney, a business account. 3:18 PM: Yes, we're working with Team TechNebula on Qadimoon.">

<sub>For privacy, our own messages are blocked out of this picture. What we asked for is on [the message's page](evidence/al-dhafra-honey.md).</sub>

**Sables Cafe in Liwa said yes** (24 December, 9:03 PM, on Instagram): "It’s an honor, and we’re proud to be part of your inspiring project". It agreed to be listed; it doesn't use the screen that shows who is coming. [The whole message](evidence/sables-cafe.md).

<img src="evidence/sables-cafe-instagram.png" width="600" alt="Instagram message from sables.cafe, Thursday 9:03 PM: it’s an honor, and we’re proud to be part of your inspiring project. Happy to start by listing our Liwa branch.">

**Savage Club UAE, who camp in Liwa, told us what is hard** (25 December, by email): "finding up-to-date information about essentials near Liwa, such as fresh meat for camping, fuel stations, opening hours and facilities for larger groups". This is feedback, not a partnership. [What we did about it](#changes-after-people-talked-to-us).

**Ten people outside our team have tested the app on recorded video calls with us,** and at least six of them have been to Liwa. Of the first three, one used their own phone; with the other two, one of us shared the screen. We changed it because of what they said. For example, one couldn't find how to add their own business, so the business page now opens with that button. [What they said and what we changed](evidence/testing.md).

## 7. Changes since Milestone 3

### Changes after people talked to us

| Someone told us | Before | Now |
| --- | --- | --- |
| A tester: too crowded, and it repeats itself | Long home, food and cafe screens | Three shorter screens, the same day. [What they said](evidence/testing.md) |
| A tester couldn't find how to add their business | The button was hard to find | [The business page](https://track2.technebula.org/business.html) opens with it |
| A tester: use Google Maps when adding a business | Exact map numbers | [Paste the place's Google Maps link](https://track2.technebula.org/mine.html) |
| A tester: a calendar for the train dates | A long list of dates | A tap on the day opens a calendar |
| A tester: add cafe reviews | None | A guest says how it was in two taps, with no name |
| Savage Club UAE: fuel and fresh meat are hard to find out about near Liwa | Fuel only in the day plan and on Now. No shops, no butcher | [Shops, butchers to call and fuel on one list](https://track2.technebula.org/food.html?station=liwa#stock), and [the words to ask for a big group](https://track2.technebula.org/car.html#people=20) |

<details>
<summary><b>Everything new since 19 December</b></summary>

| New | Why it matters | See it |
| --- | --- | --- |
| **Two doors** | Home asks one thing: are you coming, or are people coming to you? | [Open](https://track2.technebula.org/) |
| **Any way you come** | Plan a day by car, bus, taxi, tour or train, and tell the cafe. No tour yet? See three you can book | [Open](https://track2.technebula.org/car.html?demo=1) |
| **The bus, with real times** | Tap an X60 departure from Abu Dhabi and get a day around it | [Open](https://track2.technebula.org/?by=bus#train) |
| **Tell someone when I'll be back** | Before driving on the sand, message a friend the time you should be back | [Open](https://track2.technebula.org/?demo=1&by=car#day) |
| **Send where I am** | Your spot goes into your own message, to whoever you choose. We never receive it | [Open](https://track2.technebula.org/?demo=1&by=car#now) |
| **Couldn't find it? Type it** | Owners get one sorted list of what visitors looked for, by kind, most asked first | [Open](https://track2.technebula.org/business.html?demo=1) (example numbers) |
| **Say it, we fill in the form** | An owner speaks or types their menu, and checks it before saving | [Open](https://track2.technebula.org/mine.html) |
| **Presenter mode** | The whole story, one key press at a time, even with no internet | [Open](https://track2.technebula.org/present.html) |
| **Open when you get there** | Where to eat shows what is open at the time you arrive, not only now | [Open](https://track2.technebula.org/food.html?station=liwa) |
| **Before the sand** | A short safety list before you drive on the dunes | [Open](https://track2.technebula.org/?demo=1&by=car#day) |
| **Stuck or broken down?** | What to do, and volunteers who help for free | [Open](https://track2.technebula.org/?demo=1&by=car#now) |
| **Taxis and phone numbers** | What a ride should cost, how long it takes with and without traffic, who to call, and a card in Arabic and English to show the driver | [Open](https://track2.technebula.org/taxi.html) |
| **The words to say** | No screen at that place yet? Pick a real one, and get your message and the number to call, in Arabic or English | [Open](https://track2.technebula.org/car.html) |
| **Good to know** | Owners tap what is true: no steps, family seating, prayer room, the languages they speak | [Open](https://track2.technebula.org/food.html?demo=1&station=liwa) |
| **Cafe reviews** | A guest the cafe marked as here says how it was in two taps, with no name | [Open](https://track2.technebula.org/stage.html?demo=1) |
| **We're ready** | The cafe answers a whole train with one tap, and every visitor on it sees that | [Open](https://track2.technebula.org/stage.html?demo=1) |
| **Fill the train** | A whole audience scans one code and boards one train, and the example cafe sees how many cups to put out | [Open](https://track2.technebula.org/stage.html?demo=1) |
| **Host anything** | A hotel, school, farm or mosque sees who is coming, which train to meet, and how many cars to send | [Open](https://track2.technebula.org/together.html) |
| **Food left today** | A business offers what it has left before it closes, so it gets eaten | [Open](https://track2.technebula.org/food.html?demo=1&station=liwa) |

</details>

<details>
<summary><b>Everything else since 15 December</b></summary>

| New | Why it matters | See it |
| --- | --- | --- |
| **Liwa passport** | Families and classes learn about seven places, each fact with its source | [Open](https://track2.technebula.org/passport.html) |
| **Al Dhafra Honey** | A shop in Al Sila' that asked to be listed. It sells and delivers from its own website. On 25 December it [confirmed in writing](evidence/al-dhafra-honey.md) that it is working with us | [Open](https://track2.technebula.org/food.html) |
| **La Familia Farm** | A Liwa farm is working with us, in writing | [Section 6](#6-partnership-and-users) |
| **Try every side** | One tap each for the visitor, cafe, owner and host | [Open](https://track2.technebula.org/try.html) |
| **A guided stage, up to They came** | You see a visit from the first tap to the cafe's welcome | [Open](https://track2.technebula.org/stage.html?demo=1) |
| **Is it working?** | The cafe's board scores itself against our pilot's goals | [Open](https://track2.technebula.org/board.html?demo=1) |
| **A poster for the door** | Customers without the app get back for their train too | [Open](https://track2.technebula.org/door.html) |
| **Photo menus** | Visitors see the dishes and prices, then order on WhatsApp | [Open](https://track2.technebula.org/food.html) |
| **Live numbers** | The app's real counts, zeros included | [Open](https://track2.technebula.org/numbers.html) |
| **Easier to use** | A Back button on every page, larger text, and better long days | [Open](https://track2.technebula.org/) |

</details>

## The rest

[Sources](docs/sources.md) · [Costs and risks](docs/feasibility.md) · [Growing to new stations](docs/scalability.md) · [One-cafe pilot](docs/pilot.md) · [Handover guide](docs/handover.md) · [Slides](docs/pitch/qadimoon-slides-en.pdf) · [العرض](docs/pitch/qadimoon-slides-ar.pdf)

**Team TechNebula** · Tatweer Hackathon Edition 2 · Track 2: Community
