// Coming by car, bus, taxi or tour: a day with no train in it, in the plan and in the words.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { shape } from "../js/data.js";
import { suggestPlan } from "../js/planner.js";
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
