// "Send where I am" and "Come back": the words, and what goes in them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { WHERE_WORDS, hereText, nearPlaces, nearText } from "../js/where-am-i.js";
import { COME_WORDS, nextHoliday, visited } from "../js/come-back.js";
import { smsLink } from "../js/send-words.js";

const read = f => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const { places } = read("places");

test("the message has the time, the numbers and a map link, and no invisible marks", () => {
	assert.equal(hereText({ latitude: 22.98051234, longitude: 53.7866, accuracy: 12 }, "\u206614:05\u2069", "en"),
		"I’m here at 14:05: 22.98051, 53.78660\nhttps://www.google.com/maps/search/?api=1&query=22.98051,53.78660");
	assert.match(hereText({ latitude: 23, longitude: 53, accuracy: 420 }, "14:05", "en"), /within about 450 m/);
	assert.match(hereText({ latitude: 23, longitude: 53, accuracy: 420 }, "14:05", "ar"), /23\.00000, 53\.00000.*450/);
});

test("with no location: today's places first, then the ones around", () => {
	const near = nearPlaces({ places }, { station: "liwa" }, [{ id: "tal-moreeb" }]);
	assert.equal(near[0].id, "tal-moreeb");
	assert.ok(near.length > 3 && near.length <= 8 && near.every(p => typeof p.lat === "number"));
	assert.match(nearText(near[0], "14:05", "en"), /^I’m near Tal Moreeb dune, at 14:05\.\nhttps:/);
	assert.equal(smsLink("a b&c"), "sms:?&body=a%20b%26c");
});

test("come back: the day's places, what they ordered that day, and the next fixed holiday", () => {
	const day = { trip: { date: "2026-12-26" }, stops: [{ id: "tal-moreeb" }, { id: "al-artaa" }] };
	const orders = [{ id: "al-artaa", name: "x", item: "Dates 1 kg", whatsapp: "+971501351118", date: "2026-12-26" }, { id: "0123456789abcdef", name: "Honey", item: "Honey 500 g", whatsapp: "+971500000000", date: "2026-12-26" }, { id: "old", name: "Old", item: "y", whatsapp: "", date: "2026-12-01" }];
	const list = visited(day, places, orders);
	assert.deepEqual(list.map(p => [p.id, p.item]), [["tal-moreeb", null], ["al-artaa", "Dates 1 kg"], ["0123456789abcdef", "Honey 500 g"]]);
	assert.equal(list[0].whatsapp, null);
	assert.equal(nextHoliday(read("calendar"), "2026-12-26").date, "2027-01-01");
	assert.equal(nextHoliday(read("calendar"), "2027-01-01"), null);
	assert.equal(nextHoliday(null, "2026-12-26"), null);
});

test("both languages have the same words", () => {
	for (const words of [WHERE_WORDS, COME_WORDS]) assert.deepEqual(Object.keys(words.en), Object.keys(words.ar));
	assert.match(WHERE_WORDS.en.note, /never to us/);
});
