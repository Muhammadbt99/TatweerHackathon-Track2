// For people who live in Liwa: a day in Abu Dhabi and back, or the plain news that there isn't one.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cityDay, forVisit, meetTrains, nightTrain } from "../js/local-page.js";
import { homeArrives } from "../js/planner.js";
import { toMinutes } from "../js/time.js";

const { trains } = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url), "utf8"));
const extra = (from, to, departs, arrives) => ({ fromStation: from, toStation: to, departs, arrives, validFrom: "2027-01-04", validTo: "2027-01-20" });
const january = [extra("liwa", "abu-dhabi", "19:35", "20:58"), extra("abu-dhabi", "liwa", "14:40", "16:03")];

test("26 December: out at 09:40, home on the 17:20", () => {
	const day = cityDay(trains, "2026-12-26", 15);
	assert.equal(day.kind, "same");
	assert.equal(day.out.leaves, toMinutes("09:40"), "never the 00:55, which belongs to the night before");
	assert.equal(day.leave, toMinutes("08:55"));
	assert.equal(day.home.leaves, toMinutes("17:20"));
	assert.equal(day.back, toMinutes("16:50"));
	assert.equal(day.hours, 380);
});

test("one train each way: we say you can't come back the same day", () => {
	const day = cityDay(january, "2027-01-12", 15);
	assert.equal(day.kind, "night");
	assert.equal(day.homeDate, "2027-01-13");
	assert.equal(day.home.leaves, toMinutes("14:40"));
	assert.equal(cityDay(january, "2027-01-20", 15).home, null);
});

test("late today, and a day with no timetable", () => {
	assert.equal(cityDay(trains, "2026-12-26", 15, toMinutes("08:56")).out.leaves, toMinutes("19:20"));
	assert.equal(cityDay(trains, "2026-12-26", 15, toMinutes("22:00")).kind, "gone");
	assert.equal(cityDay(january, "2027-03-01", 15).kind, "none");
});

test("meeting someone: be there as the train gets in", () => {
	assert.deepEqual(meetTrains(trains, "2026-12-26", 20, toMinutes("16:00")).map((m) => m.leave), [toMinutes("16:25"), toMinutes("18:20")]);
});

test("an appointment: minutes before it, and minutes until you must be back at the station", () => {
	const day = cityDay(trains, "2026-12-29", 15);
	assert.deepEqual(forVisit(day, toMinutes("12:30")), { early: 90, late: 260 });
	assert.ok(forVisit(day, toMinutes("09:00")).early < 0);
	assert.ok(forVisit(day, toMinutes("17:00")).late < 0);
	assert.equal(forVisit(cityDay(january, "2027-01-12", 15), toMinutes("22:00")).late, null);
});

test("when the train home gets to Abu Dhabi, also after midnight", () => {
	const trip = { station: "liwa", date: "2026-12-26", depart: toMinutes("21:20") };
	assert.equal(homeArrives(trip, trains), toMinutes("22:40"));
	assert.equal(homeArrives({ ...trip, depart: 24 * 60 + 55 }, trains), toMinutes("02:15"));
	assert.equal(homeArrives({ ...trip, depart: toMinutes("20:00") }, trains), null);
});

test("late in the evening the 00:55 is still offered, also just after midnight", () => {
	const at = toMinutes("22:15"), night = nightTrain(trains, "2026-12-24", 15, at);
	assert.equal(cityDay(trains, "2026-12-24", 15, at).kind, "gone");
	assert.deepEqual([night.leaves, night.leave], [1440 + 55, 1440 + 10]);
	assert.equal(nightTrain(trains, "2026-12-25", 15, 5).leaves, 55, "00:05: tonight's own train");
	assert.equal(nightTrain(trains, "2026-12-25", 15, 20).leaves, 1440 + 55, "00:20: too late for it, so the next one");
	assert.equal(nightTrain(january, "2027-01-12", 15), null);
});
