# How we can be better

Written 13 Dec 2026 by a critic who did not build the app. Read this first.

## Summary (5 lines)

1. **The repo is private.** If it is still private at the deadline, judges can't open it, and every criterion scores in its lowest band. The README also never links the live site, which works (https://muhammadbt99.github.io/TatweerHackathon-Track2/).
2. **Our biggest gap is evidence.** `evidence/results.csv` has only a header, no owner has agreed, and there is no video. On Falsifiability and Impact, liwa-basket, dayem and Ask Liwa look stronger on paper, even though they have no results yet either.
3. **The app's facts mostly hold up.** Train times, the 00:55 train, the Village closing on 2 Jan, the Mohamed bin Zayed City name and the Dh25 ticket all match the research. Three claims are weak: Careem/Uber/Yango at Liwa, "book your taxi before you board", and the test plan's 15-minute rule.
4. **Running the real planner found two things.** With the 15:30 to 19:20 trains (our test task *and* our judge demo), the festival never fits, and the plan doesn't say so up front. On the 09:20 to 21:20 long day it gets lunch by driving Moreeb, back to town, then to Moreeb again: about 97 more minutes in a car and about Dh70 to 90 more in taxis, and the user is never shown that choice.
5. **Do these first:** go public. Run the real test. Rewrite the README to the official model. Record the video. Get one cafe to say yes. Build a "which train should I buy?" view. Show the lunch-or-driving trade-off.

---

## What I read, and a warning

- **Your local copy is 16 commits behind GitHub.** GitHub (`origin/main`) already has the Visitor Board ("I'm coming" and "They came"), the GitHub Pages workflow (it runs `npm test` before publishing) and server tests. I judged `origin/main`. Line numbers below come from `origin/main`. The data files and `docs/` are the same in both.
- `origin/main` has 116 Node tests, and they all pass. I ran them on a copy in the scratchpad, not in the repo. I did not run the Python server tests.
- I read the README, `docs/`, `evidence/`, all of `js/`, the data files and the tests. I also read the four research files, the rival list, the handbook README and both official PDFs (judging criteria, model submission guide).
- **The official files give no date for the Edition 2 deadline.** They describe the June Al Qua'a edition. Check the real deadline yourselves.
- What I say about rivals comes from their READMEs as the research read them on 12 to 13 Dec. **Nobody opened their live sites.** They will change before judging.
- The points given for each item are **my own guesses** about band movement. They are not official.
- I checked again on `origin/main`: there is no calendar file, no print layout, no "saved offline" badge and no read-aloud yet. `js/sound.js` is only the cafe board's arrival chime.

---

## 0. Blockers: fix these before anything else

| # | Problem | Why it matters | Who |
|---|---|---|---|
| B1 | **The repo is private** (`gh api` shows `"private": true`). The Pages workflow comment even says "stays in the private repo". | The official guide says "one public GitHub repository". A judge who cannot open it scores every criterion in the lowest band. | Humans decide. Before going public, check `evidence/` and decide whether `research/` (including this file) should go in, because it names rivals. |
| B2 | **The README has no live link**, but the site returns 200. | Readiness and Docs. Judges will not run `python serve.py`. | AI can add it. |
| B3 | **The local checkout is 16 commits behind.** | Anyone who edits the old copy will cause merge pain, or will "rebuild" the Visitor Board. | Humans: `git pull` before working. |

---

## 1. Fact check: app and README against the market research

### These agree (no change needed)

| Fact | In our repo | Research | Verdict |
|---|---|---|---|
| Train times | `data/stations.json` 113-241: out 08:00, 14:10, 15:25, 17:20; back 00:55, 09:40, 19:20, 21:20 | `market.md` line 49 (Khaleej Times, 6 Dec): the same 8 times | Match |
| 00:55 crosses midnight | `stations.json` 179-193, tests "a last train after midnight works" and "it works across midnight" | `market.md` line 51: "Test it" | Already handled and tested |
| Village hours, with 02:00 on Fri and Sat | `data/places.json` 55-101 | `market.md` line 54 | Match |
| 00:55 last train vs Village open until 02:00 | The planner makes you leave by 23:33 (I ran it: every plan with the 00:55 train says "leave by 23:33") | `market.md` line 30: warn about it | **Not a bug.** The logic is right. But the screen never *says* "the Village stays open until 02:00, your train goes at 00:55". That would be a nice extra line (item 19). |
| Festival ends 2 Jan | `places.json` 97 and 113-114: `validTo 2027-01-02` | `market.md` line 48: festival ends 2 Jan, trains end 3 Jan | Match. The Village is never shown open on 3 Jan. |
| Abu Dhabi station name | `stations.json` 51: "Abu Dhabi (Mohamed bin Zayed City)". The words "Central" and "downtown" appear nowhere. | `market.md` line 50 | Match |
| Fares | The app stores no train fare. The Village is "about Dh25" (`places.json` 52). | `market.md` line 52: do not hardcode AED 118, because sources disagree (Dh59 or Dh90) | Safe. **Any day-cost idea must not hardcode a train fare.** |
| Taxis from 65 km | README line 16, `rides.json` 36 | `market.md` line 16: confirmed by Khaleej Times on 4 Dec | Match |

### These are weak or wrong (fix them)

| # | Claim | Where | What the research says | What to do |
|---|---|---|---|---|
| F1 | "Careem, Uber or Yango... Reported to be available at both stations" | `data/rides.json` 48-70, with one source (`emirates247-guide`) | `market.md` line 17 and line 59: "Not found at Liwa. No source says they operate at Liwa or the station." | Half done already: it is `status: "reported"`, so the app shows "Not checked by us". The new part is that a second search found no source at all. Change the note to "One news guide said this. We could not confirm it anywhere else." Add it to "What we could NOT confirm" in `docs/sources.md`. **Better still, a human opens each app near Liwa (or asks someone there) and writes down what it shows.** |
| F2 | "Book your taxi out and your taxi back before you board the train" | `rides.json` 4 and 36; README line 60 "Book rides early" | `market.md` line 16: "No booking." Line 15: 600 535353 "as quoted for a different festival", and "No station taxi booking found". Khaleej Times describes a rank where taxis wait. | We tell people to do something we have not checked is possible. **A human should call 600 53 53 53 and ask: "Can I book a taxi from Liwa train station at 15:45? And one back for the 21:20 train?"** Write the answer down word for word. Until then, say: "Taxis wait at the station. Ask a driver for a number for the ride back." Only say that if Khaleej Times supports it, so check the article first. |
| F3 | The test plan passes a plan that is back **15 minutes** before the train (19:05) | `evidence/test-plan.md` 11 and 31 | `market.md` line 55: the Charter says arrive **20 minutes** early. Our app uses 30. | Change the test to 20 minutes (back by 19:00) **before** testing anyone. Make it a dated commit that explains why. Never change it after seeing results. |
| F4 | "you get about 4 to 12 hours in Liwa" | `docs/checkin-2.md` 11 | Our own `docs/sources.md` table shows 40 min, 2 h 35 and 15 h 35 are also possible | Already submitted, so leave it. Don't repeat "4 to 12 hours" in the README or video. Say "from 40 minutes to over 15 hours, depending on your trains". |
| F5 | Dusk at 17:40 | `js/rules.js` 20 | No source in our repo. This is a fact, not a choice. | Add a source for Liwa sunset times (an official or well-known almanac page) to `docs/sources.md`. In January it moves, so see item 11. |
| F6 | The festival timetable starts 10 Dec | `stations.json` note | `global.md` line 5 and `market.md` line 48: Dubicars and one Gulf News passage say 9 Dec | Add one line in `docs/sources.md`: "two sources say 9 Dec; we use 10 Dec". It does not change the app. |
| F7 | Abu Dhabi arrival times 11:00, 22:40 and 02:15 | `stations.json` 199, 231, 183 | `market.md` line 49: the Khaleej Times article does not publish them. They come from `uaeinform`, which is unofficial. | Low risk, because the app does not use them for planning. Mark them `confidence: "reported"`. They already are, so just make sure the README never quotes them as official. |

---

## 2. What running the real planner showed

I ran `suggestPlan` from `origin/main` on every train pair, for a Thursday, Friday and Saturday (17 to 19 Dec). I did not change any code.

**Finding A: the 15:30 to 19:20 pair never includes the festival.** The plan is Almaha Cafe, Dhafeer Fort, Liwa Dates, then leave by 18:43. The 16:45 to 19:20 and 16:45 to 21:20 pairs miss it too. The cause is the 47-minute drive plus 25%, the 16:00 opening, a 150-minute stay (our own choice, in `places.json` 50) and the 30-minute rule.
- **This is the most likely day trip. It is our own test task, and it is the trip our judge demo uses (`js/demo.js` line 15).** So the demo a judge watches shows no festival, which is the main reason most people take this train.
- It is not a bug: the maths is right. If you try to add the Village, the "Add a place" sheet already says "Needs N more min". But the suggested plan never says up front that the festival doesn't fit, or which train would make it fit.
- It is a **missed chance**. The app should tell people *before they buy tickets*. From my runs: arrive 15:30 and the festival needs the 21:20 train or later. Arrive 16:45 or 18:40 and it needs the 00:55. That becomes item 7, and it is probably our best new feature.

**Finding B: the long day zig-zags to get lunch (a hidden trade-off).** For 09:20 to 21:20 the plan is:
Liwa Dates 09:44 → **Tal Moreeb 11:08** → Almaha Cafe 13:15 (back in Mezaira'a) → **Liwa Village 16:00** (right next to Tal Moreeb again).
- Driving with our margin: **219 minutes**. Taxis: **Dh195 to 265** for 2 people.
- The same four places in another order (Dates → Almaha → Moreeb → Village) need **122 minutes** and **Dh125 to 175**. But then Almaha comes at 10:21, too early for lunch.
- The cause: `score()` in `js/planner.js` puts "somewhere to eat at mealtimes" first. I checked: the plan we get feeds people twice (lunch and dinner). The cheaper order feeds them once. So the planner swaps 97 minutes in a taxi and about Dh70 to 90 for a lunch stop, and never tells the user.
- There is no lunch place near Moreeb in our data, so no order gets both lunch and short drives. I tried every 3 and 4-place plan that includes the Village: the ones with lunch and short drives leave hours of waiting.
- **Fix:** show the choice instead of hiding it, for example "This day has 3 h 39 min of driving. Skip lunch at Almaha to save about 1 h 37 min and Dh70 to 90." Or cap how much extra driving a meal may cost. Either way, add a test (team rule). The existing test "a long day ... is not mostly driving" passes today, so its limit is too loose to catch this.

**Finding C: "local businesses first" barely works on real data.** Only 2 places have `localOwned: true` (`places.json` 183 and 729), and both are Liwa Dates. So Liwa Dates appears in all 30 plans I ran. A judge could ask: "Doesn't your app send everyone to one shop?" The fix is human: ask owners, and only mark what they confirm.

---

## 3. Ideas we dropped, and why

| Idea (from research) | Why dropped |
|---|---|
| Leave-by with the 20-minute and 2-minute gate rules | **Already built.** We use 30 minutes, and "Gates close" shows on Now. |
| Plan around the real return trains, a backup train card, running late | **Already built** (`live.js`: `runLate`, `nextTrain`; X60 bus backup in `rides.json`). |
| Offline, no account, Arabic RTL, share on WhatsApp, message a business, swap a stop, sources page, demo mode, reduced motion | **Already built.** |
| Stamp card, receipt rewards, "station bundle" offers | They need real shop deals we don't have. "They came" on the Visitor Board already measures real visits, and a stamp card adds nothing to that. |
| Stranger ride-share board | Privacy risk with strangers. It breaks the spirit of "no accounts, no tracking". |
| Fixed-price taxi "course" cards | We would be making up prices. Only bring this back if drivers give real prices in writing. |
| "Estimated spend" counter | It is a made-up number. Count "places that are local businesses" instead, which is real. |
| Prayer and heat warnings | The research found no source. Skip unless we find an official one. |
| "Google Maps or Citymapper can't do this" | The research could not test them (`market.md` lines 18-19). Never claim it. Say "we did not find" instead. |
| Eastern Arabic digits toggle | Low value. Western digits are normal in UAE apps, and our times already sit right in RTL. |
| Voice read-out | Browser voices vary a lot by phone and can't be tested offline everywhere. Maybe later. |

---

## 4. The ranked list (21 items)

Key: **H** = only humans can do it. **AI** = code or docs the AI can build. **H+AI** = humans collect, the AI builds the tools.
Points are my guess at how far each criterion could move.

### 1. Make the repo public, and check what is in it (H)
- **Do:** Settings → change visibility to public. First, decide whether `research/` goes in. Check that `evidence/` has nothing private. `private/` is already in `.gitignore`.
- **Criterion:** all seven. Without this, everything is in the lowest band.
- **Beats:** n/a. It is the entry ticket.
- **Risk:** rivals can read our repo. That is fine, because judges need it public.

### 2. Run the pre-registered test with real people, and publish every result (H+AI)
- **Do:** First fix F3 (15 → 20 minutes) in a dated commit. Then test at least 10 people (5 "own", 5 "app") exactly as `evidence/test-plan.md` says. Fill `results.csv`. Add `evidence/results.md`, which **a script makes from the CSV** (pass rate per group, a table of every plan, what confused people, what we changed). Include the failures.
- **Point to the commit** "Write the test plan and observer sheet before testing anyone" (10 Dec) as proof that we wrote the claim before we had data. Judges love this.
- **Criterion:** Falsifiability (+3 to 5), Impact (+1 to 2).
- **Beats:** liwa-basket, dayem, Ask Liwa, rafeeq and wasl all show plans or placeholders, not results (per README). Real results with failures included would put us ahead of all of them.
- **Risk:** needs real testers, and a parent's OK for under-18s. The result may not support our claim. Publish it anyway: that is what "falsifiable" means.

### 3. Rewrite the README to the official model (AI)
- **Do:** Follow the model guide's 8 sections in order:
  1. challenge and problem
  2. who it is for and their situation
  3. solution
  4. impact and **our claim in one sentence**
  5. feasibility and deployment
  6. scalability
  7. evidence
  8. run, verify and tools
- At the very top: the live link, the video, and a **3-step judge path** ("open this link → press Plan my day → open `?demo=1` and press play").
- Add a **"Hard questions" section** answering:
  - "Why not just Google Maps?"
  - "What if no taxi comes?"
  - "How do you know it helps businesses?"
  - "What happens after 3 Jan?"
  - "Doesn't it send everyone to Liwa Dates?"
  - "How would visitors even find the app?"
- Add a small table: criterion → where the evidence is.
- **Criterion:** Docs (+2), and +1 or so on Feasibility, Scalability and Relevance, because those sections are missing today. The official criteria say a missing section scores in the lowest band.
- **Beats:** Ask Liwa and TripMate have rubric-mapped docs. We would match them, then win on substance.
- **Risk:** a long README. Keep it short and link to `docs/` for details.

### 4. Demo video, 60 to 120 seconds (H+AI)
- **Do:** AI writes the script and EN and AR captions (`.vtt`). A human records it on a real phone. Show:
  - typing ticket times
  - the leave-by time
  - airplane mode
  - Running late +15
  - "I'm coming" → the cafe board flips
- Link it at the top of the README with a thumbnail.
- **Criterion:** Docs (+1 to 2; "including demo material"), Readiness (+1).
- **Beats:** dayem has a 1-minute video and Qafilah has one with captions. Ask Liwa and TripMate still list it as "to do" (per README).
- **Risk:** only humans can record. Record a first version now with what exists (the Visitor Board stage at `stage.html?demo=1` is already good on camera). Re-record once items 7 to 9 are in. Judges expect a video, and the Docs band needs "demo material".

### 5. A real field day on the train (H)
- **Do:** A team member, with a parent or guardian, takes a real train to Liwa and uses the app for the whole day. Write down:
  - the planned leave-by time vs when you really left
  - how long the taxi wait was
  - the taxi price you really paid
  - which places were really open
  - whether the 47-minute drive is real
- Photos with no strangers' faces, and a short clip for the video.
- **Criterion:** Impact (+2), Falsifiability (+2), Feasibility (+1), and it is great for the final.
- **Beats:** nobody in the rival list shows real-world use (per README).
- **Risk:** cost, travel time, safety and permission. It is only for humans and only with adults' agreement. Do not do it alone or at night.

### 6. Contact businesses, log every answer, and get one real Visitor Board (H+AI)
- **Do:** Send `evidence/business-message.md` to public business numbers only. AI makes `evidence/contact-log.csv` (date, business, channel, reply, consent). Put in "no reply" too. Copy dayem's rule: "if it is not in the log, it is not claimed."
- If one owner says yes, set `ownerAgreed: true`, give them a board (`serve.py --new-board`), and count "They came" on real days.
- Also ask each owner: "Is this business locally owned?" That fixes Finding C.
- **Criterion:** Impact (+2), Feasibility (+1), Falsifiability (+2).
- **Beats:** Ask Liwa has a partnership kit but no partner shown. liwa-basket's hub number is a placeholder. dayem has an unchecked checklist (all per README). One real "yes" with real counts beats all three.
- **Risk:** owners may not reply in time. Only write "Owner agreed" when it is true.

### 7. "Which train should I buy?" (AI)
- **Do:** On My train, for the chosen day, show every train pair as a card:
  - hours in Liwa
  - **does the festival fit (yes/no)**
  - the leave-by time
  - the taxi range
- Build it on the existing `suggestPlan`. When the festival does not fit, say which train would make it fit, in one line. For a 15:30 arrival: "The festival needs the 21:20 train or later." For 16:45 or 18:40: "...needs the 00:55." Keep EN and AR in step.
- Also fix the judge demo (`js/demo.js` line 15, 15:30 → 19:20), so it shows this message, or use a pair where the festival fits.
- **Tests:**
  - 15:30 → 19:20 says the festival does not fit, and names the 21:20
  - 15:30 → 21:20 says it fits
  - 16:45 → 21:20 names the 00:55
  - 00:55 shows "next day"
- **Criterion:** Impact (+1 to 2), Relevance (+1). It helps *before* people spend money on tickets.
- **Beats:** the research found no product that does this (`market.md` table). Athar's "Getting there" lists trains but doesn't plan the day (per README).
- **Risk:** it depends on our timetable, which ends 3 Jan. Keep the "check your ticket" line.

### 8. Show the lunch-or-driving trade-off on the long day (AI)
- **Do:** See Finding B. Meals rank first in `score()`, so the plan buys lunch with 97 extra minutes of taxi. Choose one, as a team:
  - (a) Show it: "Skip lunch at Almaha to save about 1 h 37 min and Dh70 to 90", with one tap to accept.
  - (b) Cap it: a meal may not add more than, say, 45 minutes of driving. This is our own choice, so put it in `js/rules.js` and say so.
- Tighten the real-data test "a long day ... is not mostly driving", which passes today at 219 minutes. Add a test on the real 09:20 → 21:20 day.
- **Criterion:** Readiness (+0.5), Feasibility (+0.5), and it saves visitors real money.
- **Beats:** no rival we read plans drives or meals at all (per README), so this is about being honest, not catching up.
- **Risk:** it may break other meal tests. Run the whole suite. The real cure is a lunch place near Moreeb in our data, and only a real source or an owner can give us that.

### 9. Calendar alarms file for leave-by (AI)
- **Do:** A "Add alarms to my calendar" button that makes a `.ics` file with two alarms (get ready, leave now) and the train time, in the user's language. Everything stays on the phone.
- This fixes our own stated limit, README line 63 "It cannot warn you when the app is closed".
- **Tests:** UAE time zone, the 00:55 train on the next date, Arabic text.
- **Criterion:** Readiness (+1), Impact (+0.5).
- **Beats:** wasl is offline but has no alarm. Transit GO and Last Train Alert need location (`global.md` lines 15 and 17). We need none.
- **Risk:** some phones import `.ics` badly. Test on iPhone and Android, which needs a human with phones.

### 10. Feasibility and cost doc, and put the Visitor Board server online (H+AI)
- **Do:** Write `docs/feasibility.md`:
  - what it costs to run (Pages: free; the board server: choose a host and write its real price, never a guess)
  - who keeps the data fresh (a named role, and how long an update takes, as data-only edits)
  - what happens when data is stale (we already say "no timetable for this day")
  - the obstacles: taxis, no shuttle, the Arabic draft
- Then **host `serve.py` somewhere**, so "I'm coming" works on the live site end to end. Today it only works on one computer (README "What it cannot do").
- **Criterion:** Feasibility (+2), Readiness (+1).
- **Beats:** rafeeq has a Dockerfile and live server (per README). We would match it while keeping no accounts.
- **Risk:** humans must choose and pay for a host. The privacy text must stay exactly true: no names, deleted at 4 am.

### 11. Scalability doc and proof (AI)
- **Do:** Write `docs/scaling.md`, "How to add a station in an afternoon":
  - Madinat Zayed already works.
  - Al Mirfa, Al Dhannah and Al Sila are already in `stations.json` as "coming".
  - Add a test that plans a day from **every** open station that has drive times.
  - Add a JSON check that every new place has a source and a date.
- Make the dusk time a **per-month table with a source** (F5), so the app is still right in January and later.
- Explain how it copies to other Etihad Rail day trips without code changes.
- **Criterion:** Scalability (+2 to 3).
- **Beats:** Athar says "town-agnostic" and Sanaa lists six towns, but neither shows a test that proves it (per README).
- **Risk:** do not promise dates for stations that have none ("early January" is all the sources say).

### 12. Fix the weak facts F1 to F7 (AI, with one human phone call)
- **Do:** Edit the data and `docs/sources.md` as in section 1. Add a data test: "a ride marked confirmed must have an official source"; a single unofficial source means "Not checked by us". For F2, a human calls 600 53 53 53.
- **Criterion:** Falsifiability (+1), Feasibility (+0.5).
- **Beats:** shows integrity, which the model guide says judges reward.
- **Risk:** none.

### 13. Spot-check drive times and our 25% margin (H+AI)
- **Do:** A human checks 5 legs on Google Maps (station → Moreeb, station → Mezaira'a, Mezaira'a → Moreeb, and two more) at the right time of day, and logs it in `evidence/drive-check.csv`. AI adds a short note comparing them with OSRM × 1.25.
- **Criterion:** Falsifiability (+1).
- **Beats:** no rival tests its own numbers like this.
- **Risk:** small. Google times change, so log the date and time.

### 14. Arabic reviewed by a fluent speaker, and an Arabic README (H+AI)
- **Do:** A fluent reader goes through `js/words.js` and every `ar` field in `data/`. Log what changed (date, number of fixes, their role; name only with consent).
- AI writes `README.ar.md`, kept in step, plus a test that both READMEs have the same sections.
- Then remove "draft" from the README.
- **Criterion:** Relevance (+1), Docs (+0.5).
- **Beats:** dayem has an Arabic README. TripMate has only an Arabic summary (per README).
- **Risk:** needs a real fluent reader. Do not machine-translate and call it reviewed.

### 15. Phone tests in a real browser, plus accessibility checks, in CI (AI)
- **Do:** Playwright at 360×740 and 375×812, in English and Arabic. Check: plan a day, start it, airplane-mode reload, no sideways scrolling, buttons at least 44 px. Add axe accessibility checks.
- Run them in a separate CI job, so `npm test` still needs nothing installed. Add a badge and the test count to the README.
- **Criterion:** Readiness (+1), Docs (+0.5).
- **Beats:** wasl and rafeeq already have this (per README). Today we are behind them here.
- **Risk:** it adds dev dependencies. Keep them out of the app itself.

### 16. Whole-season check (AI)
- **Do:** A script plans every day from 10 Dec to 3 Jan × every train pair × 1 to 12 people, and checks each plan:
  - back 30 minutes early
  - nothing closed
  - no dune after dark
  - no unknown drive
  - no zig-zag
- It writes the numbers into `docs/season-check.md`. Label it "a check of our own model, not proof from users".
- **Criterion:** Readiness (+0.5), Falsifiability (+0.5).
- **Beats:** wasl has a "surge simulation" (per README). Ours checks a safety promise.
- **Risk:** it could be mistaken for user evidence, so label it clearly.

### 17. "Saved for no signal" indicator (AI)
- **Do:** A small badge on My day and Now once every file is cached, and a warning if not. It is the proof of "works in the desert".
- **Criterion:** Readiness (+0.5), Relevance (+0.5).
- **Beats:** wasl has "Offline cache ready" (per README). This is to draw level.
- **Risk:** low. Test it with the existing offline tests.

### 18. "Why this stop" line (AI)
- **Do:** One short reason under each stop, taken from the score: "lunch time", "local business", "the festival", "on the way". This builds trust. Later, once more places are confirmed as local, use it to spread visitors fairly (Finding C).
- **Criterion:** Impact (+0.5).
- **Beats:** TripMate has "why TripMate picked this" (per README).
- **Risk:** keep it short on small phones.

### 19. Village 02:00 note and an honest day-cost card (AI)
- **Do:** For the Village on Fri and Sat with the 00:55 train, add one line: "Open until 02:00, but your last train is 00:55." Then a cost card:
  - Village ticket for adults, children and the family pass (sourced; `market.md` line 54)
  - taxis (already estimated)
  - the train as "check your ticket", with no number
- **Criterion:** Impact (+0.5).
- **Beats:** Khaleej Times prices a sample day (`market.md` table), but nobody does it for *your* plan.
- **Risk:** prices change, so show the date checked.

### 20. A printable plan and a station poster with a QR code (H+AI)
- **Do:**
  - Print CSS, so My day prints on one page (it survives a dead phone).
  - An A4 poster in EN and AR with a QR code to the live site, for Liwa Station or partner cafes.
  - A human asks permission before putting any poster up.
- **Criterion:** Feasibility (+1: how do visitors find us?), Scalability (+0.5).
- **Beats:** liwa-basket and dayem use QR cards at stalls (per README). Ours meets people at the station, which is the moment they need it.
- **Risk:** never put up a poster without permission.

### 21. Final-round kit (H+AI)
- **Do:** `docs/demo-script.md` (3 minutes), a backup video, the app installed on a real phone that works offline, and a hard-question sheet (the same questions as item 3, plus "what did testers get wrong?"). Rehearse twice.
- **Criterion:** Presentation (final only, 10 points). Tiebreaks are Impact, then Feasibility, so lead with those.
- **Risk:** only humans can rehearse.

---

## 5. Split: who does what

### Only the humans can do these
1. Make the repo public, and decide about `research/` and `evidence/` (item 1).
2. Test with at least 10 real people, with consent and parents' OK (item 2).
3. The field day on the real train, with an adult (item 5).
4. Message businesses, log replies, get one "yes", and ask about local ownership (item 6).
5. Call 600 53 53 53 about booking from Liwa Station (F2). Check Careem, Uber and Yango near Liwa (F1).
6. Check 5 drive times on Google Maps (item 13). Check the 08:00 train on the official Live Schedule in the morning (`docs/sources.md` line 9 already asks for this).
7. A fluent Arabic reader reviews every string (item 14).
8. Choose and pay for a host for the board server (item 10).
9. Test the `.ics` file on real iPhone and Android phones (item 9).
10. Ask permission before putting up posters (item 20).
11. Record the demo video (item 4). Rehearse the final (item 21).

### The AI can build these (code and docs)
- README rewrite, the Arabic README, the hard-questions section, and the criterion map (items 3 and 14)
- "Which train should I buy?" and the demo fix (7), the lunch-or-driving trade-off with a test (8), calendar alarms (9)
- Feasibility doc, server deploy files (10), scaling doc with tests and a monthly dusk table (11)
- Fact fixes and the data-source test (12)
- The results scorer script, `contact-log.csv`, and the drive-check template (2, 6, 13)
- Playwright and axe in CI, plus a badge (15). Season check (16). Offline badge (17). "Why this stop" (18). Cost card (19). Print CSS and poster (20)
- Video script and captions (4). Demo script (21)

---

## 6. Where we are weakest right now, versus the strongest rivals

Rival facts come from their READMEs (read 12 to 13 Dec). Their live sites were not opened.

| Area | Us now | Strongest rival | Gap |
|---|---|---|---|
| **Can judges even see it?** | Private repo, no live link in the README | All five below are public, and most link a live site | **Worst gap. Fix today.** |
| **Evidence** | Empty `results.csv`. No owner agreed. A good pre-registered plan. | **liwa-basket**: a defined metric (repeat order 24 hours or more after the visit), a results funnel screen, a user-test log, targets by date. **dayem**: `evidence-log.csv`, a field survey app. | They have more *structure*. Nobody has real results yet, so real results would let us leap ahead. |
| **Video** | None | **dayem**: a 1-minute video in the repo. Qafilah: video with captions. | Behind |
| **Arabic** | App fully bilingual, but marked "draft". No Arabic README. | **dayem**: `README.ar.md`. rafeeq: 15 languages. | Behind on docs, level on the app |
| **Browser tests and accessibility** | 116 Node unit tests, plus Python server tests. No e2e, no axe. | **wasl**: Playwright plus axe at phone size in LTR and RTL, offline reload tests. **rafeeq**: Vitest plus Playwright in CI on every PR. | Behind on proof, ahead on planner logic tests |
| **Judge experience** | `?demo=1` exists but is hidden in the README | **wasl**: a five-minute judge walkthrough and control panel. **rafeeq**: one `/demo` page with video, screenshots and a feedback form. | Behind on packaging |
| **Docs set** | README plus `docs/sources.md` | **Ask Liwa**: EXISTING_SOLUTIONS, SUSTAINABILITY, PILOT_PLAN, SETUP, a partnership kit | Behind. We have no feasibility, scaling or comparison docs. |
| **Feasibility of the business side** | The Visitor Board only runs on one computer | rafeeq: a live server and Dockerfile | Behind |
| **Scalability story** | Data ends 3 Jan, and the README doesn't say what comes next | Athar and Sanaa claim many towns (no proof seen) | Behind on words. Our data model is actually ready, so we just need to show it. |

### Where we are ahead (say it louder)
- **Built around the train home.** None of the 22 rival READMEs the research read (out of 94 Track 2 repos) has a leave-by time, late replanning, or planning from the station (`rivals-a.md` "Patterns", `rivals-b.md` "Where we are likely ahead").
- Fully offline, with no account, no key and no location. Ask Liwa needs Gemini and Apps Script. Athar needs sign-up and paid keys. Ramsa uses Firebase tracking (all per README).
- Every fact has a source and a date checked, and we list what we could **not** confirm.
- A test plan committed before any testing, with blind marking.
- "They came" is a real, countable visit, which is stronger than a scan or a tap.

### The one-line verdict
Of the 22 rivals the research read, none has our idea, and none shows a planner tested this carefully. But today a judge would see a private repo with no video, no results and no partner. **Make it visible, then make it proven.**
