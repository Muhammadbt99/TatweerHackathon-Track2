# Gap check: do locals recognise the dead hours? (claim 2)

**Frozen list: commit `1b065a9`, 24 December 2026.** The log below had no answers in it on that day.

| Row | Area | Nothing open for | Hours |
| --- | --- | --- | --- |
| 1 | Mezaira'a, Liwa | Shop | 22:00–00:00 |
| 2 | Liwa desert (Tal Moreeb, the festival) | Food and drink, shop | 10:30–16:00 |

**What changed on the day we froze it.** We ran the list again that morning, after moving Liwa Station to its real position. The rows and hours stayed the same. Then we found a listing for a supermarket in Mezaira'a, Spar Liwa, open until midnight. So row 1, which used to say "Sure", now says "Hours unconfirmed". Row 2 already did, because of the food trucks.

**If either place turns out to be open** before the first conversation, we run the list again and freeze it again here, with the new date and commit. After the first conversation, the list does not change, and we report what we learned next to the result.

## The claim and its failure line

Decided before asking anyone, word for word from [test-plan.md](test-plan.md). We do not write a second one.

> At least 3 of 5 local owners or residents confirm, without being prompted, at least 2 of the gap map's top 3 "dead hours".

> **It passes if** at least 3 of the 5 people each confirm at least 2 of the top 3. **It fails if** fewer than 3 do. If we talk to fewer than five people, we say how many and do not call it a pass.

## What "top 3" means when the table has two rows

The dead-hours table in [gaps.md](gaps.md) has 2 rows. We do not split one gap into several rows to make three.

Decision: **check the rows we have, and say so.** If the frozen table has 3 or more rows, use the first 3 as written. If it has fewer, a person confirms only by naming **every** row, which is stricter than "2 of 3". The pass line stays at 3 of 5 people. We do not split a gap to make more rows, and we do not add "things to do" rows, because the open question asks about eating, drinking and buying.  Date: **13 Dec 2026**, before anyone was asked.

## Before you freeze the list: check these first

The gap map must never claim a gap that one phone call could disprove. Before freezing the list:

1. Check every place under **"Hours to confirm"** in [gaps.md](gaps.md). Today that includes the **Liwa Walk food trucks at Tal Moreeb**. One unofficial guide says they are open 09:00 to 02:00, which would erase row 2. Ask the festival organisers or the festival app which trucks trade before 16:00 on a weekday.
2. Ask one person in Mezaira'a whether any shop is open after 22:00 that is not in `data/places.json`, such as a grocery or a petrol station shop. Row 1 rests on our list of shops, which is short. Start with **Spar Liwa**: one listing says it is open until midnight, which would erase row 1. The ADNOC station in Mezaira'a is listed as open 24 hours; ask if it has a shop.
3. Put what you learn into `data/places.json`, with a source in `docs/sources.md`. Then run `npm run gaps`, commit, and only then write the frozen commit above.

Checking places is fine. Asking a local about the gap map is not, until the protocol below.

## The protocol: ask first, show second

1. **Who.** Five adults who run a business in Liwa or live there. Not team members, and not their families. Only the first five, in time order, count. We log any others too.
2. **No names.** Write the role only ("cafe owner, Mezaira'a"), never a name or phone number. Anyone may stop at any time.
3. **Do not show the app or the map first.** Read out the same open question to everyone:
   > On a day when the train brings visitors to Liwa, at what times, and in which areas, would a visitor find nothing open nearby to eat, drink or buy?
4. **Write the answer down word for word** in `named_before_shown`. No hints. Do not name any place or time. "Anything else?" is the only follow-up allowed.
5. **Only then show the map**, and write what they say in `notes`. That part never counts toward the claim.
6. **Marking.** A second team member, who did not hear the conversation, reads each written answer next to the frozen top 3. An answer confirms a row if it names the same area (the area named in gaps.md) **and** a time that overlaps its hours. The marker writes the row numbers in `top3_named`. They set `matched` to `y` if two or more rows were named (or every row, when the frozen table has fewer than 3), otherwise `n`.

## The log

One row per person in [gap-check.csv](gap-check.csv), in the order you spoke to them:

| Column | What goes in it |
| --- | --- |
| `date` | Like 2026-12-20 |
| `who` | Role only, never a name: "cafe owner, Mezaira'a", "resident, Liwa" |
| `area` | Where they live or work |
| `named_before_shown` | Their answer to the open question, word for word, before seeing anything |
| `top3_named` | Filled in by the marker: which rows of the frozen top 3 the answer names, like `1,2`, or `none` |
| `matched` | `y` if `top3_named` has 2 or more rows, otherwise `n` |
| `notes` | What they said after seeing the map. This never counts. |

The row that starts with `#` is an example. It is not a real person and never counts.

