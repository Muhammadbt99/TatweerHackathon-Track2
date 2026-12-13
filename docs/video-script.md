# Demo video: script and shot list (90 seconds)

**Status: not recorded yet.** The team records it. Captions are ready: [English](video-captions.en.srt) and [Arabic, draft](video-captions.ar.srt). Both have the same 15 cues with the same times, so they line up with this script.

**The story in one line:** the train tells Liwa who is coming. The key moment is shots 6 and 7: **people scan a QR code, tap "I'm coming", and the cafe's board climbs live.**

## Rules for recording

- **Record real screens**: a real phone, and the board on a laptop or projector. Use the [live app](https://muhammadbt99.github.io/TatweerHackathon-Track2/).
- **The QR moment needs the hosted board.** On GitHub Pages there is no server, so the [stage demo](https://muhammadbt99.github.io/TatweerHackathon-Track2/stage.html?demo=1) only works inside one browser, and other phones cannot join. For shots 6 and 7 with real phones, the stage must run on our hosted board, where its QR opens `join.html`. If the board is not hosted yet, film the stage demo in one browser instead, and leave its "Example: a made-up cafe" label in shot.
- **Stage taps are not evidence.** Taps from the stage or the QR are marked as stage visits and never count toward claim 1. Do not show them as real visits.
- **Show a real cafe only if it agreed.** Never show a business as a partner unless [evidence/contact-log.csv](../evidence/contact-log.csv) says it said yes. Otherwise use the made-up demo cafe.
- **No strangers' faces**, no real names, no phone numbers on screen. For the QR shot, film hands and phones from behind, or team members and friends who agreed.
- **Say only what is true today.** Cue 13 says the tests with people come next. Change it only once real results are logged in `evidence/`, and then quote them exactly.
- No voice is needed: the captions carry the words. If you add a voice, read the captions as written.
- Keep it under 90 seconds. Export at 1920 × 1080, with the phone and the board side by side.
- When done, put the video link in the "Demo video" row near the top of `README.md` and `README.ar.md`.

## Shot list

| Time | Cue | Shot (what the camera shows) | Caption (English) |
| --- | --- | --- | --- |
| 0:00 to 0:05 | 1 | **Opening.** If you have it, a real clip of the train at Liwa Station (with permission, no faces). If not, the app's home screen. | Passenger trains reached Liwa on 30 November 2026. |
| 0:05 to 0:11 | 2 | On My train, the grid of train pairs: arrival and leave-by times. | The train tells us when visitors arrive, and when they must leave. |
| 0:11 to 0:17 | 3 | A cafe's board with nobody on it yet ("No visitors yet today"). | But a Liwa cafe can't see who is coming. So the value leaves on the train home. |
| 0:17 to 0:22 | 4 | The home screen, with its three doors: **I'm visiting by train**, **I run a place in Liwa**, **Where would a stall sell?** | Qadimoon: the train tells Liwa who is coming. |
| 0:22 to 0:29 | 5 | On the phone: type 15:30 and 19:20, **Plan my day**, then **Tell them you're coming** and **I'm coming** for the cafe. | A visitor plans a day around their train, and taps "I'm coming". |
| 0:29 to 0:36 | 6 | **The demo moment.** The stage on the projector with its QR code. Hands raise phones and scan it. A phone shows `join.html`, and a thumb taps **I'm coming**. | Your turn. Scan the code. Tap "I'm coming". |
| 0:36 to 0:44 | 7 | The cafe's board: **who is coming today, grouped by train**. The numbers climb as each tap lands. Hold on it. | The cafe's board climbs, live: how many, on which train, around what time. |
| 0:44 to 0:50 | 8 | On the board, tap **They came** on one visit. The time it was tapped shows. (On the stage demo, first drag the phone's time slider past the train's arrival.) | When they arrive, the cafe taps "They came", with the time. A real visit we can count. |
| 0:50 to 0:55 | 9 | Close-up of the stage label, or of the line in `evidence/test-plan.md` that says stage taps never count. | Taps from a demo never count as evidence. |
| 0:55 to 1:03 | 10 | Tap **Where would a stall sell?** The gap map opens. | The gap map runs the planner over every train pair and every day. |
| 1:03 to 1:10 | 11 | Scroll to the top rows: "a stall here, at these hours, fits N train windows". | It finds the hours when visitors are free, but nothing is open nearby: where a stall would sell. |
| 1:10 to 1:16 | 12 | Tap **عربي**. The whole screen flips to Arabic, right to left. | No account. No names. No location. English and Arabic. |
| 1:16 to 1:22 | 13 | `evidence/test-plan.md` on GitHub, scrolled to the table of three claims. | Three claims, written before testing, each with what makes it fail. Tested with people next. |
| 1:22 to 1:26 | 14 | The same page, on "It fails if". | We will publish every result, even a failure. |
| 1:26 to 1:30 | 15 | End card: the name **Qadimoon · قادمون**, the icon and the link, big. | Try it: muhammadbt99.github.io/TatweerHackathon-Track2 |

**Check each shot in the real app before you film it.** Button names come from `js/words.js`. On 13 Dec 2026, after the merge, we checked every label in the shot list against it: **I'm visiting by train**, **I run a place in Liwa** and **Where would a stall sell?** (the home doors), **Plan my day**, **Tell them you're coming**, **I'm coming**, **They came**, **No visitors yet today** and **عربي** (the language button). In Arabic the doors read **أنا زائر بالقطار**, **أدير مكانًا في ليوا** and **أين يبيع كشك صغير؟**. If a label changes later, change the shot and both caption files.

**No time to film?** [The demo page](https://muhammadbt99.github.io/TatweerHackathon-Track2/demo/) plays most of this story by itself in the real app, in English or Arabic, at 1920 × 1080. A screen recording of it is an honest fallback, as long as the video says it is the example.

**At the live final**, do shots 6 and 7 for real with the judges and the audience: show the QR, ask the room to tap, and let the board climb. Then show the partner cafe's real "They came" count, only if there is one in the evidence. If the venue's network fails, switch to the stage demo in one browser and say that it is the example.

If you change a shot, change the same cue in **both** `.srt` files, so they stay in step.

## After recording

1. Upload it where judges can watch without signing in (for example an unlisted video, or a file in the repo if it is small).
2. Add the English and Arabic caption files to the upload.
3. A fluent Arabic speaker checks [video-captions.ar.srt](video-captions.ar.srt) (it is a draft).
4. Put the link at the top of both READMEs.
