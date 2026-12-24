// Runs the gap map (js/gaps.js) on our real data and writes the evidence for claim 2.
//
//   node scripts/gaps.js           write evidence/gaps.md and evidence/gaps.json   (npm run gaps)
//   node scripts/gaps.js --check   write nothing; exit 1 if the committed files differ from a fresh run
//
// Deterministic: no clock, no randomness, keys in a fixed order. The same data always gives the same files,
// and tests/gaps.test.js fails if the committed files are stale.

import { readFileSync, writeFileSync } from "node:fs";
import { isMain } from "./main.js";
import { shape } from "../js/data.js";
import { gapMap, plannerDays, dayType, NEAR, SLOT } from "../js/gaps.js";
import { RULES, daylightOn } from "../js/rules.js";
import { clockText } from "../js/time.js";
import { runsOn } from "../js/planner.js";

const ROOT = new URL("../", import.meta.url);
export const FILES = { md: "evidence/gaps.md", json: "evidence/gaps.json" };
const OTHER_REACHES = [45, 60]; // "nearby" stretched, to show how much the ranking depends on it

export function readData(root = ROOT) {
	const json = (name) => JSON.parse(readFileSync(new URL(`data/${name}.json`, root), "utf8"));
	const data = shape(...["stations", "places", "rides", "drive-times"].map(json));
	// shops that might be open, but have no map position: the gap map names them, the planner never sees them
	const extra = JSON.parse(readFileSync(new URL("evidence/gap-checks.json", root), "utf8")).places, minutes = { ...data.drives.minutes };
	for (const { id, driveAs } of extra) {
		for (const [pair, n] of Object.entries(data.drives.minutes)) {
			if (pair.split("|").includes(driveAs)) minutes[pair.split("|").map((x) => (x === driveAs ? id : x)).join("|")] = n;
		}
		minutes[`${driveAs}|${id}`] = 0;
	}
	return { ...data, places: [...data.places, ...extra], drives: { ...data.drives, minutes } };
}

// ---------- words for the tables (English: evidence/ is in English, the page speaks both) ----------

const NEED = { food: "Food and drink", shop: "Shop", do: "Something to do", nothing: "Nothing at all" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (date) => `${Number(date.slice(8))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
const hours = (g) => `${clockText(g.start)}–${clockText(g.end)}`;
const needs = (list) => list.map((n, i) => (i ? NEED[n].toLowerCase() : NEED[n])).join(", ");

function words(data, map) {
	const place = (id) => data.places.find((p) => p.id === id);
	const area = (id) => map.areas.find((a) => a.id === id);
	const station = (id) => data.stations.find((s) => s.id === id)?.name.en ?? id;
	const areaName = (id) => `**${area(id).town.en}** (${station(area(id).station)} station): ${area(id).draws.map((p) => place(p).name.en).join(" · ")}`;
	// "09:20 → 19:20, 21:20, 00:55"; several trains in are separated by ";"
	const trains = (pairs) => [...new Set(pairs.map((p) => p.arrive))]
		.map((a) => `${clockText(a)} → ${pairs.filter((p) => p.arrive === a).map((p) => clockText(p.depart)).join(", ")}`).join("; ");
	const days = (d) => `${d.n} days, ${day(d.first)} – ${day(d.last)} (${d.sunThu ?? 0} Sun–Thu, ${d.friSat ?? 0} Fri–Sat)`;
	const unchecked = (g) => (g.dependsOnUnchecked
		? `**Hours unconfirmed:** ${g.maybe.map((id) => place(id).name.en).join(" · ")} might be open the whole time`
		: g.maybe.length ? `Sure. Might be smaller: ${g.maybe.map((id) => place(id).name.en).join(" · ")} (hours unconfirmed)` : "Sure");
	return { place, area, areaName, station, trains, days, unchecked };
}

// ---------- gaps.md ----------

function table(rows, w) {
	const out = [
		"| # | Area, and what draws visitors there | Nothing open for | Hours | Train windows | Trains (in → home) | Days | Checked? |",
		"| --- | --- | --- | --- | --- | --- | --- | --- |",
	];
	for (const g of rows) {
		out.push(`| ${g.rank} | ${w.areaName(g.area)} | ${needs(g.needs)} | ${hours(g)} | ${g.windows} | ${w.trains(g.pairs)} | ${w.days(g.days)} | ${w.unchecked(g)} |`);
	}
	return out;
}

function also(rows, w) {
	return rows.flatMap((g) => g.related.map((r) => `- Row ${g.rank} also: ${needs(r.needs).toLowerCase()} near ${w.area(r.area).town.en}, ${hours(r)}, ${r.windows} train windows on ${r.days} days${r.dependsOnUnchecked ? " (hours unconfirmed)" : ""}.`));
}

export function buildMarkdown(data, map, others, planner) {
	const w = words(data, map);
	const total = map.windows.total;
	const season = `${day(map.dates[0])} ${map.dates[0].slice(0, 4)} to ${day(map.dates.at(-1))} ${map.dates.at(-1).slice(0, 4)}`;
	const festival = data.places.find((p) => p.kind === "festival" && p.validFrom);
	const lines = [
		"# Gap map: where would a stall sell?",
		"",
		"<!-- Written by `npm run gaps` (scripts/gaps.js) from data/. Do not edit by hand: tests/gaps.test.js fails if it differs from a fresh run. -->",
		"",
		"## Dead hours: nothing to eat, drink or buy",
		"",
		...table(map.top, w),
		"",
	];
	if (map.top.length < 3) {
		lines.push(`**Only ${map.top.length} row${map.top.length === 1 ? "" : "s"}.** Our data shows ${map.top.length} separate dead hour${map.top.length === 1 ? "" : "s"} to eat, drink or buy. We do not split one gap into several rows to make three.`, "");
	}
	lines.push(...also(map.top, w), "");
	lines.push(
		"Claim 2 in [test-plan.md](test-plan.md) uses the first rows of the dead-hours table above as its top 3. Its question asks only about places to eat, drink or buy, so gaps in things to do are in their own table below, outside the claim.",
		"",
		"## Hours to confirm",
		"",
		"These places have no confirmed hours. If one is open during a gap, that row gets smaller or goes away. We confirm them before the check with locals (see [gap-check.md](gap-check.md)).",
		"",
		...[...new Set([...map.top, ...map.todo].flatMap((g) => g.maybe))].sort().map((id) => {
			const rows = [...map.top.map((g) => [g, ""]), ...map.todo.map((g) => [g, "do "])].filter(([g]) => g.maybe.includes(id)).map(([g, k]) => `${k}${g.rank}`);
			return `- **${w.place(id).name.en}** (row${rows.length > 1 ? "s" : ""} ${rows.join(", ")}): ${w.place(id).hoursNote?.en ?? "no published hours"}`;
		}),
		"",
		"## Nothing to do (outside claim 2)",
		"",
		...table(map.todo, w),
		"",
		...also(map.todo, w),
		"",
		"## How we worked it out",
		"",
		`- **We count train windows, not people.** A train window is one date and one pair of trains (in, and home that night). There are ${total} in our data: ${Object.entries(map.windows.byStation).map(([s, n]) => `${n} at ${w.station(s)}`).join(", ")}, over ${map.dates.length} dates, ${season}. ${map.windows.byTimetable.launch ?? 0} of them are from the launch timetable (one train each way, before 10 December), the rest from the festival timetable. Nobody publishes how many people get off at Liwa. Each train can carry up to 400 passengers (Etihad Rail, \`er-capacity\` in [docs/sources.md](../docs/sources.md)). That is a ceiling, and we never multiply it into a number of people.`,
		`- **Free time** is from ${RULES.leaveStation} minutes after the train gets in (out of the station) until ${RULES.backBefore} minutes before the train home: the planner's own rules (\`js/rules.js\`). To be in an area, take off the drive there and back. Drive times are a map route plus 25% (\`data/drive-times.json\`), not measured.`,
		`- **Nearby** means up to ${NEAR} minutes' drive each way: half of the ${RULES.extraDrive} minutes of extra driving the planner accepts to eat or wait less (\`RULES.extraDrive\`).`,
		`- **Open** means a place the planner may suggest, open at some minute of the half hour by its listed hours. ${festival ? `${festival.name.en} counts only from ${festival.hours.sun[0][0]}, and only from ${day(festival.validFrom)} to ${day(festival.validTo)}.` : ""} Forts and dunes count in daylight only (until ${daylightOn(map.dates[0])[1]}). We look in ${SLOT}-minute steps, and a gap is a run of half hours with nothing open.`,
		"- **Hours unconfirmed:** a place with status `check`, or with no published hours, never counts as open. It is named in the last column. If it might be open at every half hour of a gap, the row says **Hours unconfirmed** and comes after the gaps we are sure of.",
		"- **Which windows fit a gap:** the visitor can be in the area for at least one whole half hour of it, on a date when every half hour of it is dead. Days with the same opening hours give the same gap. A gap of the same kind at overlapping hours, in an area a short drive away, is folded into the bigger row (\"also\"), so nothing is counted twice.",
		`- **Sun–Thu and Fri–Sat:** ${map.dayTypesDiffer ? "the dead hours differ, so the page has a day filter." : "the dead hours are the same in our data while visitors are about, so the page has no day filter."}`,
		"- **The planner:** the gap map uses the planner's own rules (which trains pair up, when people must be back, which places it may suggest, opening hours), for every train pair on every date. It does not run the planner's search for every day; the table at the end does that for two dates, as a check.",
		"",
		"## How far would \"nearby\" have to stretch?",
		"",
		"| Row | Nearest place that is open during the gap | Each way |",
		"| --- | --- | --- |",
		...[...map.top, ...map.todo.map((g) => ({ ...g, rank: `do ${g.rank}` }))].map((g) => (g.nearest
			? `| ${g.rank} | ${w.place(g.nearest.id).name.en} | ${g.nearest.minutes} min |`
			: `| ${g.rank} | none open anywhere for this station's visitors | – |`)),
		"",
		...others.map(({ reach, map: m }) => `With "nearby" at ${reach} minutes each way, the dead hours to eat, drink or buy are: ${m.top.length ? m.top.map((g) => `${g.rank}. ${needs(g.needs).toLowerCase()} near ${m.areas.find((a) => a.id === g.area).town.en}, ${hours(g)}, ${g.windows} windows`).join("; ") : "none"}.`),
		"",
		"## What the planner itself suggests",
		"",
		"Our planner's suggested day for every train pair on one festival Friday or Saturday, and one Sunday to Thursday. \"Waiting\" is time spent staying on because the next place is not open yet.",
		"",
		"| Date | Station | Trains | Suggested day | Waiting |",
		"| --- | --- | --- | --- | --- |",
		...planner.map((d) => `| ${day(d.date)} (${dayType(d.date) === "friSat" ? "Fri–Sat" : "Sun–Thu"}) | ${w.station(d.station)} | ${clockText(d.arrive)} → ${clockText(d.depart)} | ${d.stops.map((s) => `${w.place(s.id).name.en} ${clockText(s.begin)}–${clockText(s.leave)}`).join(" → ") || "nothing fits"} | ${d.idle} min${d.other ? `; a busier day drives ${d.other.extraDrive} min more` : ""} |`),
		"",
		"## What we don't know",
		"",
		"- **How many people.** No passenger numbers are published, so a gap that fits 96 train windows may have few visitors in it, or many.",
		"- **Drive times are estimates:** a map route plus 25%, not driven by us (see `drive-check.csv`).",
		"- **Places we have not added.** A shop or café that is not in `data/places.json` makes a dead hour look worse than it is. That is why claim 2 asks locals first.",
		"- **Hours from listings.** Most opening hours come from business listings, not from the owners.",
		"- **Things you have already seen.** A fort counts as something to do all day, even after you have seen it.",
		"",
		"## Every gap, by place",
		"",
		"| Area | Nothing open for | Hours | Train windows | Days | Checked? |",
		"| --- | --- | --- | --- | --- | --- |",
		...map.areas.flatMap((a) => map.gaps.filter((g) => g.area === a.id).sort((x, y) => x.start - y.start || x.need.localeCompare(y.need))
			.map((g) => `| ${a.town.en} | ${NEED[g.need]} | ${hours(g)} | ${g.windows} | ${w.days(g.days)} | ${w.unchecked(g)} |`)),
		"",
	);
	return lines.join("\n");
}

// ---------- gaps.json ----------

const brief = (g) => ({
	rank: g.rank, area: g.area, station: g.station, needs: g.needs, start: clockText(g.start), end: clockText(g.end),
	startMinutes: g.start, endMinutes: g.end, trainWindows: g.windows,
	busiest: { at: clockText(g.busiest.at), trainWindows: g.busiest.n },
	trains: g.pairs.map((p) => ({ in: clockText(p.arrive), home: clockText(p.depart), trainWindows: p.n })),
	days: g.days, dependsOnUnchecked: g.dependsOnUnchecked, notChecked: g.maybe, nearestOpen: g.nearest,
	also: g.related.map((r) => ({ ...r, start: clockText(r.start), end: clockText(r.end) })),
});

export function buildJson(data, map, others, planner) {
	return {
		about: "The gap map: hours when train visitors could be in an area with nothing of a kind open nearby. Counts are TRAIN WINDOWS (one date and one pair of trains), not people. Written by npm run gaps; do not edit.",
		method: {
			slotMinutes: SLOT, nearbyMinutesEachWay: NEAR, leaveStation: RULES.leaveStation, backBefore: RULES.backBefore,
			extraDrive: RULES.extraDrive, daylight: daylightOn(map.dates[0]), driveSafetyFactor: data.drives.safetyFactor,
		},
		dataChecked: data.checked,
		season: { first: map.dates[0], last: map.dates.at(-1), dates: map.dates.length },
		trainWindows: map.windows,
		dayTypesDiffer: map.dayTypesDiffer,
		areas: map.areas.map((a) => ({ id: a.id, station: a.station, town: a.town, places: a.places, draws: a.draws, nearby: a.near, driveIn: a.in, driveOut: a.out })),
		deadHours: map.top.map(brief),
		nothingToDo: map.todo.map(brief),
		overall: map.overall.map(brief),
		otherReaches: others.map(({ reach, map: m }) => ({ nearbyMinutesEachWay: reach, deadHours: m.top.map(brief) })),
		gaps: map.gaps.map((g) => ({ ...brief({ ...g, needs: [g.need], related: [] }), rank: undefined })),
		strips: map.strips.map((s) => ({ area: s.area, need: s.need, cells: s.cells.map((c) => [clockText(c.at), c.present, c.dead]) })),
		plannerCheck: planner.map((d) => ({ ...d, arrive: clockText(d.arrive), depart: clockText(d.depart),
			stops: d.stops.map((s) => ({ id: s.id, begin: clockText(s.begin), leave: clockText(s.leave) })),
			other: d.other && { ...d.other, stops: d.other.stops.map((s) => ({ id: s.id, begin: clockText(s.begin), leave: clockText(s.leave) })) } })),
	};
}

// The two dates the planner check uses: the first festival day of each day type.
export function checkDates(data, dates) {
	const festival = data.places.filter((p) => p.kind === "festival");
	const on = dates.filter((d) => festival.some((p) => runsOn(p, d)));
	return ["friSat", "sunThu"].map((t) => on.find((d) => dayType(d) === t)).filter(Boolean);
}

export function buildEvidence(data = readData()) {
	const map = gapMap(data);
	const others = OTHER_REACHES.map((reach) => ({ reach, map: gapMap(data, { reach }) }));
	const planner = checkDates(data, map.dates).flatMap((d) => plannerDays(data, d));
	return {
		md: buildMarkdown(data, map, others, planner),
		json: `${JSON.stringify(buildJson(data, map, others, planner), null, 2)}\n`,
		map,
	};
}

function main() {
	const fresh = buildEvidence();
	if (process.argv.includes("--check")) {
		const stale = Object.entries(FILES).filter(([kind, file]) => {
			try { return readFileSync(new URL(file, ROOT), "utf8") !== fresh[kind]; } catch { return true; }
		}).map(([, file]) => file);
		console.log(stale.length ? `Out of date: ${stale.join(", ")}. Run npm run gaps.` : "Gap map evidence is up to date.");
		return stale.length ? 1 : 0;
	}
	for (const [kind, file] of Object.entries(FILES)) writeFileSync(new URL(file, ROOT), fresh[kind]);
	console.log(`Wrote ${FILES.md} and ${FILES.json}.`);
	for (const g of fresh.map.top.slice(0, 5)) {
		console.log(`  ${g.rank}. ${needs(g.needs)} near ${fresh.map.areas.find((a) => a.id === g.area).town.en}, ${hours(g)}: fits ${g.windows} train windows${g.dependsOnUnchecked ? " (hours unconfirmed)" : ""}`);
	}
	return 0;
}

if (isMain(import.meta.url)) process.exitCode = main();
