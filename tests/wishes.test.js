// "I couldn't find…": the short list matches the server's, nothing but the station and the choice is sent,
// and the busiest hours read right. Also the made-up example businesses on the food page.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WISHES, EXAMPLE_WISHES, wishHours, sendWish } from "../js/wishes.js";
import { EXAMPLE_FOOD, SHOW_UNTIL, examplesFor } from "../js/example-food.js";
import { WORDS } from "../js/words.js";

test("the list of things is the same as the server's, and every one has words in both languages", () => {
	const server = readFileSync(new URL("../visits.py", import.meta.url), "utf8").match(/^WISHES = \(([^)]*)\)/m)[1];
	assert.deepEqual(WISHES, [...server.matchAll(/"([a-z]+)"/g)].map(m => m[1]));
	for (const lang of ["en", "ar"]) for (const what of WISHES) assert.ok(WORDS[lang].wish.what[what], `${lang} ${what}`);
	for (const w of EXAMPLE_WISHES) assert.ok(WISHES.includes(w.what) || (w.name.en && w.name.ar && w.kind)); // a button, or something typed
	assert.deepEqual(EXAMPLE_WISHES.map(w => w.n), EXAMPLE_WISHES.map(w => w.n).sort((a, b) => b - a), "most asked first, as the server sorts them");
});

test("a wish sends the station and the choice, and nothing else", async () => {
	const sent = [];
	globalThis.fetch = async (url, options) => { sent.push([url, JSON.parse(options.body)]); return { ok: true, json: async () => ({ ok: true }) }; };
	assert.equal(await sendWish("liwa", "coffee"), true);
	assert.deepEqual(sent, [["api/wishes", { station: "liwa", what: "coffee" }]]);
	globalThis.fetch = async () => { throw new Error("offline"); };
	assert.equal(await sendWish("liwa", "coffee"), false);
});

test("the busiest hours are the ones with at least half of the top hour", () => {
	assert.equal(wishHours({ 10: 3, 11: 5, 12: 4, 13: 2 }), "10:00–13:00");
	assert.equal(wishHours({ 23: 4 }), "23:00–00:00");
	assert.equal(wishHours({}), null);
});

test("example businesses are made up, say so, and can't be called, ordered from or driven to", () => {
	const names = readFileSync(new URL("../data/places.json", import.meta.url), "utf8") + readFileSync(new URL("../data/eat.json", import.meta.url), "utf8");
	for (const p of EXAMPLE_FOOD) {
		assert.ok(p.id.startsWith("example-"));
		assert.ok(!names.includes(p.name.en) && !names.includes(p.name.ar), `${p.name.en} is a real place`);
		assert.ok(p.menu.length > 0 && p.menu.every(i => i.name && i.nameAr && i.price > 0));
	}
	const liwa = examplesFor("liwa", "ar");
	assert.ok(liwa.length >= 2 && liwa.every(p => p.example && p.whatsapp === null && p.phone === null && p.lat === undefined));
	assert.equal(liwa[0].name, EXAMPLE_FOOD[0].name.ar);
	assert.deepEqual(examplesFor("liwa", "en", SHOW_UNTIL), [], "enough real listings: no examples");
	assert.ok(WORDS.en.sample.tag.includes("made up") && WORDS.ar.sample.tag);
});

test("counts read as words: once, 3 times; in Arabic the number picks the form", async () => {
	const { timesText } = await import("../js/wishes.js");
	assert.deepEqual([1, 3].map(n => timesText(n, "en")), ["once", "3 times"]);
	assert.deepEqual([1, 2, 3, 10, 11].map(n => timesText(n, "ar")), ["مرة واحدة", "مرتان", "3 مرات", "10 مرات", "11 مرة"]);
});
