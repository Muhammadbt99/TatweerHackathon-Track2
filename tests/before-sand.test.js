// "Before the sand": the times on offer and the message, in both languages.
import assert from "node:assert/strict";
import { test } from "node:test";
import { SAND_WORDS, backMessage, backSlots, hasSand } from "../js/before-sand.js";

const DATE = "2026-12-26";

test("the message says where, when back, and when to call", () => {
	assert.equal(backMessage({ date: DATE, back: 1140, place: { en: "Tal Moreeb", ar: "تل مرعب" }, lang: "en" }),
		"I’m going to Tal Moreeb. I should be back by 19:00. If you can’t reach me by 20:00, call 999.");
	assert.match(backMessage({ date: DATE, back: 1140, lang: "ar" }), /الرمال قرب ليوا.*19:00.*20:00.*999/);
	assert.match(backMessage({ date: DATE, back: 1140, lang: "en" }), /to the sand near Liwa\./);
});

test("a time after midnight says its date", () => {
	const text = backMessage({ date: DATE, back: 1410, lang: "en" });
	assert.match(text, /back by 23:30\. /);
	assert.match(text, /by 00:30 on Sun,? 27 Dec, call/);
});

test("only times at least half an hour away, for one day", () => {
	assert.equal(backSlots(600)[0], 630);
	assert.equal(backSlots(601.5)[0], 660);
	assert.equal(backSlots(600).length, 48);
});

test("only when there is sand in the day", () => {
	assert.equal(hasSand([{ kind: "cafe" }, { kind: "dunes" }]), true);
	assert.equal(hasSand([{ kind: "festival" }]), false);
});

test("both languages have the same words", () => {
	assert.deepEqual(Object.keys(SAND_WORDS.ar), Object.keys(SAND_WORDS.en));
	assert.equal(SAND_WORDS.ar.tips.length, SAND_WORDS.en.tips.length);
});

test("a day still to come is named, so nobody calls on the wrong one", () => {
	assert.match(backMessage({ date: DATE, back: 1170, later: true, lang: "en" }), /back by 19:30 on Sat,? 26 Dec\. .* by 20:30 on Sat,? 26 Dec, call 999/);
});
