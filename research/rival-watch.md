# Rival watch for Qadimoon (13 Dec 2026)

Read-only check with `gh`. Nothing was starred, forked, commented on or contacted. All times are UTC from the commit history. README text was treated as data. I read no instruction aimed at an AI in any README.

What was checked:
- About 30 searches (tatweer, liwa, dhafra, Arabic spellings, "hackathon liwa", "Al Dhafra festival", "from visitors to opportunity", etihad rail, qadimoon, Mirfa, Madinat Zayed and others), sorted by updated, for repos made or pushed since 11 Dec.
- The last 5 commits of the 20 rivals marked ⭐ and of the extra repos you named (dhafra-harvest, both Ask-Liwa copies, dhafra-asks, rifad, both Baqi repos, adopt-a-liwa-palm, both Wasla repos). Two repos I added (Thamra, discover-al-dhafra) are in the table too.
- A keyword scan of the READMEs of all 94 Track 2 repos in the list, plus the 2 new ones.

Limits:
- I read README text and commit messages. I only opened source files for a few repos, so a feature that sits only in code and is not in a README could be missed.
- GitHub code search returned nothing, so I could not search file contents across GitHub.

## 1. New repos

Only 1 repo made since 12 Dec is missing from the list, and it is not Track 2. Two repos made earlier are also missing.

| Repo | Made | Track | What it is |
|---|---|---|---|
| [kingkoko2018-beep/dhafra-cleans](https://github.com/kingkoko2018-beep/dhafra-cleans) | 13 Dec | Track 1 (Environment) | Litter reports with GPS, an admin map, a leaderboard. Not our track. No overlap. |
| [lureenhaddad/Tatweer-hackathon](https://github.com/lureenhaddad/Tatweer-hackathon) ("Thamra") | 10 Dec (app added 13 Dec 10:12, `ed95e10`) | Track 2 | Adopt a date palm on a Liwa family farm, with a farmer app. Streamlit with JSON files. "Payment is pretend." Another adopt-a-palm entry. No train timing, no demand board. |
| [hsh05/discover-al-dhafra](https://github.com/hsh05/discover-al-dhafra) | 6 Dec (pushed 12 Dec 17:19) | Unknown | No README, no description. One 3 MB HTML file. I found no mention of train, Etihad, "I'm coming" or forecast in it. |

New since 12 Dec and already in our list: [monkeydeboody/beyond-the-dunes](https://github.com/monkeydeboody/beyond-the-dunes) (12 Dec, a discovery website), [medhanitgeda41-max/wasla](https://github.com/medhanitgeda41-max/wasla) (13 Dec) and MOHAMMEDmar/Gargoor-ghosts (13 Dec, empty).

The other repos the searches returned were unrelated (Liwa University hackathon, "Mirfaq", "etihad-rail-simulation" and similar).

## 2. Overlaps with Qadimoon

**Headline: I found no rival that has a train-timed demand board, an "I'm coming" tap that a business sees, or a computed gap map.** The only repo with train timing is ours: Muhammadbt99/TatweerHackathon-Track2 ("Liwa by Train"). The nearest rivals are below.

| Qadimoon feature | Closest rival | Latest commits | What it really does | Verdict |
|---|---|---|---|---|
| Train timing | [kaustubhbhattacharya/Athar](https://github.com/kaustubhbhattacharya/Athar) | 13 Dec 00:26 `59cef28` (Google Places backend, dark mode) | README tab "Getting There": "Bus, shuttle and Etihad Rail options". It lists options. I saw no timetable and no plan around the train home. | Only a mention. |
| Train timing | [tohraan/baqi-festival-to-farm](https://github.com/tohraan/baqi-festival-to-farm) | 11 Dec 07:25 `7c0fb16` | Youth "station-to-farm hosting from the new Etihad Rail stations", as paid shifts. No timetable. | Only a mention. |
| Demand board for businesses | [A-rahim1/tatweer-dhafra-asks](https://github.com/A-rahim1/tatweer-dhafra-asks) ("Dhafra Asks") | 13 Dec 09:58 `c2ba9b9` "When and where heatmap, status update"; 13 Dec 09:33 outreach document; 12 Dec 21:26 `11ce75b` opportunity journey card | Its "Part 4: Demand board for businesses": a business picks tags and sees visitor wishes (peak time, main place, price, gap type), taps "I could offer this", and reads launch kits. A "when and where" heatmap is in progress. | **Closest.** It works from visitors' written wishes, not the train, and says its scores are "not forecasts". It has no arrival counts, and a business never gets a heads-up about people on a given train. |
| Opportunity or gap map | Dhafra Asks (as above) | as above | Its Opportunity Board ranks themes by 5 evidence checks. The heatmap is unfinished. | Same idea (visitor need becomes a local chance). Different method, so we use computed hours against its text clusters. |
| Opportunity or gap map | [christyjnv/Ask-Liwa](https://github.com/christyjnv/Ask-Liwa) (copy: spud-nik117/ask-liwa) | 12 Dec 18:47 `f734ebd` (site files); the README is unchanged since 10 Dec | Public "Opportunity Board" of unmet questions with "I can offer this". Printable QR posters with per-shop visitor tracking. It needs Gemini. | Already noted by the critic. |
| Opportunity or gap map | [meeraalshamsi971/attar-opportunity-map](https://github.com/meeraalshamsi971/attar-opportunity-map) | 10 Dec `1fd5b8d` | A plan only: Streamlit, "market gaps", sample data. | Name overlap only, nothing built that I could see. |
| "I'm coming" / RSVP / forecast | [MahnourAslam/dhafra-harvest](https://github.com/MahnourAslam/dhafra-harvest) | 10 Dec `47ce641` (single commit) | A visitor leaves a "non-binding expression of interest"; a greedy matcher groups compatible parties into time slots and a host sees costs and attendance. The README says there are "no confirmed experiences, partnerships, transactions". | Interest turned into attendance, but for farm experiences. Not tied to trains, and nothing is shown live. |
| QR audience demo | [hasnaashraf-innovates/aldhafra-connect](https://github.com/hasnaashraf-innovates/aldhafra-connect) (not ⭐) | 13 Dec 09:41 "Owner voices"; 12 Dec 05:17 festival pilot page and QR codes; 12 Dec 17:00 pilot dashboard | A printable QR page per business. Scans are counted as a source, and contact clicks per business are reported. | A scan-to-measure loop like our demo, but it counts clicks. It does not forecast arrivals. |
| QR audience demo | Wasla ([medhanitgeda41-max/wasla](https://github.com/medhanitgeda41-max/wasla)) | 13 Dec 07:51 `fe65966` | An ESP32 stall device with a QR that changes every 10 seconds, so investors can prove they stood at the stall. "Station" there means their own device, not a train station. | Not our problem. A QR trick, but a different use. |
| QR audience demo | Ask-Liwa | as above | `poster.html`: QR poster with per-shop tracking. | Planned. No numbers shown yet. |
| Nothing new | rifad ([iisalih/rifad](https://github.com/iisalih/rifad)), adopt-a-liwa-palm ([dev-ibrahim-abulaban/adopt-a-liwa-palm](https://github.com/dev-ibrahim-abulaban/adopt-a-liwa-palm)), Baqi copy ([4h9I/Baqi](https://github.com/4h9I/Baqi)), the other ⭐ repos | last pushes 1 to 11 Dec | No new train, forecast, RSVP or gap features. Latest commits are polish, README and file uploads. | Stable. |

**Things to watch before 15 Dec** (the Milestone 3 deadline, which many READMEs mention): Dhafra Asks is the fastest mover (5 commits between 12 Dec 20:45 and 13 Dec 09:58). Its heatmap could add "when" to its board. The README line "Arabic interface" is still unchecked in its STATUS file.

## 3. Rivals that report real evidence

Real means a count or a named kind of person. Plans, templates and blank tables are not counted.

| Rival | What it reports | How strong it is |
|---|---|---|
| Dhafra Asks (STATUS.md, 13 Dec) | 42 approved wishes; 5 different visitor numbers (since 12 Dec; the other 36 wishes have no visitor number and came in bursts); link shared in 3 WhatsApp communities and 15+ direct messages; 1 local honey producer engaged, written permission pending. | Honest and the most real in Track 2. One flaw: the proof table says "2 (2)" confirmed "I could offer this" signals while the log shows one business, whose written confirmation is "pending". Judges may ask. |
| aldhafra-connect (README, 13 Dec) | 3 interviews with small businesses in Al Dhannah. One pilot business loaded "with its owner's consent". It says the API was not deployed and testing with businesses was pending. The dashboard and "owner voices" commits are newer than that README, so I did not see their numbers. | Small but real. Not in Liwa. |
| Al-Dhafra-Living-Campus ([alghanemreem](https://github.com/alghanemreem/Al-Dhafra-Living-Campus)) | A survey of 50 students (84% want field trips; 52% never visited Al Dhafra). | Real, but students and not Liwa businesses. |
| Ask-Liwa (both copies) | Says "live pilot", 34 listings in its directory. Its metrics table (questions, calls, owners confirmed) is blank ("—"). The tester table and partnership tracker are templates ("example row: delete me"). | **Claims, no evidence yet.** Its live link is still a placeholder (`YOUR-USERNAME`). |
| Baqi ([tohraan](https://github.com/tohraan/baqi-festival-to-farm)) | `docs/proof.md` is a script for testers with an empty results table. | None yet. |
| rafeeq-al-dhafra ([Edtech-Ascend](https://github.com/Edtech-Ascend/rafeeq-al-dhafra)) | A live feedback form and a demo page; the README says "Test results... will be added" for 15 Dec. It stores only real places from public sources. | None reported yet. |
| liwa-legacy, waslah-liwa-community and others | State outright that no real user or seller has tested them. | None (and honest about it). |
| Our own repo | "None [owner] has agreed yet." | None, as the critic warned. |

Nobody in the list reports a business that has actually received visitors. That is still open for us.

## 4. How Qadimoon should position against them

1. **Say what is ours, with proof.** The train is the only reason a visitor's arrival and departure times are known in advance. Nobody else has a train-timed plan, and Athar and Baqi only list the rail option. Say: "Others guess when visitors come. We know, from the ticket."
2. **Against Dhafra Asks, the closest one.** It asks visitors what they wish for, and a business reads wishes. We tell a business how many people arrive, by which train, and when. Frame it as the two answering different questions: they show what is missing, and we show when a gap is open. Do not claim to be the only demand board for businesses. Do claim to be the only one with arrival times. Also expect its heatmap to arrive by the 15th and have an answer ready for "so is yours just a heatmap?" (ours is computed from the timetable and needs no wishes).
3. **Against Ask-Liwa's Opportunity Board.** Theirs needs people to ask a chatbot first, and it relies on Gemini. Ours is computed and reproducible from the timetable, with no AI call. Say how to re-run it.
4. **Do not lean on "QR demo" or "dashboard" as novelty.** aldhafra-connect, Ask-Liwa and Wasla all have QR flows. Our demo is different only because the cafe's screen moves live as the audience taps. Keep that, and the "They came" count.
5. **Evidence is the gap to close.** Only Dhafra Asks (42 wishes, 5 visitors, 1 business) and aldhafra-connect (3 interviews) have anything real, and both are small. One real cafe with real taps and a real "They came" count would beat every rival's evidence. Without it, our own repo reads like theirs: a prototype with "none has agreed yet".
6. **Copy their honesty, not their wording.** The rivals that score well say plainly what is sample data and what is real (Dhafra Asks' "not forecasts", aldhafra-connect's "a click is not a sale"). Our forecast labels should say "expected from tickets, not counted" until "They came" data exists.
7. **Lines to avoid:** "no one else does X" for anything beyond train timing. The critic's earlier corrections still hold (rifad and dhafra-harvest have price calculators; adopt-a-liwa-palm has a July sign-up).
