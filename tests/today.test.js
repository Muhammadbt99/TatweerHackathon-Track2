// The front desk's sheet: which day it is for, when guests leave, what is open.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { deskTrains, nearestFuel, openToday, sheetDay } from "../js/today.js";

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const { trains } = read("stations"), { places } = read("places");

test("after midnight the sheet is still last night's, until it is too late for the 00:55", () => {
	assert.deepEqual(sheetDay(trains, "liwa", "2026-12-25", 20), { date: "2026-12-24", minutes: 1460 });
	assert.deepEqual(sheetDay(trains, "liwa", "2026-12-25", 20, 15), { date: "2026-12-25", minutes: 20 });
	assert.deepEqual(sheetDay(trains, "liwa", "2026-12-25", 56), { date: "2026-12-25", minutes: 56 });
});

test("too late for the last train home: the next day's sheet, not one with every train crossed out", () => {
	const x = (fromStation, toStation, departs, arrives) => ({ fromStation, toStation, departs, arrives, validFrom: "2027-01-04", validTo: "2027-01-20" });
	const few = [x("liwa", "abu-dhabi", "19:35", "20:58"), x("abu-dhabi", "liwa", "14:40", "16:03")];
	assert.equal(sheetDay(few, "liwa", "2027-01-12", 18 * 60 + 40, 15).date, "2027-01-12");
	const next = sheetDay(few, "liwa", "2027-01-12", 20 * 60, 15);
	assert.equal(next.date, "2027-01-13");
	assert.ok(deskTrains(few, "liwa", next.date, 15, next.minutes).home.every(r => !r.gone));
	assert.equal(sheetDay(few, "liwa", "2027-01-20", 20 * 60, 15).date, "2027-01-20", "no timetable after it: stay");
});

test("each train home says when to leave the hotel, and which ones it is too late for", () => {
	const { home } = deskTrains(trains, "liwa", "2026-12-24", 15, 20 * 60);
	assert.deepEqual(home.at(-1), { leave: 1440 + 10, train: 1440 + 55, gone: false });
	assert.ok(home[0].gone);
});

test("only places with known hours that day, and the festival only while it runs", () => {
	const ids = date => openToday(places, "liwa", date).map(p => p.id);
	assert.ok(ids("2026-12-24").includes("almaha-cafe") && !ids("2026-12-24").includes("zorba-snacks") && ids("2026-12-24").includes("liwa-village"));
	assert.ok(!ids("2026-12-24").includes("latte-cafe"), "that one is in Madinat Zayed");
	assert.ok(!ids("2026-12-24").includes("liwa-walk"), "not confirmed");
	assert.ok(!ids("2027-01-05").includes("liwa-village"));
});

test("the map's places to eat are on the sheet when we know their hours, and the nearest fuel is for guests with a car", () => {
	const eat = [...read("eat-hours").places, { id: "node/1", name: { en: "No hours" }, kind: "cafe", station: "liwa" }];
	const ids = openToday(places, "liwa", "2026-12-26", eat).map(p => p.id);
	assert.ok(ids.includes("asmaa") && ids.includes("saddle") && !ids.includes("node/1"));
	assert.equal(new Set(ids).size, ids.length, "nobody twice");
	const fuel = nearestFuel(read("essentials").places, read("stations").stations.find(s => s.id === "liwa"));
	assert.equal(fuel.name.en, "ADNOC");
	assert.equal(Math.round(fuel.km), 3);
	assert.equal(nearestFuel([], { id: "liwa", lat: 23, lon: 53 }), null);
});
