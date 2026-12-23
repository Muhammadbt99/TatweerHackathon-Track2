// Arabic changes the word with the number (js/words.js counted).
import assert from "node:assert/strict";
import { test } from "node:test";
import { counted, peopleText, t } from "../js/words.js";
import { hoursText } from "../js/wishes.js";

test("the Arabic word follows the number", () => {
	const visitors = { 1: "زائر واحد", 2: "زائرين", 3: "3 زوار", 10: "10 زوار", 11: "11 زائرًا", 99: "99 زائرًا", 100: "100 زائر", 101: "101 زائر", 102: "102 زائر", 103: "103 زوار", 111: "111 زائرًا", 1100: "1100 زائر", 1550: "1550 زائرًا" };
	for (const [n, text] of Object.entries(visitors)) assert.equal(counted("visitors", Number(n), n, "ar"), text);
	assert.equal(counted("visitors", 1100, "1,100", "ar"), "1,100 زائر");
	assert.deepEqual([1, 2, 5, 25].map((n) => t("drive", { n }, "ar")), ["نحو دقيقة واحدة بالسيارة", "نحو دقيقتين بالسيارة", "نحو 5 دقائق بالسيارة", "نحو 25 دقيقة بالسيارة"]);
	assert.deepEqual([0, 1, 2, 3, 11, 100].map((n) => peopleText(n, "ar")), ["0 شخص", "شخص واحد", "شخصان", "3 أشخاص", "11 شخصًا", "100 شخص"]);
});

test("English only knows one and more", () => {
	assert.deepEqual([0, 1, 2, 30].map((n) => peopleText(n, "en")), ["0 people", "1 person", "2 people", "30 people"]);
	assert.equal(counted("visitors", 1100, "1,100", "en"), "1,100 visitors");
});

test("hours read the right way round in Arabic", () => {
	assert.equal(hoursText("10:00–13:00", "ar"), "من 10:00 إلى 13:00");
	assert.equal(hoursText("10:00–13:00", "en"), "10:00–13:00");
});
