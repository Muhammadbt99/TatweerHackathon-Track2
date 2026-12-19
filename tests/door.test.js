// The poster for a door: leave-by times, the night train, and how long the sheet stays true.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { doorTimes } from "../js/door-page.js";

const { trains } = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url), "utf8"));

test("each train home, less the 30 minutes and the drive; 00:55 counts from the night before", () => {
	const times = doorTimes(trains, "liwa", "2026-12-19", 20);
	assert.deepEqual(times.rows.map(r => r.train), [580, 1160, 1280, 1495]);
	assert.ok(times.rows.every(r => r.train - r.leave === 50));
	assert.equal(times.from, "2026-12-19");
});

test("the sheet is only for days with exactly these trains", () => {
	const times = doorTimes(trains, "liwa", "2026-12-19", 20);
	assert.equal(times.to, "2027-01-02"); // the last 00:55 is in the night after 2 January
	const after = doorTimes(trains, "liwa", "2027-01-03", 20);
	assert.notDeepEqual(after.rows, times.rows);
	assert.equal(doorTimes(trains, "liwa", "2028-01-01", 20), null, "no timetable: no poster, and no guess");
});
