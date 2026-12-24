// The front desk's sheet: which day it is for, when guests leave, what is open.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { deskTrains, openToday, sheetDay } from "../js/today.js";

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const { trains } = read("stations"), { places } = read("places");

test("after midnight the sheet is still last night's, until the 00:55 has gone", () => {
	assert.deepEqual(sheetDay(trains, "liwa", "2026-12-25", 30), { date: "2026-12-24", minutes: 1470 });
	assert.deepEqual(sheetDay(trains, "liwa", "2026-12-25", 56), { date: "2026-12-25", minutes: 56 });
});

test("each train home says when to leave the hotel, and which ones it is too late for", () => {
	const { home } = deskTrains(trains, "liwa", "2026-12-24", 15, 20 * 60);
	assert.deepEqual(home.at(-1), { leave: 1440 + 10, train: 1440 + 55, gone: false });
	assert.ok(home[0].gone);
});

test("only places with known hours that day, and the festival only while it runs", () => {
	const ids = date => openToday(places, "liwa", date).map(p => p.id);
	assert.ok(ids("2026-12-24").includes("zorba-snacks") && ids("2026-12-24").includes("liwa-village"));
	assert.ok(!ids("2026-12-24").includes("latte-cafe"), "that one is in Madinat Zayed");
	assert.ok(!ids("2026-12-24").includes("liwa-walk"), "not confirmed");
	assert.ok(!ids("2027-01-05").includes("liwa-village"));
});
