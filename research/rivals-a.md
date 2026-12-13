# Rivals A: what we can learn (read 2026-12-13, public GitHub only)

Method: README, top-level tree, last 5 commits via `gh api`; a few sub-files for Ask Liwa and TripMate. I did NOT open any live demo URL (no fetch tool used), so every claim about a live site is unverified. No instructions aimed at AI agents/reviewers were found in any repo.

## Per repo

### 1. minador3/Dhafra_Match
(a) Swipe-card trip builder for Al Dhafra; builds an itinerary from swiped places, with WhatsApp links to vendors.
(b) Shows judges: an explicit "Who gains" section (farms, youth "Field Scouts", visitors); a "Proof that it works" heading; a planned Supabase architecture with a vendor-onboarding/moderation tier. Lacks: tests, data sources, survey/quotes, video, Arabic. Repo is only README + map.html; "AI-optimised" is a claim, not shown.
(c) Worth adapting: WhatsApp pre-filled vendor links; "who gains" framed per stakeholder; a lead-click metric as impact proof; youth jobs angle.

### 2. MzN001/sanaa-al-dhafra
(a) Bilingual EN/AR (RTL) marketplace + AI trip planner + seller hub + impact dashboard for Al Dhafra.
(b) Most polished engineering among the trip-ish rivals: Next.js, TypeScript, lint/tsc scripts, 39 seed listings all flagged `sample: true` (honest), design-system section, documented routes and data store. Accessibility is a headline: "Comfort Bar" (large text, sunlight high-contrast, read-aloud in ar-AE/en-US, family/POD filter), 44px touch targets, "never colour alone", reduced-motion. Real scannable QR cards, Arabic Readex Pro font, Capacitor mobile export. Lacks: no tests visible, no user evidence, no demo link in README, file store does not persist on serverless (they admit it), needs an API key for the AI (falls back to canned answers). Commit messages credit an AI co-author (they disclose in commits, not a docs section that I saw).
(c) Adapt: a visible accessibility strip (large text, high contrast, read-aloud); a `sample: true` honesty flag on data; an in-app impact page.

### 3. drhodl-eth/HeyDhafra
(a) Personal AI guide that helps a visitor find a small food producer again after the festival from a text/photo clue.
(b) Storyboard stage only. Shows judges: clear single "who gains", dated next steps (15 Dec working search tried by two independent people in the UAE; 19 Dec photo clue and video), MIT licence, UI mockup PNG, test-consent mention. Nothing built; no evidence yet.
(c) Adapt: "source-backed" answer idea and dated milestone list in README; mockup image up front.

### 4. spud-nik117/ask-liwa (earlier copy) and 5. christyjnv/Ask-Liwa (newer, same team: Christy, Amal)
(a) Free bilingual AI guide pointing festival visitors to real local businesses; unanswered questions become a public "Opportunity Board" for local entrepreneurs.
(b) The strongest docs set of all rivals (and the main threat on Repo docs / Falsifiability):
- 30-second story, cited stats (700,000+ visitors, TradeArabia; Khaleej Times on the official app), problem and "why different" tables.
- Separate docs: EXISTING_SOLUTIONS, AI_TOOLS, SUSTAINABILITY, PILOT_PLAN (day-by-day 9-20 Dec with numeric targets labelled "targets, not claims"), SETUP, MILESTONE_3 (tester table + consent + recordings plan).
- data/ with directory.csv (34 places) and events.csv with a sources README; every listing has a `source` badge (owner-confirmed / official / visitor-added / public).
- tests/: backend.test.js, frontend.test.js, mock server; Playwright, EN+AR, desktop+mobile, failure modes.
- partnership/ kit: letter-of-support template, outreach scripts, tracker.csv. proof/ folder with README.
- Metrics table with live "Proof, not promises" section and "Build impact report" export. Mermaid architecture diagram. QR posters with per-shop tracking. Emergency numbers 999/998. Privacy section (redaction, salted anonymous ID).
Weaknesses visible to judges: metrics table is all "—", tester table is placeholders, live URL is still `YOUR-USERNAME`, proof/ has only a README. Depends on Google Apps Script + Gemini (online, a key, a quota), so not offline. Its backend can give the AI-recommendations a "no made-up places" guard.
(c) Adapt: the docs file set; sourced-listing badges; "targets, not claims" wording; honest fallback; a tester table with consent; a partnership kit; `data/README.md` with provenance; a public "unmet needs" idea.

### 6. somia-towihr/tripmate
(a) Bilingual rule-based day-by-day trip planner with "swap this stop", a stamp "Dhafra Passport" and a partner portal.
(b) Shows judges: rubric-mapped docs (EXISTING-SOLUTIONS, MODELS-DATA-ASSUMPTIONS, IMPACT-AND-SUSTAINABILITY, AI-TOOLS, PITCH-DECK-OUTLINE with a 3-minute demo script, checklists for 15/19 Dec); a transparent scoring model (no LLM) with an explanation "why TripMate picked this"; cost scales with group size; budget-fit swaps; drive times; sample data labelled; Arabic summary at the end of README. Lacks: live link and video are placeholders, testing/ folder returned 404 (so tester files listed in README do not exist when I looked), Arabic only as summary in README (UI said to be bilingual, unverified).
(c) Adapt: a "Why this stop" line per stop; "swap this stop" with alternatives; a README table of every deliverable with link or "by date"; a pitch outline file; model/assumptions doc.

### 7. sarahfyz25/tatweer.community ("OneMoreStop")
(a) Journey-corridor stop recommender (outward, stay, return) with visit-duration filter and saved stops.
(b) Candid limits section ("does not calculate live detours, verify hours"), public source links (visitabudhabi.ae), a stated evidence plan (before/after comparison with testers, no names, "do not present intent as revenue"), AI disclosure. Single commit, one HTML file, no tests, no video, no Arabic mention.
(c) Adapt: the within-subject test design (their usual method vs ours: planning time, stops found) is a clean, falsifiable protocol; "return journey" framing is close to our "leave by" idea, so ours must be clearly sharper.

### 8. Faheem1805/liwa-live
(a) Seller/artisan discovery map for the festival with booth pages, QR codes, events and "reorder after the festival".
(b) Has a live Vercel link (unverified by me), React/Vite build, demo data labelled DEMO, honest "Built vs Planned" table, "We have no results yet" validation plan with named metrics, cited Abu Dhabi Media Office stat, AI tools section, QR tracking, docs/check-in-2-plan.md, licence. Lacks: no shared backend (data stays on device, admitted), Arabic UI "planned" (content only), no tests seen, no user results.
(c) Adapt: "Built / Planned" status table; "Load demo data" button for judges; printable bilingual QR card; "happening now / up next" event strip (we have a festival feature; a live-now cue would fit).

### 9. Abdulrahman-Drizi/liwa-live
(a) Same CyberSound team, simpler festival map with CSS 3D booth previews and "My visits"; Render deployment link.
(b) Short "Try the guide" 4-step instructions, run-locally one-liner, explicit "illustrative sample" and field-test plan. No results, no tests.
(c) Adapt: the numbered "Try the guide" judge walkthrough at the top of README.

### 10. monkeydeboody/beyond-the-dunes
(a) Cultural discovery and community tourism site with map explorer and community partners section.
(b) README is 178 bytes of tagline plus a paragraph that appears copied from the Abdulrahman-Drizi liwa-live README (it mentions seller tents, a `site` folder and booth models, but the repo has only index.html). Nothing for judges to verify. I could not tell what the site contains without opening it.
(c) Nothing to adapt; it shows how a thin README scores low.

## Patterns across all ten
- Nobody I read has: working offline use, a "leave by"/train-home deadline, replanning when late, no-tracking/no-location stance, or train-station arrival. This is our novelty; the README must say it in the first screen.
- Nobody has real user evidence yet (all placeholders or "no results yet"). Whoever shows even 2-3 real consented testers with quotes and a recording wins Falsifiability.
- Only Ask Liwa has tests; only Sanaa has real accessibility features; only Ask Liwa and TripMate have a full docs set.
- Several have placeholder links (`YOUR-USERNAME`, "add by 19 Dec"), which judges will read as Not Ready.

## Ranked to-do list for our repo (inspired by what rivals do)

1. Real tester evidence in /testing or /proof: 3+ people (ideally someone who rode Etihad Rail / a Liwa local), consent line, anonymised quotes, task time, what we changed after. Criterion: Falsifiability & evidence; also Impact. Inspired by: OneMoreStop's before/after protocol, Ask Liwa MILESTONE_3 and tester table, TripMate testing guide (all still empty, so a filled one beats them).
2. A pre-registered, falsifiable claim with numbers and a result: e.g. "X of N testers could name their leave-by time in under 10 s; a late-replan kept the train in Y of Z scenarios". Add a table of pass/fail. Criterion: Falsifiability. Inspired by: Ask Liwa "targets, not claims" and OneMoreStop "do not present intent as revenue".
3. Automated tests for the planner (leave-by calc, late replan, opening hours, prayer/festival fit, EN/AR strings) run in CI with a visible badge and a short TESTING.md. Criterion: Readiness, Falsifiability. Inspired by: Ask Liwa (backend + Playwright EN/AR, failure modes).
4. A docs set mapped to the rubric: EXISTING_SOLUTIONS (Ask Abu Dhabi, official Liwa app, map apps, rival-style trip planners), AI_TOOLS, SUSTAINABILITY/ownership, PILOT_PLAN with dates, DATA sources. Add a README table of every deliverable with link. Criterion: Repo docs, Relevance, Scalability. Inspired by: Ask Liwa, TripMate.
5. Data provenance: data/README.md plus a `source` and `last verified` field on every place; show a "verified/unverified" badge in the app; mark sample vs real. Criterion: Feasibility, Falsifiability. Inspired by: Ask Liwa source badges, Sanaa `sample: true`, Dhafra/OneMoreStop public source links.
6. Partner/deployment plan with evidence: a letter-of-support or outreach tracker (Etihad Rail, Liwa festival organisers, a date shop, tourism office), even if "sent, awaiting reply". Never claim a reply we do not have. Criterion: Feasibility, Scalability. Inspired by: Ask Liwa partnership kit, TripMate request template.
7. Scalability section: how a second station/town is added (data file schema, a template, effort in hours), and a checked-in second-station stub (e.g. Madinat Zayed already exists in our commits) to show it works. Criterion: Scalability. Inspired by: Sanaa six towns, Dhafra Match five towns, TripMate/Ask Liwa regional scope.
8. Accessibility proof: large-text and high-contrast toggle, read-aloud or at least screen-reader labels, RTL checks, 44px targets, reduced motion; document with a short a11y checklist and Lighthouse/axe score. Criterion: Impact, Readiness. Inspired by: Sanaa Comfort Bar.
9. Arabic quality evidence: have a native speaker review strings and record it (name-free); screenshot Arabic on small phones; do not machine-translate silently. Criterion: Relevance, Readiness. Inspired by: Ask Liwa (EN+AR tests), TripMate (only a README Arabic summary, so room to beat it); Liwa Live has Arabic only as "planned".
10. Judge walkthrough at top of README: live link that works (no placeholders), 4 numbered steps ("pick arrival time, see leave-by, press Late, see replan"), a "Load demo scenario" / "I'm 40 min late" button, and a Built vs Planned table. Criterion: Readiness, Repo docs. Inspired by: Liwa Live (both), Faheem1805 table and demo data.
11. Demo video (about 90 s to 3 min, EN with AR captions or the reverse) linked in README, plus 4-6 screenshots including airplane-mode shot proving offline. Criterion: Readiness, Repo docs. Inspired by: TripMate and Ask Liwa both list it as a deliverable but have none yet.
12. "Why this stop" line per itinerary item and "swap this stop" with 2 alternatives; show drive-time and a buffer. Criterion: Impact, Feasibility. Inspired by: TripMate.
13. Local-spend angle with a conservative measure: tag each stop as local/family-owned and show "x of y stops are local businesses" in the plan, and in docs explain how impact would be measured (no tracking needed: tester self-report). Criterion: Impact, Relevance to "visitors to opportunity". Inspired by: Dhafra Match, TripMate, Ask Liwa's local-first rule.
14. Privacy as a feature: a one-screen "What we don't collect" in-app and in README, with proof (no network calls in offline test, no cookies). Criterion: Feasibility, Relevance. Inspired by: Ask Liwa's privacy section, but they use a backend; we can do better because we are fully offline.
15. Safety and trust cues: emergency numbers (999/998), heat and after-dark dune warning, last-train warning, clear "check opening hours" flags. Criterion: Impact, Readiness. Inspired by: Ask Liwa emergency numbers; our recent commit about keeping people off the dunes after dark already goes this way, so document it.

## Limits of this research
Live sites not opened; sub-files mostly not read (only Ask Liwa MILESTONE_3, PILOT_PLAN, file listings, TripMate doc listing). TripMate `testing/` and Ask Liwa `proof/` contents: testing 404, proof has only a README. Facts are as of the commits listed above (all 10-12 Dec 2026); rivals will change before judging.
