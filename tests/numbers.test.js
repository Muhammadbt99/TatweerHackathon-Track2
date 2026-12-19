// Live numbers: zeros show as zeros, and a few cafes' taps are held back.
import assert from "node:assert/strict";
import { test } from "node:test";
import { rowsOf } from "../js/numbers-page.js";
import { WORDS } from "../js/words.js";

const a = { listed: 0, cafes: 0, visits: null, visitsFrom: 3, ridePeople: 0, wishes: 0, days: 14, helped: 0, answers: 0 };

test("zeros are shown, taps wait for enough cafes, and every row has words", () => {
	const rows = rowsOf(a, 1);
	assert.deepEqual(rows.map(r => r.slice(0, 2)), [["agreed", 1], ["listed", 0], ["cafes", 0], ["taps", null], ["rides", 0], ["wishes", 0], ["helped", 0]]);
	assert.deepEqual(rowsOf({ ...a, visits: { taps: 9, came: 4 } }, 1).slice(3, 5).map(r => r.slice(0, 2)), [["taps", 9], ["came", 4]]);
	for (const lang of ["en", "ar"]) for (const what of [...rows.map(r => r[0]), "came", "wait"]) assert.ok(WORDS[lang].numbers[what], `${lang} ${what}`);
});
