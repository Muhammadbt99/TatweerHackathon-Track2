// A place's own link: the day is planned around that place, or we say there is no time for it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { shape } from "../js/data.js";
import { goalLink, withGoal } from "../js/goal.js";
import { comfyPlan, inTheDark, suggestPlan } from "../js/planner.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));
const data = shape(...["stations", "places", "rides", "drive-times"].map(read));
const trip = { station: "liwa", date: "2026-12-26", people: 2, backBefore: 30, arrive: 15 * 60 + 30, depart: 21 * 60 + 20 };
const near = data.places.filter((p) => p.nearestStation === "liwa" && p.status !== "closed");

test("the place is in the day, and the day still gets back in time", () => {
	const order = suggestPlan(trip, data.plan).order;
	let fitted = 0;
	for (const { id } of near) {
		const got = withGoal(trip, order, id, data.plan);
		if (!got) continue;
		fitted++;
		assert.ok(got.order.includes(id));
		assert.ok(comfyPlan(trip, got.order, data.plan).ok, id);
		assert.deepEqual([...got.dropped, ...got.order.filter((x) => x !== id || order.includes(id))].sort(), [...order].sort());
	}
	assert.ok(fitted >= 3);
});

test("no time for it: null, never a plan that misses the train", () => {
	assert.equal(withGoal({ ...trip, depart: trip.arrive + 60 }, [], "tal-moreeb", data.plan), null);
});

test("the link holds the place and nothing else", () => {
	assert.equal(goalLink("almaha-cafe", "https://example.com/business.html?lang=ar#rides"), "https://example.com/?go=almaha-cafe");
});

test("the festival stays when it can, and no fort is newly pushed into the dark", () => {
	const late = { ...trip, arrive: 18 * 60 + 40, depart: 24 * 60 + 55 };
	assert.ok(withGoal(late, suggestPlan(late, data.plan).order, "almaha-cafe", data.plan).order.includes("liwa-village"));
	const long = { ...trip, depart: 24 * 60 + 55 }, order = suggestPlan(long, data.plan).order;
	const byId = new Map(data.places.map((p) => [p.id, p]));
	const dark = (list) => inTheDark(comfyPlan(long, list, data.plan), byId, long.date);
	for (const { id, kind } of near.filter((p) => !["fort", "dunes"].includes(p.kind))) {
		const got = withGoal(long, order, id, data.plan);
		if (got) assert.ok(dark(got.order).every((x) => dark(order).includes(x)), `${id} ${kind}`);
	}
});

test("a cafe's own link never sends people to another cafe", () => {
	const kind = new Map(data.places.map((p) => [p.id, p.kind]));
	for (const [arrive, depart] of [[930, 1160], [1005, 1280], [930, 1280], [840, 1300]]) {
		const day = { ...trip, arrive, depart }, got = withGoal(day, suggestPlan(day, data.plan).order, "sables-cafe-liwa", data.plan);
		assert.deepEqual(got.order.filter((x) => kind.get(x) === "cafe"), ["sables-cafe-liwa"], `${arrive}`);
	}
});
