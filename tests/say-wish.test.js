// "I couldn't find…" typed by a visitor: with no AI the phone offers the buttons the words may mean; the owners' list sorts by kind.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SAY_WISH_WORDS, closest } from "../js/say-wish.js";
import { GROUPS, WISHES, groupOf, wishName } from "../js/wishes.js";
import { WORDS } from "../js/words.js";

test("typed words find the buttons they mean, in both languages", () => {
	for (const [text, whats] of [
		["I couldn't find any KARAK", ["coffee"]], ["a phone charger", ["charging"]], ["cold water", ["drinks"]],
		["somewhere to sit", ["shade"]], ["lamb for a bbq", ["meat"]], ["we wanted lunch", ["meal"]], ["ice cream", ["sweets"]], ["souvenirs for my mum", ["gifts"]],
		["لم أجد قهوة", ["coffee"]], ["دورة مياه", ["toilet"]], ["دورات مياه", ["toilet"]], ["مياه باردة", ["drinks"]], ["شاحن للهاتف", ["charging"]], ["هديّة لأمي", ["gifts"]], ["أريد تمرًا", ["dates"]],
		["oat milk", []], ["", []],
	]) assert.deepEqual(closest(text), whats, text);
	assert.deepEqual(closest("no toilet and nowhere to charge my phone").sort(), ["charging", "toilet"]);
	assert.deepEqual(closest("an update on the steam engine"), [], "no button hides inside another word");
	assert.ok(closest("coffee lunch cake dates water gift toilet").length <= 4);
});

test("every thing has a kind, a typed one brings its own, and names follow the language", () => {
	for (const what of WISHES) assert.ok(GROUPS.includes(groupOf({ what })), what);
	assert.equal(groupOf({ what: "t-1", kind: "buy" }), "buy");
	assert.equal(wishName({ what: "t-1", name: { en: "Oat milk", ar: "حليب شوفان" } }), "Oat milk");
	assert.equal(wishName({ what: "coffee" }), "Coffee or karak");
	for (const lang of ["en", "ar"]) for (const g of ["all", ...GROUPS]) assert.ok(WORDS[lang].wish.group[g]);
	assert.deepEqual(Object.keys(SAY_WISH_WORDS.en), Object.keys(SAY_WISH_WORDS.ar));
});
