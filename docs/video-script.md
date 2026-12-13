# Demo video: script and shot list (90 seconds)

**Status: not recorded yet.** The team records it. Captions are ready: [English](video-captions.en.srt) and [Arabic, draft](video-captions.ar.srt). Both have the same 15 cues with the same times, so they line up with this script.

## Rules for recording

- **Record a real phone screen**, not a laptop pretending to be a phone. Use the [live app](https://muhammadbt99.github.io/TatweerHackathon-Track2/).
- **Use demo mode (`?demo=1`) for the "on the day" shots**, so nothing real is saved and the pretend clock moves fast. Its plan has a made-up cafe, and the screen says "Example, not a real trip". Leave that label in shot.
- **No strangers' faces**, no real names, no phone numbers on screen.
- **Say only what is true today.** Cue 14 says "Not yet tested with real people". Change it only once `node scripts/score-results.js` shows real results. Never show a business as a partner unless `evidence/contact-log.csv` says it agreed.
- No voice is needed: the captions carry the words. If you add a voice, read the captions as written.
- Keep it under 90 seconds. Export at 1080 × 1920 (phone) or 1920 × 1080 with the phone in the middle.
- When done, put the video link at the top of `README.md` and `README.ar.md`, where they say "Coming".

## Shot list

| Time | Cue | Shot (what the camera shows) | Caption (English) |
| --- | --- | --- | --- |
| 0:00 to 0:04 | 1 | **Opening.** If you have it, a real clip of the train at Liwa Station (with permission, no faces). If not, the app's **My train** screen with its moving desert. | Passenger trains reached Liwa on 30 November 2026. |
| 0:04 to 0:09 | 2 | The same, or a slow zoom on the empty road outside. | After the train, taxis come from about 65 km away. |
| 0:09 to 0:14 | 3 | The **My train** screen. | No festival bus is confirmed. And the train home won't wait. |
| 0:14 to 0:20 | 4 | Tap **15:30** under "My train arrives" and **19:20** under "My train home leaves". | Liwa by Train: type two times from your ticket. |
| 0:20 to 0:27 | 5 | Tap **Plan my day**. Scroll slowly through the stops. | It plans places that are open, and gets you back 30 minutes before your train. |
| 0:27 to 0:34 | 6 | Stop on the taxi estimate, then on the big **leave by** time. | It shows what taxis may cost. And, loudly: when to leave. |
| 0:34 to 0:42 | 7 | Open `?demo=1`, then **Plan my day**, **Start my day**, and ▶ **Play the day**. The countdown runs. | On the day, Now counts down to your next move. |
| 0:42 to 0:48 | 8 | Let it play until the screen says **Leave now**. | Leave now. Right on time. |
| 0:48 to 0:56 | 9 | Drag the slider back to the start (this resets the day). Press **Running late +15**. The first stop moves 15 minutes later; "Leave for the train" stays the same. | Running late? The stops move. The time to leave for the train never does. |
| 0:56 to 1:03 | 10 | Swipe down and turn on **airplane mode**. Reload the app. It opens. (Open the app once with signal before recording.) | No signal in the desert? It still works. |
| 1:03 to 1:08 | 11 | Tap **عربي**. The whole screen flips to Arabic, right to left. | No account. No tracking. No location. English and Arabic. |
| 1:08 to 1:15 | 12 | Open [the Visitor Board demo](https://muhammadbt99.github.io/TatweerHackathon-Track2/stage.html?demo=1). On the phone side, plan the day, tap **I'm coming**, then **Send**. The cafe's screen flips in the new visitor. | Tap "I'm coming", and the cafe's screen shows you are on the way. |
| 1:15 to 1:21 | 13 | On the phone side, press **Start my day** and drag the time slider past 15:30 (the cafe can only mark a visit after the train gets in). On the cafe side, tap **They came**. | When you arrive, the cafe taps "They came": a real visit we can count. |
| 1:21 to 1:26 | 14 | `evidence/test-plan.md` on GitHub, scrolled to "Our claim". | Not yet tested with real people. Our test plan is in the repo. |
| 1:26 to 1:30 | 15 | End card: the app's icon and the link, big. | Try it: muhammadbt99.github.io/TatweerHackathon-Track2 |

**Check each shot in the real app before you film it.** Button names come from `js/words.js` on 13 Dec 2026. If a merged feature changes a screen, film what the app really shows.

## Optional shots, once these features are merged

Swap one of these in only if it is live on the site. Keep the total at 90 seconds by shortening shots 1 to 3.

- **Which train should I buy?** On My train, show the comparison: which train pair fits the festival. Good after shot 4.
- **Calendar alarms.** On My day, tap the calendar button and show the two alarms in the phone's calendar. Good after shot 6.
- **Ready offline badge.** Show it before airplane mode in shot 10.

If you swap a shot, change the same cue in **both** `.srt` files, so they stay in step.

## After recording

1. Upload it where judges can watch without signing in (for example an unlisted video, or a file in the repo if it is small).
2. Add the English and Arabic caption files to the upload.
3. A fluent Arabic speaker checks [video-captions.ar.srt](video-captions.ar.srt) (it is a draft).
4. Put the link at the top of both READMEs.
