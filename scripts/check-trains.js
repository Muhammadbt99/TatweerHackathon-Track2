// Checks our Liwa train times against Etihad Rail's own timetable feed, the data behind its
// Live Schedule page (https://www.etihadrail.ae/live-schedule). A GitHub Action runs it every day
// (.github/workflows/check-trains.yml) and opens an issue when anything differs.
//
//   node scripts/check-trains.js              checks every day from today to 7 days after our last date
//   node scripts/check-trains.js --out FILE   also writes the report, in Markdown, to FILE
//
// It prints "Train times OK" or every difference, and exits 1 if there is one to fix. New trains on days
// after our timetable ends are listed but are not a fault: scripts/refresh-trains.js adds them to the
// live site by itself every day. A browser cannot read
// the feed (it allows no other sites), so the app itself never calls it: this script keeps
// data/stations.json right instead.

import { readFileSync, writeFileSync } from "node:fs";
import { isMain } from "./main.js";
import { runsOn } from "../js/planner.js";
import { addDays, dubaiDate } from "../js/time.js";

export const FEED = "https://www.etihadrail.ae/api/train-schedule";
// The feed's station names → our station ids. Only trains between these two are compared:
// the feed lists where a train starts and ends, not its stop at Madinat Zayed.
export const STATIONS = { "Liwa Station": "liwa", "Abu Dhabi Station": "abu-dhabi" };
const ours = new Set(Object.values(STATIONS));

const line = (from, departs, to, arrives) => `${from} ${departs} → ${to} ${arrives}`;
const sorted = (list) => [...new Set(list)].sort();

// The trains our data says run on `date` (the date the train leaves, as in the feed).
export function expectedOn(trains, date) {
	return sorted(trains
		.filter((t) => ours.has(t.fromStation) && ours.has(t.toStation) && runsOn(t, date))
		.map((t) => line(t.fromStation, t.departs, t.toStation, t.arrives)));
}

// The trains the feed's answer for one day lists between Liwa and Abu Dhabi.
export function feedTrains(answer) {
	return sorted((answer?.trains ?? [])
		.filter((t) => STATIONS[t.departure_station] && STATIONS[t.arrival_station])
		.map((t) => line(STATIONS[t.departure_station], t.departure_time.slice(11, 16), STATIONS[t.arrival_station], t.arrival_time.slice(11, 16))));
}

// One day: what we have that the feed does not, and the other way round.
export function compareDay(expected, listed) {
	return { missing: expected.filter((x) => !listed.includes(x)), extra: listed.filter((x) => !expected.includes(x)) };
}

// Every day from `from` to 7 days after our last date. { date, missing, extra, published } for each day that differs.
// `published` means Etihad Rail lists trains on a day after our timetable ends: a new timetable to add.
export async function checkTrains(trains, from, fetchDay) {
	const last = trains.reduce((max, t) => (t.validTo > max ? t.validTo : max), "");
	const problems = [];
	for (let date = from; date <= addDays(last, 7); date = addDays(date, 1)) {
		const { missing, extra } = compareDay(expectedOn(trains, date), feedTrains(await fetchDay(date)));
		if (missing.length || extra.length) problems.push({ date, missing, extra, published: date > last && extra.length > 0 && !missing.length });
	}
	return problems;
}

// The days someone must fix: not the ones where the live site adds the new trains by itself.
export const toFix = (problems) => problems.filter((p) => !p.published);

// The report, in Markdown, for the console and the GitHub issue.
export function report(problems, from) {
	const ok = `Train times OK: every Liwa train from ${from} matches Etihad Rail's timetable feed.`;
	if (!problems.length) return ok;
	if (!toFix(problems).length) return `${ok} The feed also lists trains on ${problems.length} day(s) after our timetable ends, from ${problems[0].date}. The live site adds those by itself.`;
	const rows = problems.map((p) => [
		`- **${p.date}**${p.published ? " (after our timetable ends: Etihad Rail has published new trains)" : ""}`,
		...p.missing.map((x) => `  - in our data, not in the feed: ${x}`),
		...p.extra.map((x) => `  - in the feed, not in our data: ${x}`),
	].join("\n"));
	return [
		`Train times differ from Etihad Rail's timetable feed on ${problems.length} day(s), checked from ${from}.`,
		"",
		...rows,
		"",
		"Fix `data/stations.json` (each train's times, `weekdays`, `validFrom` and `validTo`), run `npm run gaps`, and commit.",
		`Feed: ${FEED}?date=YYYYMMDD · Live Schedule: https://www.etihadrail.ae/live-schedule`,
	].join("\n");
}

export async function fetchDay(date) {
	const url = `${FEED}?date=${date.replaceAll("-", "")}&from=&to=&limit=100&offset=0&arrival_from_time=00%3A00%3A00`;
	for (let attempt = 1; ; attempt++) {
		try {
			const answer = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; timetable-check)", Accept: "application/json" } });
			if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
			const json = await answer.json();
			if (!Array.isArray(json.trains)) throw new Error("no trains list in the answer");
			if (json.total_trains > json.trains.length) throw new Error(`only ${json.trains.length} of ${json.total_trains} trains came back`);
			return json;
		} catch (error) {
			if (attempt === 3) throw new Error(`could not read the feed for ${date}: ${error.message}`);
			await new Promise((done) => setTimeout(done, 2000 * attempt));
		}
	}
}

if (isMain(import.meta.url)) {
	const { trains } = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url), "utf8"));
	const from = dubaiDate(Date.now());
	const problems = await checkTrains(trains, from, fetchDay);
	const text = report(problems, from);
	console.log(text);
	const out = process.argv.indexOf("--out");
	if (out > 0 && process.argv[out + 1]) writeFileSync(process.argv[out + 1], text + "\n");
	process.exitCode = toFix(problems).length ? 1 : 0;
}
