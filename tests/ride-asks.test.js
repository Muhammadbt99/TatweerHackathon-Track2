// "We need a ride": what leaves the phone, which rows drivers see; and the owner's what-if sum.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { knownTrain, askOf, askRide, askRows, dropOldAsk, EXAMPLE_ASKS } from "../js/ride-asks.js";
import { RULES } from "../js/rules.js";
import { worth } from "../js/worth.js";

const trip = { date: "2026-12-19", station: "liwa", arrive: 930, depart: 1160, people: 4, backBefore: 30 };

test("an ask holds the day, station, train and people, and nothing else", async () => {
	assert.deepEqual(askOf(trip), { date: "2026-12-19", station: "liwa", train: 930, people: 4 });
	const sent = [];
	globalThis.fetch = async (url, o) => { sent.push([url, o.method, JSON.parse(o.body)]); return { ok: true, json: async () => ({ ok: true }) }; };
	assert.equal(await askRide(trip), true);
	assert.match(sent[0][0], /^api\/rides\/[0-9a-f]{32}$/);
	assert.deepEqual(sent[0].slice(1), ["PUT", askOf(trip)]);
	globalThis.fetch = async () => { throw new Error("offline"); };
	assert.equal(await askRide(trip), false);
});

test("drivers see coming trains, soonest first; a train that came in over 30 minutes ago goes", () => {
	const at = (h, m) => Date.UTC(2026, 11, 19, h - 4, m); // UAE time
	const rows = [{ date: "2026-12-20", train: 560 }, { date: "2026-12-19", train: 1005 }, { date: "2026-12-19", train: 930 }];
	const trains = list => list.map(r => `${r.date.slice(-2)} ${r.train}`);
	assert.deepEqual(trains(askRows(rows, at(16, 0))), ["19 930", "19 1005", "20 560"]);
	assert.deepEqual(trains(askRows(rows, at(16, 1))), ["19 1005", "20 560"]);
	assert.deepEqual(askRows(rows, at(12, 0), () => false), [], "a train we do not know never shows");
	assert.ok(EXAMPLE_ASKS.every(a => a.cars >= Math.ceil(a.people / RULES.taxiSeats)));
});

test("a car has the same number of seats on the server as in the app", () => {
	const py = readFileSync(new URL("../visits.py", import.meta.url), "utf8");
	assert.equal(Number(py.match(/^CAR_SEATS = (\d+)/m)[1]), RULES.taxiSeats);
});

test("what it is worth: visitors, times the owner's share, times the owner's sale", () => {
	assert.deepEqual(worth({ visitors: 15000, inHundred: 2, sale: "25" }), { customers: 300, money: 7500 });
	for (const sale of ["", "0", "-5", "abc", "999999"]) assert.equal(worth({ visitors: 15000, inHundred: 1, sale }).money, null, sale);
	assert.deepEqual(worth({ visitors: 0, inHundred: 5, sale: "25" }), { customers: 0, money: 0 });
});

test("a changed trip takes the old ask back; the same trip keeps it", async () => {
	const kept = new Map(), calls = [];
	globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
	globalThis.fetch = async (url, o) => { calls.push(o.method); return { ok: true, json: async () => ({ ok: true }) }; };
	await askRide(trip);
	assert.equal(await dropOldAsk(trip), false);
	assert.deepEqual(calls, ["PUT"]);
	assert.equal(await dropOldAsk({ ...trip, arrive: 1005 }), true);
	assert.deepEqual(calls, ["PUT", "DELETE"]);
	assert.equal(await dropOldAsk(trip), false, "nothing left to take back");
	delete globalThis.localStorage;
});

test("only a train that runs that day can be asked for", () => {
	const trains = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url), "utf8")).trains;
	const ask = { date: "2026-12-19", station: "liwa", train: 930 };
	assert.equal(knownTrain(trains, ask), true);
	assert.equal(knownTrain(trains, { ...ask, train: 931 }), false);
	assert.equal(knownTrain(trains, { ...ask, date: "2030-01-01" }), false);
});
