// "Is it working?" on the cafe's board: the same sums and the same limits as scripts/claim1.js.
import assert from "node:assert/strict";
import { test } from "node:test";
import { CAME_GOAL, EXAMPLE_DAYS, FEWEST, ON_TIME_GOAL, scoreDays } from "../js/score.js";
import { CAME_AT_LEAST, FEWEST_TAPS, ON_TIME_AT_LEAST, readDays, scorePlace } from "../scripts/claim1.js";
import { countsFile, ON_TIME } from "../js/visits.js";
import { WORDS } from "../js/words.js";

const day = (date, expected, cancelled, arrived, onTime) => ({ date, place: "palm-cafe", expected, people: expected * 2, came: arrived * 2, arrived, onTime, onTimeFirst: 0, cancelled });

test("the limits are the ones written down before any testing", () => {
	assert.deepEqual([CAME_GOAL, ON_TIME_GOAL, FEWEST], [CAME_AT_LEAST, ON_TIME_AT_LEAST, FEWEST_TAPS]);
	for (const lang of ["en", "ar"]) assert.ok(WORDS[lang].score.onTime.includes(String(ON_TIME)));
});

test("the board and the script score the same days the same way", () => {
	for (const rows of [
		[day("2026-12-19", 8, 2, 4, 3)], // 40% and 75%: just enough
		[day("2026-12-19", 8, 3, 4, 4)], // 36%: a cancelled tap did not come
		[day("2026-12-19", 10, 0, 10, 6)], // 60% on time
		[day("2026-12-19", 12, 0, 0, 0)], // nobody came
		[day("2026-12-19", 9, 0, 9, 9)], // too few to judge
	]) {
		const script = scorePlace(readDays([{ name: "x", text: countsFile(rows) }]).days, "palm-cafe"), board = scoreDays(rows, "2026-12-20");
		for (const key of ["taps", "arrived", "onTime", "came", "punctual"]) assert.equal(board[key], script[key], key);
		assert.equal(board.result, { pass: "good", fail: "missed", "too few": "few" }[script.result]);
	}
});

test("today is not finished, and a day without arrival counts is left out", () => {
	const rows = [day("2026-12-18", 10, 0, 8, 7), { ...day("2026-12-17", 50, 0, 1, 1), arrived: null, onTime: null, cancelled: null }, day("2026-12-19", 30, 0, 0, 0)];
	assert.equal(scoreDays(rows, "2026-12-19").taps, 10);
	assert.equal(scoreDays([], "2026-12-19").result, "few");
	assert.equal(scoreDays([], "2026-12-19").came, null);
});

test("the example's days are possible ones, before the demo's day", () => {
	for (const d of EXAMPLE_DAYS) assert.ok(d.onTime <= d.arrived && d.arrived <= d.expected && d.date < "2026-12-19");
	assert.equal(scoreDays(EXAMPLE_DAYS, "2026-12-19").result, "good");
});
