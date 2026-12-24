// A ride from anywhere: what is offered, what is sent and kept, and what a driver sees.
import assert from "node:assert/strict";
import { test } from "node:test";
import { usePretendClock } from "../js/clock.js";
import { RIDE_WORDS, askRides, asksOf, backTimes, finishRides, myRides, rideDays, rideSlots, takeRideBack, tripRows, tryAgain, withMine } from "../js/any-ride.js";

const DATE = "2026-12-26", when = (time, date = DATE) => Date.parse(`${date}T${time}:00+04:00`);
const FORM = { from: "liwa-station", to: "tal-moreeb", date: DATE, at: 960, people: 5, back: 1500 };

// A phone's storage, and a server that answers what the test says. `calls` is what reached it.
function phone(answers) {
	const kept = new Map(), calls = [];
	globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) };
	globalThis.fetch = async (url, { method, body }) => {
		const status = answers.length ? answers.shift() : 200;
		calls.push([method, url.split("/").at(-1), body && JSON.parse(body)]);
		if (status === "offline") throw new Error("offline");
		return { ok: status === 200, status, json: async () => ({ ok: status === 200 }) };
	};
	usePretendClock(() => when("12:00"));
	return { kept, calls };
}

test("there and back are two asks, and a way back after midnight is the next day's", () => {
	assert.deepEqual(asksOf(FORM), [
		{ from: "liwa-station", to: "tal-moreeb", at: 960, date: DATE, people: 5 },
		{ from: "tal-moreeb", to: "liwa-station", at: 60, date: "2026-12-27", people: 5 }]);
	assert.equal(asksOf({ ...FORM, back: null }).length, 1);
	assert.deepEqual([backTimes(960)[0], backTimes(960).at(-1)], [990, 1620]);
});

test("only days and half hours still to come", () => {
	assert.equal(rideSlots(DATE, when("15:31"))[0], 960);
	assert.equal(rideSlots(DATE, when("16:00"))[0], 960);
	assert.equal(rideSlots("2026-12-27", when("15:31")).length, 48);
	assert.equal(rideDays(when("23:45"))[0], "2026-12-27", "nothing is left today");
});

test("each way has its own number, kept before sending, and taking one back leaves the other", async () => {
	const { calls } = phone([]);
	assert.equal(await askRides(FORM), "ok");
	const [there, back] = myRides();
	assert.notEqual(there.id, back.id);
	assert.deepEqual(calls.map(c => c.slice(0, 2)), [["PUT", there.id], ["PUT", back.id]]);
	assert.deepEqual(calls[0][2], { from: "liwa-station", to: "tal-moreeb", at: 960, date: DATE, people: 5 }, "nothing else leaves the phone");
	assert.equal(await takeRideBack(there.id), "ok");
	assert.deepEqual(myRides().map(a => a.id), [back.id]);
});

test("no signal: the ask stays, and trying again uses the same number", async () => {
	const { calls } = phone(["offline"]);
	assert.equal(await askRides({ ...FORM, back: null }), "offline");
	assert.equal(myRides()[0].sent, false);
	assert.equal(await tryAgain(myRides()[0].id), "ok");
	assert.equal(calls[0][1], calls[1][1]);
	assert.equal(myRides()[0].sent, true);
});

test("take it back with no signal is finished later", async () => {
	phone([200, "offline"]);
	await askRides({ ...FORM, back: null });
	assert.equal(await takeRideBack(myRides()[0].id), "offline");
	assert.equal(myRides()[0].gone, true);
	await finishRides();
	assert.deepEqual(myRides(), []);
});

test("a refused ask is not kept, and the other way still is", async () => {
	phone([200, 429]);
	assert.equal(await askRides(FORM), "refused");
	assert.deepEqual(myRides().map(a => a.from), ["liwa-station"]);
});

test("with nowhere to keep the number, nothing is sent", async () => {
	const { calls } = phone([]);
	globalThis.localStorage.setItem = () => { throw new Error("blocked"); };
	assert.equal(await askRides(FORM), "refused");
	assert.equal(calls.length, 0);
});

test("yesterday's asks and broken storage are forgotten", async () => {
	const { kept } = phone([]);
	await askRides(FORM);
	assert.equal(myRides(when("09:00", "2026-12-27")).length, 1, "the way back is that day's");
	assert.deepEqual(myRides(when("09:00", "2026-12-28")), []);
	for (const bad of ["{", "5", "null", '[null, {"id":"x"}]']) { kept.set("qadimoon.rides", bad); assert.deepEqual(myRides(), []); }
});

test("a driver sees rides to come, soonest first, until half an hour after", () => {
	const trip = (date, at) => ({ date, at, from: "a", to: "b", people: 1, cars: 1, groups: 1 });
	const trips = [trip("2026-12-27", 30), trip(DATE, 1000), trip(DATE, 900), trip(DATE, 870), trip("2026-12-25", 1410)];
	assert.deepEqual(tripRows(trips, when("15:30")).map(r => r.at), [900, 1000, 30]);
	assert.deepEqual(tripRows(trips, when("00:10", "2026-12-27")).map(r => r.at), [30]);
	assert.deepEqual(tripRows(undefined, when("15:30")), [], "a server from before has no trips");
});

test("the demo counts your group in: the list goes up by it", () => {
	const row = { date: DATE, at: 960, from: "liwa-station", to: "tal-moreeb", people: 9, cars: 3, groups: 3 };
	assert.deepEqual(withMine([row], asksOf({ ...FORM, people: 4, back: 1200 })), [{ ...row, people: 13, cars: 4, groups: 4 },
		{ date: DATE, at: 1200, from: "tal-moreeb", to: "liwa-station", people: 4, cars: 1, groups: 1 }]);
	assert.equal(row.people, 9);
});

test("both languages have the same words", () => assert.deepEqual(Object.keys(RIDE_WORDS.ar), Object.keys(RIDE_WORDS.en)));
