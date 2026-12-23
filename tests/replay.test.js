// "Will it get you back for your train?": every pair of trains in the timetable, planned and then driven more slowly.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { shape } from "../js/data.js";
import { trainWindows } from "../js/gaps.js";
import { comfyPlan, suggestPlan } from "../js/planner.js";
import { backAt, countOnTime, EARLY, planPairs, replay, SLOWER } from "../js/replay.js";
import { WORDS } from "../js/words.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const data = shape(...["stations", "places", "rides", "drive-times"].map(read));
const planned = [...planPairs(data)];

test("every pair of trains is counted once, and its plan is the one the app shows", () => {
	assert.ok(planned.length > 0);
	assert.equal(planned.length, trainWindows(data).length);
	assert.ok(planned.every((p) => p.all === planned.length));
	for (const { trip, stops } of planned.slice(0, 40)) {
		const plan = suggestPlan(trip, data.plan);
		assert.deepEqual(stops, plan && comfyPlan(trip, plan.order, data.plan).stops);
	}
});

test("as planned, every plan is back in time; slower drives never make it better", () => {
	const counts = SLOWER.map((slower) => countOnTime(planned, data.drives, slower));
	assert.equal(counts[0].onTime, planned.filter((p) => p.stops).length);
	for (const [i, c] of counts.entries()) {
		assert.equal(c.pairs, planned.length);
		if (i) assert.ok(c.onTime <= counts[i - 1].onTime, `${SLOWER[i]}% slower`);
	}
	assert.deepEqual(replay(data, 25), counts[SLOWER.indexOf(25)]);
});

test("one trip by hand: drives, stays, waiting, and exactly 20 minutes early still counts", () => {
	const drives = { safetyFactor: 1, minutes: { "s|a": 20, "a|b": 10, "s|b": 30 } };
	// off the train at 600, out by 615, at a by 635, there 60 min, at b by 705 but it opens at 710, 30 min, then 30 back: 770
	const stops = [{ id: "a", begin: 635, leave: 695 }, { id: "b", begin: 710, leave: 740 }];
	const p = (depart) => ({ trip: { station: "s", arrive: 600, depart }, stops });
	assert.equal(backAt(p(790), drives, 0), 770);
	assert.equal(backAt(p(790), drives, 50), 615 + 30 + 60 + 15 + 30 + 45);
	assert.deepEqual(countOnTime([p(770 + EARLY), p(770 + EARLY - 1), { ...p(900), stops: null }], drives, 0), { pairs: 3, onTime: 1 });
});

test("the words say the same rule as the code", () => {
	for (const lang of ["en", "ar"]) {
		assert.match(WORDS[lang].proof.rule, new RegExp(`\\b${EARLY}\\b`));
		assert.match(WORDS[lang].proof.rule, new RegExp(`\\b${Math.round((data.drives.safetyFactor - 1) * 100)}%`));
	}
});
