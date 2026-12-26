// "Not sent yet": what car.html keeps while a tap waits for a signal.
import assert from "node:assert/strict";
import { test } from "node:test";
import { NOT_SENT_WORDS, keepLater, readLater } from "../js/not-sent.js";
import { makeCarVisit } from "../js/visits.js";

const box = new Map();
globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, v), removeItem: k => box.delete(k) };
const id = "a".repeat(32), date = "2026-12-26";
const send = makeCarVisit({ id, place: "almaha-cafe", date, at: 1080, people: 3, demo: false });

test("a waiting tap comes back exactly as it was pressed, with the same number", () => {
	keepLater({ send, undo: null });
	assert.deepEqual(readLater({ date, minutes: 1000 }), { send, undo: null });
});

test("once its time has passed it is never sent, only taken back in case it landed", () => {
	for (const clock of [{ date, minutes: 1081 }, { date: "2026-12-27", minutes: 300 }]) assert.deepEqual(readLater(clock), { send: null, undo: id, past: true });
});

test("nothing waiting, or something broken, is nothing", () => {
	keepLater({ send: null, undo: null });
	assert.deepEqual(readLater({ date, minutes: 0 }), { send: null, undo: null });
	box.set("liwa.carLater", JSON.stringify({ send: { ...send, people: 900 }, undo: "../boards" }));
	assert.deepEqual(readLater({ date, minutes: 0 }), { send: null, undo: null });
});

test("both languages have the same words", () => assert.deepEqual(Object.keys(NOT_SENT_WORDS.en), Object.keys(NOT_SENT_WORDS.ar)));
