// Coming by car, bus, taxi or tour: a day with no train in it, in the plan and in the words.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { shape } from "../js/data.js";
import { choosePlans, driveMinutes, festivalFix, isLocalStop, openPeriods, suggestPlan } from "../js/planner.js";
import { RULES, startOf } from "../js/rules.js";
import { taxiEstimate } from "../js/rides.js";
import { readTripCode, tripCode, tripOf } from "../js/trips.js";
import { byCar, makeVisit } from "../js/visits.js";
import { WORDS, tripWords } from "../js/words.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const data = shape(...["stations", "places", "rides", "drive-times"].map(read));
const trip = { by: "car", start: "town-liwa", station: "liwa", date: "2026-12-26", people: 3, backBefore: 0, arrive: 900, depart: 1320 };

test("a car needs no time at a station: the day can run until they head home", () => {
	const plan = suggestPlan(trip, data.plan);
	assert.ok(plan.stops.length > 0);
	assert.equal(plan.leaveBy, trip.depart);
	assert.equal(plan.driveBack, 0);
});

test("a bus waits for nobody: back at the stop 10 minutes before, unless they say otherwise", () => {
	const bus = { ...trip, by: "bus", backBefore: 10 }, plan = suggestPlan(bus, data.plan);
	assert.ok(plan.back <= bus.depart - 10);
});

test("both languages have the same words by car and by bus", () => {
	for (const way of ["car", "bus"]) assert.deepEqual(Object.keys(WORDS.en.road[way]).sort(), Object.keys(WORDS.ar.road[way]).sort(), way);
	assert.deepEqual(Object.keys(WORDS.en.road.car).sort(), Object.keys(WORDS.en.road.bus).sort());
	for (const [lang, train] of [["en", /train|station/i], ["ar", /قطار|محطة/]]) assert.doesNotMatch([WORDS[lang].road.car, WORDS[lang].road.bus, WORDS[lang].towns].flatMap(Object.values).join("\n"), train);
});

test("a shared day keeps how they come, and a train trip's link has not changed", () => {
	const { by, start, station, arrive, depart } = readTripCode(tripCode(tripOf(trip, ["almaha-cafe"])));
	assert.deepEqual({ by, start, station, arrive, depart }, { by: "car", start: "town-liwa", station: "liwa", arrive: 900, depart: 1320 });
	const { by: way, start: from, ...rail } = trip;
	assert.doesNotMatch(tripCode(tripOf(rail, ["almaha-cafe"])), /w=|f=|"w"|"f"/);
});

test("“I'm coming” by road reaches the cafe as a visit off no train", () => {
	assert.ok(byCar(makeVisit({ id: "a".repeat(32), place: "almaha-cafe", trip, begin: 960, demo: false })));
	assert.equal(tripWords(trip, "trainHome", {}, "en"), "Head home");
	assert.equal(tripWords({ ...trip, by: undefined }, "trainHome", {}, "en"), WORDS.en.trainHome);
});

const places = new Map(data.plan.places.map((p) => [p.id, p]));
const DAYS = ["2026-12-26", "2026-12-28", "2027-01-12"]; // a Saturday, a Monday, and after the festival

test("a day by road has a cafe, shop or farm in it, whatever the hours, and every time in it is true", () => {
	const missing = [];
	for (const date of DAYS) for (const [by, start] of [["car", "town-liwa"], ["taxi", "town-madinat-zayed"], ["bus", undefined]]) {
		for (let arrive = 540; arrive <= 1140; arrive += 75) for (const hours of [150, 180, 230, 300, 420]) {
			const one = { by, start, station: "liwa", date, people: 2, backBefore: 0, arrive, depart: arrive + hours };
			const name = `${by} ${date} ${arrive}-${one.depart}`, plan = suggestPlan(one, data.plan);
			if (!plan) continue;
			if (!plan.stops.some((s) => isLocalStop(places.get(s.id)))) missing.push(name);
			let here = startOf(one), at = arrive;
			for (const stop of plan.stops) {
				const place = places.get(stop.id);
				assert.ok(stop.begin >= at + driveMinutes(data.plan.drives, here, stop.id), `${name}: time to drive to ${stop.id}`);
				if (place.hours) assert.ok(openPeriods(place, date, stop.begin).some(([a, b]) => a <= stop.begin && stop.leave <= b), `${name}: ${stop.id} is open`);
				assert.ok(stop.leave - stop.begin >= (place.kind === "festival" ? RULES.shortFestival : place.minutes), `${name}: long enough at ${stop.id}`);
				here = stop.id; at = stop.leave;
			}
			assert.ok(plan.back <= one.depart, `${name}: back in time`);
		}
	}
	assert.deepEqual(missing, []);
});

test("15:30 to 19:20 by car: the festival and somebody's own place, not the festival alone", () => {
	const plan = suggestPlan({ ...trip, arrive: 930, depart: 1160 }, data.plan);
	assert.ok(plan.stops.some((s) => s.id === "liwa-village"));
	assert.ok(plan.stops.some((s) => isLocalStop(places.get(s.id))));
});

test("a day by train keeps the full time everywhere, or an hour at the festival beside one local place", () => {
	const { by, start, ...rail } = trip;
	for (const date of DAYS.slice(0, 2)) for (const arrive of [560, 930, 1005]) for (const depart of [1160, 1280, 1495]) {
		const stops = suggestPlan({ ...rail, date, arrive, depart }, data.plan)?.stops ?? [];
		for (const s of stops) {
			const place = places.get(s.id), stay = s.leave - s.begin, day = `${date} ${arrive}-${depart} ${s.id}`;
			if (place.kind !== "festival" || stay >= place.minutes) assert.ok(stay >= place.minutes, day);
			else assert.ok(stay >= RULES.shortFestival && stops.some((x) => isLocalStop(places.get(x.id))), day);
		}
	}
});

test("by road we say there is no time for the festival only when an hour there does not fit", () => {
	const bus = { by: "bus", station: "liwa", date: "2026-12-26", people: 2, backBefore: 10, arrive: 930 };
	assert.equal(festivalFix({ ...bus, depart: 1160 }, data.trains, data.plan), null);
	assert.deepEqual(festivalFix({ ...bus, depart: 1020 }, data.trains, data.plan), {});
});

test("15:30 to 19:20 by bus: the festival by taxi, somebody's own place, and minutes to spare for the taxi back", () => {
	const plan = suggestPlan({ by: "bus", start: "town-liwa", station: "liwa", date: "2026-12-26", people: 2, backBefore: 10, arrive: 930, depart: 1160 }, data.plan);
	const festival = plan.stops.find((s) => s.id === "liwa-village");
	assert.ok(festival && festival.leave - festival.begin >= RULES.shortFestival);
	assert.ok(plan.stops.some((s) => isLocalStop(places.get(s.id))));
	assert.ok(plan.driveBack > 0 && plan.back + RULES.taxiWait <= 1160 - RULES.busEarly);
});

test("off a bus, a shorter festival always leaves time for the taxi, and never costs the local place", () => {
	let short = 0;
	for (const date of DAYS.slice(0, 2)) for (let arrive = 600; arrive <= 1140; arrive += 45) for (let depart = arrive + 180; depart <= arrive + 420; depart += 40) {
		const plan = suggestPlan({ by: "bus", start: "town-liwa", station: "liwa", date, people: 2, backBefore: 10, arrive, depart }, data.plan);
		const festival = plan?.stops.find((s) => s.id === "liwa-village"), name = `${date} ${arrive}-${depart}`;
		if (!festival || festival.leave - festival.begin >= places.get("liwa-village").minutes) continue;
		short++;
		assert.ok(festival.leave - festival.begin >= RULES.shortFestival, `${name}: an hour at the festival`);
		assert.ok(plan.back + RULES.taxiWait <= depart - RULES.busEarly, `${name}: the taxi back`);
		assert.ok(plan.stops.some((s) => isLocalStop(places.get(s.id))), `${name}: a local place`);
	}
	assert.ok(short > 5, "the rule is used");
});

test("no driving out to the dunes, back to town and out again when a straight day is just as good", () => {
	for (const by of ["car", "bus"]) {
		const day = { ...trip, by, date: "2026-12-25", arrive: 690, depart: 1140, backBefore: by === "bus" ? 10 : 0 };
		const ids = suggestPlan(day, data.plan).stops.map((s) => s.id);
		assert.deepEqual(ids.slice(-2), ["tal-moreeb", "liwa-village"], by); // two minutes apart, so one after the other
	}
});

test("arriving at eight, nobody sits for hours in one shop or cafe until the festival opens", () => {
	const day = { ...trip, arrive: 480, depart: 1200 }, plan = suggestPlan(day, data.plan);
	for (const s of plan.stops.filter((x) => !["tal-moreeb", "liwa-village"].includes(x.id))) assert.ok(s.leave - s.begin <= 120, `${s.id}: ${s.leave - s.begin} min`);
	assert.equal(plan.stops.at(-1).id, "liwa-village");
	assert.ok(plan.stops.length > RULES.maxPlaces);
	assert.equal(choosePlans(day, data.plan).other, null); // and no offer of a busier day
});

test("a bus that stops at the festival, for 90 minutes: the day is the festival, with no taxi", () => {
	const day = { ...trip, by: "bus", start: "liwa-village", backBefore: 10, arrive: 1020, depart: 1110 }, plan = suggestPlan(day, data.plan);
	assert.deepEqual(plan.stops.map((s) => s.id), ["liwa-village"]);
	assert.equal(taxiEstimate(day, plan, data.rides, data.drives), null);
});

test("a car in Madinat Zayed for the day goes on to the festival; a Liwa day never drives up there", () => {
	const up = { ...trip, station: "madinat-zayed", start: "town-madinat-zayed", arrive: 480, depart: 1200 };
	assert.equal(suggestPlan(up, data.plan).stops.at(-1).id, "liwa-village");
	const near = (p) => p.stops.every((s) => data.places.find((x) => x.id === s.id).nearestStation === "liwa");
	assert.ok(near(suggestPlan({ ...trip, arrive: 480, depart: 1200 }, data.plan)));
	assert.equal(tripWords(up, "arriveHere", {}, "en"), "You reach Madinat Zayed");
	assert.equal(tripWords(trip, "arriveHere", {}, "en"), "You reach Liwa");
});
