// Checks that our data files fit together, so a new station, place or ride can be added as data
// alone and still be safe. Every fact must point to a row in docs/sources.md.
//
//   node scripts/check-data.js     prints "Data OK" or every problem, and exits 1 if there is one
//
// The rules (our own, written down in docs/scalability.md):
//   - every sourceId is a row in docs/sources.md
//   - every place has a date it was checked, a station we know, and a drive time from that station
//   - every train runs between stations we know, with a first and last date
//   - a ride may only say "confirmed" with an official source or at least two sources
//   - every station people can pick gets a real plan, so a new station is proven, not just listed

import { readFileSync } from "node:fs";
import { isMain } from "./main.js";
import { shape } from "../js/data.js";
import { suggestPlan } from "../js/planner.js";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const RIDE_STATUS = ["confirmed", "reported", "planned"];
const TRAIN_CONFIDENCE = ["official", "reported"];
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

// The ids in docs/sources.md, and which of them are marked "(official)".
export function readSources(markdown) {
	const ids = new Set(), official = new Set();
	for (const line of markdown.split("\n")) {
		const found = /^\| `([^`]+)` \|/.exec(line);
		if (!found) continue;
		ids.add(found[1]);
		if (/\(official\)/.test(line)) official.add(found[1]);
	}
	return { ids, official };
}

const hasDrive = (drives, a, b) => typeof (drives.minutes[`${a}|${b}`] ?? drives.minutes[`${b}|${a}`]) === "number";

export function checkData({ stations, places, rides, drives, sources, eat, eatHours, essentials, fares, tours }) {
	const problems = [];
	const say = (text) => problems.push(text);
	const { ids, official } = readSources(sources);
	const stationIds = new Set(stations.stations.map((s) => s.id));
	const cite = (what, list) => {
		if (!Array.isArray(list) || !list.length) return say(`${what} has no sourceIds`);
		for (const id of list) if (!ids.has(id)) say(`${what} cites "${id}", which is not in docs/sources.md`);
	};

	for (const s of stations.stations) {
		if (!["open", "coming"].includes(s.status)) say(`station ${s.id}: status should be open or coming`);
		if (s.status === "open" && (typeof s.lat !== "number" || typeof s.lon !== "number")) say(`station ${s.id}: an open station needs lat and lon`);
	}
	if (stations.stationRules) cite("stationRules", stations.stationRules.sourceIds);
	for (const e of places.events ?? []) cite(`event ${e.name?.en}`, e.sourceIds);
	if (eat) cite("eat.json", eat.sourceIds);
	if (eatHours) cite("eat-hours.json", eatHours.sourceIds);
	if (essentials) cite("essentials.json", essentials.sourceIds);
	if (fares) cite("fares.json", fares.sourceIds);
	if (tours) cite("tours.json", tours.sourceIds);
	for (const x of tours?.tours ?? []) if (!x.name?.en || !x.name?.ar || !/^https:/.test(x.url) || typeof x.pickup !== "boolean") say(`tour ${x.id}: needs both names, a link and pickup`);

	for (const t of stations.trains) {
		const what = `train ${t.id}`;
		if (!stationIds.has(t.fromStation) || !stationIds.has(t.toStation)) say(`${what}: unknown station`);
		if (!DATE.test(t.validFrom ?? "") || !DATE.test(t.validTo ?? "") || t.validFrom > t.validTo) say(`${what}: needs validFrom and validTo, in order`);
		if (!TRAIN_CONFIDENCE.includes(t.confidence)) say(`${what}: confidence should be official or reported`);
		if (t.weekdays !== undefined && (!Array.isArray(t.weekdays) || !t.weekdays.length || t.weekdays.some((d) => !WEEKDAYS.includes(d)))) {
			say(`${what}: weekdays should be a list such as ["mon"]`);
		}
		if (t.confidence === "official" && !t.sourceIds?.some((id) => official.has(id))) say(`${what}: says official but has no official source`);
		cite(what, t.sourceIds);
	}

	for (const p of places.places) {
		const what = `place ${p.id}`;
		if (!DATE.test(p.lastChecked ?? "")) say(`${what}: needs lastChecked like 2026-12-10`);
		if (!stationIds.has(p.nearestStation)) say(`${what}: nearestStation "${p.nearestStation}" is not a station`);
		else if (!hasDrive(drives, p.nearestStation, p.id)) say(`${what}: no drive time from ${p.nearestStation}`);
		if (typeof p.localOwned !== "boolean" && p.localOwned !== null) say(`${what}: localOwned should be true, false or null`);
		if (typeof p.ownerAgreed !== "boolean") say(`${what}: ownerAgreed should be true or false`);
		cite(what, p.sourceIds);
	}

	for (const r of rides.rides) {
		const what = `ride ${r.id}`;
		if (!RIDE_STATUS.includes(r.status)) say(`${what}: status should be ${RIDE_STATUS.join(", ")}`);
		for (const s of r.stations ?? []) if (!stationIds.has(s)) say(`${what}: unknown station ${s}`);
		if (!DATE.test(r.lastChecked ?? "")) say(`${what}: needs lastChecked`);
		if (r.status === "confirmed" && !(r.sourceIds?.some((id) => official.has(id)) || r.sourceIds?.length >= 2)) {
			say(`${what}: "confirmed" needs an official source or two sources; one unofficial source means "reported"`);
		}
		cite(what, r.sourceIds);
	}

	cite("drive-times", drives.sourceIds);
	if (!drives.method?.en || !drives.method?.ar) say("drive-times: method needs both en and ar, as the app shows it in both");
	const known = new Set([...stationIds, ...places.places.map((p) => p.id)]);
	for (const pair of Object.keys(drives.minutes)) {
		for (const end of pair.split("|")) if (!known.has(end)) say(`drive ${pair}: "${end}" is not a station or place`);
	}
	return problems;
}

// Proof that the planner is not Liwa-only: every station you can pick in the app must get a plan
// with at least one place on an ordinary day out (10:00 to 18:00, first day of the timetable).
export function planEveryStation({ stations, places, rides, drives }) {
	const data = shape(stations, places, rides, drives);
	const date = stations.trains.map((t) => t.validFrom).sort()[0];
	return data.stations.filter((s) => s.status === "open").map((s) => {
		const plan = suggestPlan({ station: s.id, date, arrive: 600, depart: 1080, backBefore: 30, people: 2 }, data.plan);
		return { station: s.id, date, order: plan?.order ?? [] };
	});
}

export function loadRepo(root = new URL("../", import.meta.url)) {
	const json = (name) => JSON.parse(readFileSync(new URL(`data/${name}.json`, root), "utf8"));
	return {
		stations: json("stations"),
		places: json("places"),
		rides: json("rides"),
		drives: json("drive-times"),
		eat: json("eat"),
		eatHours: json("eat-hours"),
		essentials: json("essentials"),
		fares: json("fares"),
		tours: json("tours"),
		sources: readFileSync(new URL("docs/sources.md", root), "utf8"),
	};
}

function main() {
	const repo = loadRepo();
	const problems = checkData(repo);
	if (problems.length) {
		console.log(`${problems.length} problem(s) in the data:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
		return 1;
	}
	const plans = planEveryStation(repo);
	const empty = plans.filter((p) => !p.order.length);
	if (empty.length) {
		console.log(`No plan from: ${empty.map((p) => p.station).join(", ")}. Every station people can pick needs places near it.`);
		return 1;
	}
	for (const p of plans) console.log(`  ${p.station}, ${p.date}, 10:00 to 18:00: ${p.order.join(" > ")}`);
	const open = repo.stations.stations.filter((s) => s.status === "open").length;
	console.log(`Data OK: ${open} open stations, ${repo.stations.trains.length} trains, ${repo.places.places.length} places, `
		+ `${repo.rides.rides.length} rides, ${Object.keys(repo.drives.minutes).length} drive times, every one with a source.`);
	return 0;
}

if (isMain(import.meta.url)) process.exitCode = main();
