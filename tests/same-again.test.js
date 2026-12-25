// "Same as last time": the last trip on another day, with the nearest trains that really run.
import assert from "node:assert/strict";
import { test } from "node:test";
import { SAME_WORDS, sameAsLast } from "../js/same-again.js";

const run = (days, more) => ({ weekdays: days, validFrom: "2026-01-01", validTo: "2027-12-31", ...more });
const DAILY = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const trains = [
	run(DAILY, { fromStation: "abu-dhabi", toStation: "liwa", departs: "13:20", arrives: "15:30" }),
	run(["sat"], { fromStation: "abu-dhabi", toStation: "liwa", departs: "07:10", arrives: "09:20" }),
	run(DAILY, { fromStation: "liwa", toStation: "abu-dhabi", departs: "19:20", arrives: "21:30" }),
	run(["sat"], { fromStation: "liwa", toStation: "abu-dhabi", departs: "21:20", arrives: "23:30" }),
];
const form = { station: "madinat-zayed", date: "2026-12-28", arrive: "", depart: "", people: 2, backBefore: 30 }; // a Monday
const kept = { station: "liwa", date: "2026-12-19", arrive: 560, depart: 1280, people: 5, order: ["almaha-cafe"] };
const clock = { date: "2026-12-26", minutes: 600 }; // a Saturday, 10:00

test("trains that do not run that day become the nearest ones, and it says so", () => {
	const got = sameAsLast(kept, form, trains, clock);
	assert.deepEqual([got.form.station, got.form.date, got.form.arrive, got.form.depart, got.form.people, got.form.by], ["liwa", "2026-12-28", "15:30", "19:20", 5, ""]);
	assert.deepEqual(got.notes, [{ key: "moved", was: "09:20", is: "15:30" }, { key: "moved", was: "21:20", is: "19:20" }]);
});

test("the same trains, when they run: nothing to say", () => {
	const got = sameAsLast(kept, { ...form, date: "2027-01-02" }, trains, clock);
	assert.deepEqual([got.form.arrive, got.form.depart, got.notes], ["09:20", "21:20", []]);
});

test("a time that has gone today is for tomorrow", () => {
	const got = sameAsLast({ ...kept, by: "car", start: "town-liwa", arrive: 540, depart: 1200 }, { ...form, date: "2026-12-26" }, trains, clock);
	assert.deepEqual([got.form.by, got.form.start, got.form.date, got.form.arrive, got.form.depart], ["car", "town-liwa", "2026-12-27", "09:00", "20:00"]);
	assert.deepEqual(got.notes, [{ key: "tomorrow" }]);
});

test("no timetable for that day: the times stay empty, and last time's are named", () => {
	const got = sameAsLast(kept, form, [], clock);
	assert.deepEqual([got.form.arrive, got.form.depart, got.notes[0].key], ["", "", "none"]);
});

test("a coach of 40 is not 40 on a train, an old trip with no group size keeps yours", () => {
	assert.equal(sameAsLast({ ...kept, people: 40 }, form, trains, clock).form.people, 12);
	assert.equal(sameAsLast({ ...kept, people: undefined }, form, trains, clock).form.people, 2);
	assert.deepEqual(Object.keys(SAME_WORDS.en), Object.keys(SAME_WORDS.ar));
});
