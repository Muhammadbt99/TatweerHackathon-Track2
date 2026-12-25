// Scores claim 1 exactly as evidence/test-plan.md says, from the board's daily totals.
//
//   node scripts/claim1.js                          reads evidence/visits-days.csv
//   node scripts/claim1.js visits-days-palm-cafe.csv another.csv --place palm-cafe
//
// Make the file with  python serve.py --counts > evidence/visits-days.csv  on the board's server,
// or with "Download counts" on the cafe's board. Either way it holds counts only: no names, no phones.
//
// The rule was written before any testing (13 Dec 2026, commit 650de58):
//   1. "They came" visits ÷ all taps must be at least 40%. A cancelled tap counts, as a tap that did not come.
//   2. On-time visits ÷ "They came" visits must be at least 70%. On time is within 20 minutes either side of
//      the time on the board (the last time sent before the cafe tapped "They came").
// It passes only if both hold. Under 10 taps it is "too few taps to judge". Days after 3 January 2027
// (the end of the published timetable) are left out, and anything before then is an interim result.
// Stage and audience taps are never in the file: the server leaves them out of every total.

import { readFileSync } from "node:fs";
import { isMain } from "./main.js";
import { readTable } from "./csv.js";

export const CAME_AT_LEAST = 40; // percent
export const ON_TIME_AT_LEAST = 70; // percent
export const FEWEST_TAPS = 10;
export const LAST_DAY = "2027-01-03";
export const FILE = "evidence/visits-days.csv";

// The same columns visits.py and js/visits.js write. A blank in the last four: a day before we kept them.
// `scanned` came later still (25 Dec 2026): how many of those who came were confirmed by their own scan. It is told, never scored.
const COUNTS = ["expected", "people", "came"];
const KEPT_LATER = ["arrived", "on_time", "on_time_first", "cancelled"];
const COLUMNS = ["date", "place", ...COUNTS, ...KEPT_LATER];

const whole = (text) => (/^\d+$/.test(text) ? Number(text) : null);

// The sheets, checked, as one list of days. Problems must be fixed before anyone quotes a number.
export function readDays(sheets) {
	const days = [], problems = [], seen = new Set();
	for (const { name, text } of sheets) {
		const { columns, rows } = readTable(text);
		const missing = COLUMNS.filter((c) => !columns.includes(c));
		if (missing.length) { problems.push(`${name}: no column ${missing.join(", ")}`); continue; }
		for (const row of rows) {
			const where = `${name} line ${row.line}`;
			const day = { date: row.date, place: row.place, known: true };
			if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date)) problems.push(`${where}: date "${row.date}" should look like 2026-12-19`);
			if (!/^[a-z0-9-]{1,60}$/.test(row.place)) problems.push(`${where}: place "${row.place}" should be a place id`);
			for (const c of COUNTS) if ((day[c] = whole(row[c])) === null) problems.push(`${where}: ${c} "${row[c]}" should be a whole number`);
			for (const c of KEPT_LATER) {
				day[c] = whole(row[c]);
				if (row[c] === "") day.known = false;
				else if (day[c] === null) problems.push(`${where}: ${c} "${row[c]}" should be a whole number or blank`);
			}
			day.scanned = whole(row.scanned ?? "");
			if (row.scanned && day.scanned === null) problems.push(`${where}: scanned "${row.scanned}" should be a whole number or blank`);
			if (day.scanned !== null && day.arrived !== null && day.scanned > day.arrived) problems.push(`${where}: more scanned (${day.scanned}) than came (${day.arrived})`);
			const checkable = day.known && [...COUNTS, ...KEPT_LATER].every((c) => day[c] !== null);
			if (checkable && day.arrived > day.expected) problems.push(`${where}: more visits came (${day.arrived}) than taps still on (${day.expected})`);
			if (checkable && Math.max(day.on_time, day.on_time_first) > day.arrived) problems.push(`${where}: more on time than came`);
			if (day.came !== null && day.people !== null && day.came > day.people) problems.push(`${where}: more people came (${day.came}) than were expected (${day.people})`);
			if (row.extra) problems.push(`${where}: more cells than columns`);
			const key = `${row.date}|${row.place}`;
			if (seen.has(key)) problems.push(`${where}: ${row.place} on ${row.date} is in the sheets twice, so it would count twice`);
			seen.add(key);
			days.push(day);
		}
	}
	return { days, problems };
}

const share = (part, whole) => (whole ? Math.round((100 * part) / whole) : null);
const sum = (days, c) => days.reduce((n, d) => n + d[c], 0);

// One place's claim 1. result: "pass", "fail", "too few" or "not tested".
export function scorePlace(days, place) {
	const mine = days.filter((d) => d.place === place);
	const counted = mine.filter((d) => d.known && d.date <= LAST_DAY);
	const taps = sum(counted, "expected") + sum(counted, "cancelled");
	const arrived = sum(counted, "arrived");
	const onTime = sum(counted, "on_time");
	const dates = counted.map((d) => d.date).sort();
	const came = share(arrived, taps), punctual = share(onTime, arrived);
	let result = "fail";
	if (taps === 0) result = "not tested";
	else if (taps < FEWEST_TAPS) result = "too few";
	else if (came >= CAME_AT_LEAST && punctual !== null && punctual >= ON_TIME_AT_LEAST) result = "pass";
	return {
		place, taps, arrived, onTime, onTimeFirst: sum(counted, "on_time_first"), cancelled: sum(counted, "cancelled"),
		scanned: sum(counted, "scanned"),
		came, punctual, punctualFirst: share(sum(counted, "on_time_first"), arrived), result,
		first: dates[0] ?? null, last: dates.at(-1) ?? null, days: counted.length,
		unknown: mine.filter((d) => !d.known).length, afterEnd: mine.filter((d) => d.known && d.date > LAST_DAY).length,
	};
}

export function scoreAll(days, place = null) {
	const places = place ? [place] : [...new Set(days.map((d) => d.place))].sort();
	return places.map((p) => scorePlace(days, p));
}

const RESULT = {
	pass: "PASS: both numbers hold.",
	fail: "FAIL: at least one number is below its line.",
	"too few": `TOO FEW TAPS TO JUDGE: under ${FEWEST_TAPS} taps. Not a pass.`,
	"not tested": "NOT TESTED: no taps yet.",
};
const mark = (value, line) => (value === null ? "" : value >= line ? "  (meets it)" : "  (below it)");

export function report(scores, problems = [], today = new Date(Date.now() + 4 * 3600000).toISOString().slice(0, 10)) {
	const lines = ["Claim 1: do \"I'm coming\" taps turn into real visits, on time? (rules: evidence/test-plan.md)"];
	if (!scores.length) lines.push("", RESULT["not tested"], "There are no rows yet. No partner cafe has a board with taps.");
	for (const s of scores) {
		lines.push("", `${s.place}${s.first ? `, ${s.first} to ${s.last} (${s.days} day${s.days === 1 ? "" : "s"})` : ""}`);
		lines.push(`  Taps:              ${s.taps}${s.cancelled ? ` (${s.cancelled} cancelled, which count as not coming)` : ""}`);
		lines.push(`  They came:         ${s.arrived}${s.came === null ? "" : ` = ${s.came}% of taps; needs at least ${CAME_AT_LEAST}%${mark(s.came, CAME_AT_LEAST)}`}`);
		lines.push(`  On time (±20 min): ${s.onTime}${s.punctual === null ? "" : ` = ${s.punctual}% of those who came; needs at least ${ON_TIME_AT_LEAST}%${mark(s.punctual, ON_TIME_AT_LEAST)}`}`);
		if (s.punctualFirst !== null) lines.push(`  For information, not part of the claim: ${s.punctualFirst}% came within 20 minutes of the FIRST time they sent.`);
		if (s.scanned) lines.push(`  For information: ${s.scanned} of the ${s.arrived} who came scanned the cafe's live code themselves; the rest are the cafe's tap only.`);
		lines.push(`  ${RESULT[s.result]}`);
		if (s.unknown) lines.push(`  Left out: ${s.unknown} day(s) closed before the board kept arrival times.`);
		if (s.afterEnd) lines.push(`  Left out: ${s.afterEnd} day(s) after ${LAST_DAY}, the end of the published timetable.`);
		if (s.result !== "not tested" && today <= LAST_DAY) lines.push(`  Interim: the final result is on ${LAST_DAY}. Publish it pass or fail.`);
	}
	if (scores.length > 1) lines.push("", "Claim 1 is about one partner cafe. Quote that cafe's lines, not a mix.");
	if (problems.length) lines.push("", "Problems in the sheet (fix these before quoting any number):", ...problems.map((p) => `  - ${p}`));
	return lines.join("\n");
}

function main(args) {
	const at = args.indexOf("--place");
	const place = at >= 0 ? args[at + 1] : null;
	const files = args.filter((a, i) => !a.startsWith("--") && (at < 0 || i !== at + 1));
	const sheets = files.length ? files.map((file) => ({ name: file, text: readFileSync(file, "utf8") }))
		: [{ name: FILE, text: readFileSync(new URL(`../${FILE}`, import.meta.url), "utf8") }];
	const { days, problems } = readDays(sheets);
	console.log(report(scoreAll(days, place), problems));
	return problems.length ? 1 : 0;
}

if (isMain(import.meta.url)) process.exitCode = main(process.argv.slice(2));
