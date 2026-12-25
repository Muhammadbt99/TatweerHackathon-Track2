// The sunset at Tal Moreeb: the time for the date, and a day that ends with it only when it truly fits.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DUNE, sunsetAt, sunsetPlan, withSunset } from "../js/sunset.js";
import { SUNSET_WORDS } from "../js/sunset-day.js";
import { comfyPlan, suggestPlan } from "../js/planner.js";
import { toMinutes } from "../js/time.js";

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const data = { places: read("places").places, drives: read("drive-times") };
const trip = (arrive, depart, more = {}) => ({ station: "liwa", date: "2026-12-26", people: 2, backBefore: 30, arrive: toMinutes(arrive), depart: toMinutes(depart), ...more });
const car = (arrive, depart, more = {}) => trip(arrive, depart, { by: "car", start: "town-liwa", backBefore: 0, ...more });
const made = (t, since) => { const order = suggestPlan(t, data)?.order ?? [], got = sunsetPlan(t, order, data, since); return got && { ...got, was: order, plan: comfyPlan(t, got.order, withSunset(data, { date: t.date, minutes: got.minutes })) }; };

test("the sunset is within a minute of the published times (docs/sources.md, tad-sun-moreeb)", () => {
	for (const [date, at] of [["2026-12-10", "17:40"], ["2026-12-20", "17:44"], ["2026-12-31", "17:50"], ["2027-01-03", "17:52"], ["2027-01-31", "18:11"]]) assert.ok(Math.abs(sunsetAt(date) - toMinutes(at)) <= 1, date);
});

test("a day by car ends its daylight at the dune, and the festival stays after it", () => {
	const got = made(car("12:00", "20:00")), sun = sunsetAt("2026-12-26"), dune = got.plan.stops.find(s => s.id === DUNE);
	assert.ok(got.plan.ok);
	assert.ok(dune.begin <= sun - 25 && dune.leave === sun + 5);
	assert.deepEqual(got.dropped, []);
	assert.ok(got.order.includes("liwa-village"));
});

test("it is not offered when it does not fit: home too early, too late today, a train home, the wrong town", () => {
	assert.equal(made(car("09:00", "17:00")), null);
	assert.equal(made(car("12:00", "20:00"), 17 * 60 + 30), null);
	assert.equal(made(trip("15:30", "17:40")), null);
	assert.equal(sunsetPlan(car("12:00", "20:00", { station: "madinat-zayed", start: "town-madinat-zayed" }), [], data), null);
});

test("no more than one place gives way, and never the festival", () => {
	for (const t of [trip("15:30", "19:20"), trip("15:30", "21:20"), trip("09:20", "19:20"), car("09:00", "22:00"), car("15:00", "18:00"), car("11:30", "19:00")]) {
		const got = made(t);
		if (!got) continue;
		assert.ok(got.plan.ok && got.dropped.length <= 1 && !got.dropped.includes("liwa-village"));
		assert.ok(got.plan.back <= t.depart - t.backBefore);
	}
});

test("a place they saved never gives way to it", () => {
	const t = trip("15:30", "19:20"), got = made(t);
	assert.equal(got.dropped.length, 1);
	assert.ok(!(sunsetPlan(t, got.was, data, null, got.dropped)?.dropped ?? []).includes(got.dropped[0]));
});

test("without the choice nothing changes, and both languages have the same words", () => {
	assert.equal(withSunset(data, null), data);
	assert.deepEqual(Object.keys(SUNSET_WORDS.en), Object.keys(SUNSET_WORDS.ar));
});
