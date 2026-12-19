// The day to show a driver: which places are on it, before the day and while it runs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { data, trip } from "./fixtures/data.js";

globalThis.location ??= new URL("http://localhost/"); // some screens read the address when they load
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { driverDay } = await import("../js/help.js");
const { usePretendClock } = await import("../js/clock.js");
const { startDay, markLeft } = await import("../js/live.js");

// farm: there 647, leave 677. cafe: there 683, leave 713. Leave by 782. Train 830.
const at = (minutes) => usePretendClock(() => Date.parse(`${trip().date}T00:00:00+04:00`) + minutes * 60000);
const ids = (app) => driverDay(app)?.stops.map((s) => s.id);

test("on My day it is the whole plan, and nothing when there is no plan to show", () => {
	const app = { screen: "day", day: null, trip, order: ["farm", "cafe"], data: { plan: data() } };
	assert.deepEqual(ids(app), ["farm", "cafe"]);
	assert.equal(driverDay({ ...app, order: [] }), null);
	assert.equal(driverDay({ ...app, trip: () => null }), null);
});

test("on Now a place stays until you have reached it, then it is gone", () => {
	const app = { screen: "now", day: startDay(trip(), ["farm", "cafe"], data()) };
	at(600);
	assert.deepEqual(ids(app), ["farm", "cafe"], "before the train is in");
	app.day = markLeft(app.day, 636, data());
	at(637);
	assert.deepEqual(ids(app), ["farm", "cafe"], "on the way to the farm");
	at(660);
	assert.deepEqual(ids(app), ["cafe"], "at the farm");
	at(800);
	assert.deepEqual(ids(app), [], "only the way back is left");
});
