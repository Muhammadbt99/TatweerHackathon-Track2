// Saved places: kept on the phone, and preferred in a new day only when they fit.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const box = new Map();
globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: k => box.delete(k) };
const { SAVED_WORDS, isSaved, savedIds, savedPlaces, toggleSaved } = await import("../js/saved.js");
const { withSaved } = await import("../js/saved-plan.js");
const { comfyPlan, suggestPlan } = await import("../js/planner.js");

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const data = { places: read("places").places, drives: read("drive-times") };
const trip = { station: "liwa", date: "2027-01-10", people: 2, backBefore: 0, arrive: 600, depart: 960, by: "car", start: "town-liwa" };

test("saved and taken out again, the newest first, with a name for a place we may not know later", () => {
	assert.equal(toggleSaved("almaha-cafe", { en: "Almaha Cafe", ar: "مقهى المها" }), true);
	assert.equal(toggleSaved("0123456789abcdef", "Honey"), true);
	assert.deepEqual(savedIds(), ["0123456789abcdef", "almaha-cafe"]);
	assert.equal(savedPlaces()[0].name, "Honey");
	assert.equal(toggleSaved("almaha-cafe"), false);
	assert.equal(isSaved("almaha-cafe"), false);
});

test("something broken in the storage is left out", () => {
	box.set("liwa.saved", JSON.stringify([{ id: 5 }, null, { id: "x", name: "X" }]));
	assert.deepEqual(savedIds(), ["x"]);
	box.set("liwa.saved", '"no"');
	assert.deepEqual(savedIds(), []);
});

test("a saved place that fits comes into the day; one that does not, or is unknown, changes nothing", () => {
	const order = suggestPlan(trip, data).order, out = data.places.filter(p => p.nearestStation === "liwa" && p.status !== "closed" && !order.includes(p.id)).map(p => p.id);
	const taken = out.filter(id => withSaved(trip, order, [id], data).includes(id));
	assert.ok(taken.length > 0);
	for (const id of taken) assert.ok(comfyPlan(trip, withSaved(trip, order, [id], data), data).ok, id);
	assert.deepEqual(withSaved(trip, order, ["somewhere-else"], data), order);
	assert.deepEqual(withSaved({ ...trip, depart: 610 }, [], out, data), []);
});

test("one saved place never pushes out another", () => {
	const order = suggestPlan(trip, data).order, got = withSaved(trip, order, [...order, ...data.places.map(p => p.id)], data);
	assert.ok(order.every(id => got.includes(id)));
});

test("both languages have the same words", () => assert.deepEqual(Object.keys(SAVED_WORDS.en), Object.keys(SAVED_WORDS.ar)));
