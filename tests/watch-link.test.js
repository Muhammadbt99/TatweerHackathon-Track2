// "Back by": the friend's link, and the countdown on the phone of whoever went.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { WATCH_PLACES, keepBackBy, readWatch, stamp, watchCode, watchLink, watchPhase } from "../js/watch-link.js";
import { BACK_WORDS, oneMore } from "../js/back-by.js";
import { WATCH_WORDS } from "../js/watch-page.js";
import { backMessage } from "../js/before-sand.js";
import { SHAPES } from "../js/store.js";

const back = stamp("2026-12-26", 1080), ms = minutes => (back + minutes) * 60000;

test("the link carries a place from our list, back by and call by, after the #", () => {
	assert.equal(new Date(back * 60000).toISOString(), "2026-12-26T14:00:00.000Z");
	const link = new URL(watchLink({ place: "tal-moreeb", back }, "ar", "https://example.org/index.html?x=1#day"));
	assert.equal(link.pathname + link.search, "/watch.html?lang=ar");
	assert.deepEqual(readWatch(link.hash, ms(0)), { place: "tal-moreeb", back, call: back + 60, old: false });
	assert.equal(watchCode({ place: "somewhere else", back }), `p=sand&b=${back}&c=${back + 60}`);
	assert.equal(watchCode({ place: "constructor", back }).slice(0, 6), "p=sand");
});

test("anything we did not write is refused, and an old link says so", () => {
	const bad = ["", null, "#p=sand", `p=sand&b=${back}&c=${back}`, `p=sand&b=${back}&c=${back + 5000}`, `p=constructor&b=${back}&c=${back + 60}`, `p=sand&b=${back}&c=${back + 60}&x=1`,
		`p=<img>&b=${back}&c=${back + 60}`, `p=sand&b=99999999&c=99999999`, `p=sand&b=-${back}&c=${back}`];
	for (const hash of bad) assert.equal(readWatch(hash, ms(0)), null, String(hash));
	assert.equal(readWatch(`p=sand&b=${back}&c=${back + 60}`, ms(60 + 4 * 1440)).old, true);
});

test("waiting, due, late", () => {
	const phase = at => watchPhase({ back, call: back + 60 }, ms(at));
	assert.deepEqual([-1, 0, 59, 60].map(phase), ["wait", "due", "due", "late"]);
});

test("one more hour is from the time they gave, or from now once that has passed", () => {
	assert.equal(oneMore(back, ms(-30)), back + 60);
	assert.equal(oneMore(back, ms(22)), back + 85);
});

test("the new message says it replaces the old one, and ends with the link", () => {
	const text = backMessage({ date: "2026-12-26", back: 1140, again: true, link: "L", lang: "en" });
	assert.match(text, /^New time\. I’m going to .*19:00.*20:00, call 999\.\nWatch the time: L$/);
});

test("every dune in our data has a name in the list, the same name", () => {
	const { places } = JSON.parse(readFileSync(new URL("../data/places.json", import.meta.url)));
	for (const p of places.filter(p => p.kind === "dunes")) assert.deepEqual(WATCH_PLACES[p.id], p.name);
});

test("what the phone keeps has a shape, and both languages have the same words", () => {
	assert.equal(typeof keepBackBy, "function");
	assert.equal(SHAPES.backBy({ place: "sand", back: "soon", rang: 0 }), null);
	assert.deepEqual(SHAPES.backBy({ place: "sand", back, rang: 1, more: "x" }), { place: "sand", back, rang: 1 });
	for (const words of [BACK_WORDS, WATCH_WORDS]) {
		assert.deepEqual(Object.keys(words.en), Object.keys(words.ar));
		for (const [key, value] of Object.entries(words.en)) assert.equal([value].flat().length, [words.ar[key]].flat().length, key);
	}
});

test("the friend's page never says that anybody is watching", () => {
	assert.match(WATCH_WORDS.en.truth, /doesn’t know if they’re back\. Nobody else is watching/);
	assert.doesNotMatch(JSON.stringify([WATCH_WORDS.en, BACK_WORDS.en]), /rescue|monitor|we will|we’ll/i);
});
