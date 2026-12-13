# How to search GitHub better (for finding hackathon teams)

Written 13 December 2026 while listing every Tatweer Edition 2 repo. Each tip says what it found for us.

## 1. A plain search only looks at the name and description

Searching `tatweer` on github.com matches repo **names and descriptions** only: 248 results.
Many teams never put "tatweer" there, for example *Woven Journey* or *Nakhlati*.

**Search the README too:**

- On the website: `tatweer in:readme`
- With the `gh` command line: `gh search repos tatweer --match readme`

For `dhafra`, the README search found 192 repos against 108 by name and description.

## 2. Cut out old projects with a date

The word "tatweer" also belongs to Egyptian property companies, Saudi schools and an Algerian hackathon in 2025.
Add a date and those disappear:

- `tatweer created:>2026-11-01` (made since 1 November)
- `tatweer pushed:>2026-12-01` (changed since 1 December)

## 3. Search the place, not just the hackathon

Teams name their project after the place or the idea. These words found teams that "tatweer" missed:

`dhafra`, `al dhafra`, `liwa`, `liwa festival`, `moreeb`, `tal moreeb`, `madinat zayed`, `mirfa`, `ruwais`, `dalma`, `date palm`, `"visitors to opportunity"`

Arabic works too: `الظفرة`, `ليوا`, `تطوير`.

Some words are too common. `sila` matched 1,000+ unrelated repos (silage, Silas…), so we ignored repos found only by that word.

## 4. A search stops at 1,000 results

GitHub never returns more than 1,000 results for one search. If a search hits exactly 1,000 (ours did, for `sila`), you are missing some.
Split it into smaller date ranges, for example `created:2026-12-01..2026-12-05`, then `2026-12-06..2026-12-10`.

## 5. Code search finds repos with unhelpful names

Code search reads the text inside files, so it finds a README that says "Tatweer Hackathon Edition 2" even when the repo name says nothing.

- Website: `"Tatweer Hackathon Edition 2"`, then pick **Code** on the left (you must be signed in)
- Command line: `gh search code "Tatweer Hackathon Edition 2"`

It found `liwa-live` and `liwaloop`, which no other search found.
Its index lags behind, though, and it only returned 12 repos, so use it as an extra, not the main search.

## 6. Search topics (tags)

Some teams add tags to their repo. `topic:tatweer-hackathon`, `topic:liwa`, `topic:al-dhafra` and `topic:hackathon-2026` found `LiwaLink-Nexus` and `basira-geospatial-market-intelligence`.

## 7. Follow the people

- Teams often make **two repos**, one per track (like ours: Track1 and Track2). When you find one, open the owner's profile and look at their other repos.
- Look for live demos: the repo's website link is often `something.github.io`, `vercel.app` or `onrender.com`.

## 8. Useful combined searches (paste into github.com/search)

```
tatweer in:name,description,readme created:>2026-11-01
dhafra in:name,description,readme created:>2026-11-01
liwa in:readme created:>2026-11-01
"Track 2: Community" in:readme created:>2026-11-01
"visitors to opportunity" in:readme
```

Add `sort:updated` to see the most recently changed first.

## 9. The command line is faster for big lists

`gh search repos` can return up to 1,000 results at once as data, with `--json fullName,description,createdAt,homepage`.
That's how this list was built: about 40 searches, merged, with every README read.
