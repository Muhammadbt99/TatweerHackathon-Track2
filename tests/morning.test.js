import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { morningTrain } from "../js/morning.js";

const read = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const plan = { places: read("places").places, drives: read("drive-times") };
const line = (fromStation, toStation, departs, arrives) => ({ id: `${fromStation}${departs}`, fromStation, toStation, departs, arrives, validFrom: "2027-01-04", validTo: "2027-01-20", days: "daily" });
const trains = [...read("stations").trains, line("abu-dhabi", "liwa", "14:40", "16:03"), line("liwa", "abu-dhabi", "19:35", "20:58")];

test("the hours in Liwa after the festival, and with one morning train more", () => {
	const got = morningTrain(trains, plan, "2026-12-26");
	assert.equal(got.date, "2027-01-04");
	assert.deepEqual([got.now.stay, got.whatIf.stay], [212, 615]);
	assert.ok(got.gained.some(p => p.id === "tal-moreeb"));
	assert.ok(got.gained.every(p => p.kind !== "festival"));
});

test("no change listed: nothing is said", () => {
	assert.equal(morningTrain(read("stations").trains, plan, "2026-12-26"), null);
	assert.equal(morningTrain([], plan, "2026-12-26"), null);
});
