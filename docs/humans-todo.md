# What only the team can do

Made 13 Dec 2026 from the critic's report (`research/how-we-can-be-better.md`). **Most important first.** The AI can build code and docs. It cannot meet people, make calls, give consent or decide for the team.

Tick a box only when it is really done, and write the evidence where the line says.

## Today: blockers

- [ ] **1. Make the repo public.** Judges cannot score a private repo, and the official guide asks for "one public GitHub repository". First:
  - check that `evidence/` has nothing private
  - decide whether `research/` goes public (it names other teams)
  - fix the comment in `.github/workflows/pages.yml` that says the files stay "in the private repo"
- [ ] **2. Pull before you work** (`git pull`). Old copies cause merge pain.
- [ ] **3. Keep the proof commits.** Do not squash or rebase the commits "Write the test plan and observer sheet before testing anyone" (`7c0ea27`) and "Test plan: be back 20 minutes before the train, not 15" (`2413113`). The READMEs quote their hashes. If a merge changes a hash, update both READMEs.
- [ ] **4. Check the real Edition 2 deadline.** The handbook we have describes the June Al Qua'a edition.

## This week: evidence (it moves the most points)

- [ ] **5. Run the pre-registered test** with at least 10 people (5 "own", 5 "app"), exactly as [evidence/test-plan.md](../evidence/test-plan.md) says.
  - A parent's OK for anyone under 18. Codes only, no names.
  - **Do not change the pass rules** (back by 19:00) now that testing can start.
  - Fill [evidence/results.csv](../evidence/results.csv), run `node scripts/score-results.js --write`, and commit `evidence/results.md`, failures included.
  - If the result goes against our claim, publish it anyway.
- [ ] **6. Record the demo video.** Script and captions: [video-script.md](video-script.md). Then replace "Coming" at the top of both READMEs with the link.
- [ ] **7. Contact businesses.** Use [evidence/business-message.md](../evidence/business-message.md), public numbers only.
  - Log **every** message and reply, including "no reply", in [evidence/contact-log.csv](../evidence/contact-log.csv).
  - Ask each one: "Is this business locally owned?"
  - Set `ownerAgreed` or `localOwned` to true in `data/places.json` only when the owner said so.
  - If one says yes: `python serve.py --new-board <place-id>` and give them the link.
- [ ] **8. Fluent Arabic review.** A fluent reader goes through:
  - `js/words.js`
  - every `ar` field in `data/`
  - [README.ar.md](../README.ar.md)
  - [video-captions.ar.srt](video-captions.ar.srt)
  - the Arabic in `evidence/business-message.md`

  Write down the date, how many fixes, and the reader's role (a name only with consent). Then remove the word "draft" from the READMEs and the app. **Machine translation is not a review.**

## Facts to check by phone or in person

- [ ] **9. Call 600 53 53 53** and ask: "Can I book a taxi from Liwa train station at 15:45? And one back for the 21:20 train?" Write the answer word for word, with the date, in `docs/sources.md`.
- [ ] **10. Careem, Uber and Yango.** Open each app near Liwa, or ask someone there, and write down what it shows.
- [ ] **11. Check the 08:00 train** on Etihad Rail's Live Schedule, in the morning (`docs/sources.md` explains why).
- [ ] **12. Check 5 drive times** on Google Maps at the right time of day (station to Tal Moreeb, station to Mezaira'a, Mezaira'a to Tal Moreeb, and two more). Log them in [evidence/drive-check.csv](../evidence/drive-check.csv).
- [ ] **13. A field day on the real train**, only with a parent or guardian, never alone or at night. Write down:
  - planned "leave by" time against when you really left
  - how long you waited for a taxi, and what you really paid
  - which places were really open
  - whether the 47-minute drive to Tal Moreeb is real

  Photos with no strangers' faces.

## Running it for real

- [ ] **14. Choose a host for the Visitor Board.** Read the price on the host's own page and write it, with the date, in [feasibility.md](feasibility.md). No guessed prices. Someone must pay and keep it updated.
- [ ] **15. Name the data keeper**: the person who checks sources each week and edits `data/` ([feasibility.md](feasibility.md)).
- [ ] **16. Test the calendar file** (once merged) on a real iPhone and a real Android phone.
- [ ] **17. Ask permission before putting up any poster** or QR code, at the station or in a cafe.

## Before submitting and for the final

- [ ] **18. Check the AI tools line** in both READMEs. It names Claude. Add any other AI tools the team used.
- [ ] **19. Update the FEATURES list** in both READMEs after each feature is merged. Keep the English and Arabic lists the same length: `npm test` checks this.
- [ ] **20. Rehearse the final twice**, with the hard questions in the README, plus "What did testers get wrong?"
