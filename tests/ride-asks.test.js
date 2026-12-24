// "We need a ride": what leaves the phone, which rows drivers see; and the owner's what-if sum.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { askFeed, driverRows, knownTrain, takeBack, askOf, askRide, askRows, dropOldAsk, readRide, rideText, withRide, EXAMPLE_ASKS } from "../js/ride-asks.js";
import { usePretendClock } from "../js/clock.js";
import { RULES } from "../js/rules.js";
import { readPrice, worth } from "../js/worth.js";

const trip = { date: "2026-12-19", station: "liwa", arrive: 930, depart: 1160, people: 4, backBefore: 30 };

const store = () => { const kept = new Map(); globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }; return kept; };

test("an ask holds the day, station, train and people, and nothing else", async () => {
	assert.deepEqual(askOf(trip), { date: "2026-12-19", station: "liwa", train: 930, people: 4 });
	const sent = [];
	globalThis.fetch = async (url, o) => { sent.push([url, o.method, JSON.parse(o.body)]); return { ok: true, json: async () => ({ ok: true }) }; };
	assert.equal(await askRide(trip), "ok");
	assert.match(sent[0][0], /^api\/rides\/[0-9a-f]{32}$/);
	assert.deepEqual(sent[0].slice(1), ["PUT", askOf(trip)]);
	globalThis.fetch = async () => { throw new Error("offline"); };
	assert.equal(await askRide(trip), "offline");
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
	usePretendClock(() => Date.UTC(2026, 11, 19, 8));
	const kept = store(), calls = [];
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

// A pretend server that can lose its answers: it does what was asked, but the phone never hears.
function server() {
	const rows = new Map(), s = { rows, lose: false, down: false };
	globalThis.fetch = async (url, o) => {
		if (s.down) throw new Error("offline");
		const id = url.split("/").pop();
		if (o.method === "PUT") rows.set(id, JSON.parse(o.body)); else rows.delete(id);
		if (s.lose) throw new Error("timeout");
		return { ok: true, status: 200, json: async () => ({ ok: true }) };
	};
	return s;
}

test("a lost answer and a second tap count the group once, and it can still be taken back", async () => {
	usePretendClock(() => Date.UTC(2026, 11, 19, 8));
	store();
	const s = server();
	s.lose = true;
	assert.equal(await askRide(trip), "offline");
	s.lose = false;
	assert.equal(await askRide(trip), "ok");
	assert.equal(s.rows.size, 1);
	assert.equal(await takeBack(), "ok");
	assert.equal(s.rows.size, 0);
});

test("taking it back with no signal is finished the next time the app opens", async () => {
	usePretendClock(() => Date.UTC(2026, 11, 19, 8));
	store();
	const s = server();
	await askRide(trip);
	s.down = true;
	assert.equal(await takeBack(), "offline");
	assert.equal(s.rows.size, 1);
	s.down = false;
	assert.equal(await dropOldAsk(null), false, "no message about a changed trip");
	assert.equal(s.rows.size, 0);
});

test("asking again while the old one is being taken back leaves one ask, with its number kept", async () => {
	usePretendClock(() => Date.UTC(2026, 11, 19, 8));
	store();
	const s = server();
	await askRide(trip);
	const later = { ...trip, arrive: 1005 };
	await Promise.all([dropOldAsk(later), askRide(later)]);
	assert.deepEqual([...s.rows.values()].map(r => r.train), [1005]);
	await takeBack();
	assert.equal(s.rows.size, 0);
});

test("a ride from a finished day is forgotten quietly", async () => {
	usePretendClock(() => Date.UTC(2026, 11, 19, 8));
	store();
	server();
	await askRide(trip);
	usePretendClock(() => Date.UTC(2026, 11, 20, 8));
	assert.equal(await dropOldAsk({ ...trip, date: "2026-12-20" }), false);
});

test("a price can be typed the way people type it", () => {
	for (const [text, price] of [["25", 25], ["٢٥", 25], ["٢٥٫٥", 25.5], ["12,5", 12.5], ["12.50", 12.5], ["25 Dh", 25], ["25 درهم", 25], ["1,000", 1000], ["۲۵", 25]]) assert.equal(readPrice(text), price, text);
	assert.equal(readPrice(""), null);
	for (const text of ["0", "-5", "0.4", "1001", "999999999", "abc", "1e3"]) assert.ok(Number.isNaN(readPrice(text)), text);
});

test("the demo's ask travels in a link, and is counted into the example as the server would count it", () => {
	const ask = askOf({ ...trip, date: "2026-12-26" });
	assert.equal(rideText(ask), "2026-12-26.liwa.930.4");
	assert.deepEqual(readRide(rideText(ask)), ask);
	for (const bad of [null, "", "x", "2026-12-26.liwa.930.0", "2026-12-26.liwa.930.13", "2026-12-26.liwa.1440.4", "2026-19-39.liwa.930.4", "2026-12-26.<b>.930.4", "2026-12-26.liwa.930.4.5"]) {
		assert.equal(readRide(bad), null, String(bad));
	}
	const first = rides => rides.find(r => r.train === 930);
	assert.deepEqual([first(withRide(EXAMPLE_ASKS, ask)).people, first(withRide(EXAMPLE_ASKS, ask)).cars], [15, 5]);
	assert.equal(first(EXAMPLE_ASKS).people, 11, "the example itself never changes");
	assert.equal(first(withRide(EXAMPLE_ASKS, { ...ask, people: 5 })).cars, 6, "a group of 5 needs 2 cars");
	assert.deepEqual(withRide(EXAMPLE_ASKS, { ...ask, train: 560 }).at(-1), { ...ask, train: 560, cars: 1 });
	assert.equal(withRide(EXAMPLE_ASKS, null), EXAMPLE_ASKS);
});

test("a driver sees every train still to come, also the ones nobody asked for", () => {
	const trains = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url), "utf8")).trains;
	const rides = [{ station: "liwa", date: "2026-12-26", train: 1005, people: 6, cars: 2 }, { station: "madinat-zayed", date: "2026-12-26", train: 1120, people: 9, cars: 3 }];
	assert.deepEqual(driverRows(rides, trains, "2026-12-26").map(r => [r.train, r.people]), [[560, 0], [930, 0], [1005, 6], [1120, 0]]);
	assert.deepEqual(driverRows(rides, trains, "2026-12-26", 1036).map(r => r.train), [1120], "gone half an hour after it got in");
});

test("a lost signal keeps the last good numbers, and says they are old", async () => {
	const seen = [], answers = [{ rides: [] }, null];
	const look = askFeed(s => seen.push(s), async () => { const a = answers.shift(); if (!a) throw new Error("offline"); return a; });
	await look(); await look();
	assert.deepEqual(seen.map(s => [!!s.answer, s.stale]), [[true, false], [true, true]]);
	assert.equal(seen[1].at, seen[0].at);
});
