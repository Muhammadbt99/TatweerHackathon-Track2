// Brings our Liwa train times up to date from Etihad Rail's own timetable feed, by itself, every day.
// The website's publish job runs it (.github/workflows/pages.yml) and publishes the refreshed
// data/stations.json, so the app always plans with the trains that really run. It never touches the repo.
//
//   node scripts/refresh-trains.js            reads the next 28 days and rewrites data/stations.json
//
// A train the feed lists keeps its id and its first date, and runs to the last date the feed lists it.
// A new train is added. A train the feed has stopped listing ends yesterday. Past days are left alone,
// so the demo's Saturday and the gap map keep their trains. If the feed cannot be read, nothing changes.

import { readFileSync, writeFileSync } from "node:fs";
import { isMain } from "./main.js";
import { addDays, dubaiDate, weekdayAt } from "../js/time.js";
import { STATIONS, fetchDay } from "./check-trains.js"; // the same feed, read with three tries a day

export const DAYS = 28;
const key = (t) => `${t.fromStation} ${t.departs} ${t.toStation} ${t.arrives}`;

// The trains the feed's answer for one day lists between our stations: { fromStation, departs, toStation, arrives }.
export function feedList(answer) {
	return (answer?.trains ?? [])
		.filter((t) => STATIONS[t.departure_station] && STATIONS[t.arrival_station])
		.map((t) => ({ fromStation: STATIONS[t.departure_station], departs: t.departure_time.slice(11, 16), toStation: STATIONS[t.arrival_station], arrives: t.arrival_time.slice(11, 16) }));
}

// trains: ours; days: [{ date, list }] from `today` on, one per day read. → the new train list.
export function refresh(trains, days, today) {
	const seen = new Map(); // key → { train, dates }
	for (const { date, list } of days) for (const t of list) {
		const k = key(t);
		if (!seen.has(k)) seen.set(k, { train: t, dates: [] });
		seen.get(k).dates.push(date);
	}
	const lastRead = days.at(-1).date;
	const ours = new Set(Object.values(STATIONS));
	const out = trains.map((t) => {
		if (!ours.has(t.fromStation) || !ours.has(t.toStation)) return t; // the feed does not list the stop at Madinat Zayed
		const got = seen.get(key(t));
		if (!got) return t.validTo >= today ? { ...t, validTo: addDays(today, -1) } : t; // stopped: ends yesterday
		seen.delete(key(t));
		// A weekday goes only if the feed skipped it before this train's last listed day. In its last week the days
		// that have already been are not in the feed any more, and past dates still need them (the demo's Saturday).
		const last = got.dates.at(-1), skipped = new Set(days.filter(({ date }) => date <= last && !got.dates.includes(date)).map((d) => weekdayAt(d.date)));
		const listed = new Set(got.dates.map((d) => weekdayAt(d)));
		const weekdays = ORDER.filter((d) => listed.has(d) || (!skipped.has(d) && (t.weekdays ?? ORDER).includes(d)));
		return {
			...t, validFrom: t.validFrom < today ? t.validFrom : got.dates[0], validTo: got.dates.at(-1) === lastRead && t.validTo > lastRead ? t.validTo : got.dates.at(-1),
			weekdays,
			confidence: "official", sourceIds: [...new Set([...(t.sourceIds ?? []), "er-feed"])],
		};
	}).filter((t) => t.validFrom <= t.validTo);
	for (const { train, dates } of seen.values()) {
		out.push({
			id: `${train.toStation === "liwa" ? "out" : "back"}-${train.departs.replace(":", "")}-${dates[0]}`,
			...train, validFrom: dates[0], validTo: dates.at(-1), weekdays: sortDays([...new Set(dates.map((d) => weekdayAt(d)))]),
			confidence: "official", sourceIds: ["er-feed"],
		});
	}
	return out;
}

const ORDER = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const sortDays = (list) => ORDER.filter((d) => list.includes(d));

if (isMain(import.meta.url)) {
	const file = new URL("../data/stations.json", import.meta.url);
	const stations = JSON.parse(readFileSync(file, "utf8"));
	const today = dubaiDate(Date.now());
	const days = [];
	for (let i = 0; i < DAYS; i++) {
		const date = addDays(today, i);
		days.push({ date, list: feedList(await fetchDay(date)) });
	}
	if (!days.some((d) => d.list.length)) throw new Error("the feed lists no Liwa trains at all: keeping ours");
	stations.trains = refresh(stations.trains, days, today);
	stations.checked = today;
	writeFileSync(file, JSON.stringify(stations, null, 1) + "\n"); // in place: on the server only this file can be written
	console.log(`Trains refreshed from the feed, ${today} to ${days.at(-1).date}: ${stations.trains.length} trains.`);
}
