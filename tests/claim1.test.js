// Claim 1 must be scored exactly as evidence/test-plan.md says. These tests use their own small sheets,
// never evidence/visits-days.csv: that file will fill up with real days, and npm test must keep passing.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readDays, report, scoreAll, scorePlace } from "../scripts/claim1.js";
import { countsFile } from "../js/visits.js";

const HEADER = readFileSync(new URL("../evidence/visits-days.csv", import.meta.url), "utf8").trim();
const day = ({ date = "2026-12-20", place = "palm-cafe", expected = 10, people = 30, came = 15, arrived = 5, onTime = 4, first = onTime, cancelled = 0 } = {}) =>
	[date, place, expected, people, came, arrived, onTime, first, cancelled].join(",");
const sheet = (...rows) => ({ name: "test.csv", text: [HEADER, ...rows].join("\n") });
const score = (...rows) => {
	const { days, problems } = readDays([sheet(...rows)]);
	assert.deepEqual(problems, []);
	return scorePlace(days, "palm-cafe");
};

describe("the two numbers", () => {
	it("passes only when at least 40% came and at least 70% of those were on time", () => {
		assert.equal(score(day({ expected: 10, arrived: 4, onTime: 3 })).result, "pass"); // 40% and 75%
		assert.equal(score(day({ expected: 10, arrived: 3, onTime: 3 })).result, "fail"); // 30% came
		assert.equal(score(day({ expected: 10, arrived: 10, onTime: 6 })).result, "fail"); // 60% on time
		assert.equal(score(day({ expected: 10, arrived: 0, onTime: 0 })).result, "fail"); // nobody came
	});

	it("counts a cancelled tap as a tap that did not come", () => {
		const s = score(day({ expected: 8, arrived: 4, onTime: 4, cancelled: 3 }));
		assert.deepEqual([s.taps, s.came, s.result], [11, 36, "fail"]);
	});

	it("adds up every day for the place, and keeps places apart", () => {
		const { days } = readDays([sheet(day({ date: "2026-12-20" }), day({ date: "2026-12-21", expected: 6, arrived: 6, onTime: 6 }), day({ place: "other" }))]);
		const [other, palm] = scoreAll(days);
		assert.deepEqual([palm.place, palm.taps, palm.arrived, palm.onTime, palm.days, palm.first, palm.last], ["palm-cafe", 16, 11, 10, 2, "2026-12-20", "2026-12-21"]);
		assert.equal(other.taps, 10);
		assert.deepEqual(scoreAll(days, "palm-cafe").map((s) => s.place), ["palm-cafe"]);
	});
});

describe("what the test plan says we must not call a pass", () => {
	it("says too few under 10 taps, and not tested with none", () => {
		assert.equal(score(day({ expected: 9, arrived: 9, onTime: 9 })).result, "too few");
		assert.equal(score(day({ expected: 0, people: 0, came: 0, arrived: 0, onTime: 0, first: 0 })).result, "not tested");
		assert.equal(score(day()).result, "pass");
		assert.match(report([]), /NOT TESTED/);
	});

	it("leaves out days we never kept arrivals for, and days after the timetable ends", () => {
		const { days } = readDays([sheet("2026-12-01,palm-cafe,5,12,6,,,,", day({ date: "2027-01-04" }), day())]);
		const s = scorePlace(days, "palm-cafe");
		assert.deepEqual([s.taps, s.unknown, s.afterEnd], [10, 1, 1]);
		const text = report([s], [], "2027-01-05");
		assert.match(text, /closed before the board kept arrival times/);
		assert.match(text, /after 2027-01-03/);
		assert.doesNotMatch(text, /Interim/);
	});

	it("labels anything before 3 January 2027 as interim", () => {
		assert.match(report([score(day())], [], "2026-12-20"), /Interim: the final result is on 2027-01-03/);
	});
});

describe("problems in the sheet", () => {
	it("refuses numbers that cannot be true, and a day counted twice", () => {
		const { problems } = readDays([
			sheet(day({ arrived: 11 }), day({ date: "2026-12-21", onTime: 9 }), day({ date: "x", expected: -1 }), day({ date: "2026-12-22", came: 31 })),
			sheet(day()),
		]);
		assert.equal(problems.length, 6, problems.join("\n"));
		assert.match(problems.join("\n"), /twice/);
		assert.deepEqual(readDays([{ name: "old.csv", text: "date,place,expected,people,came\n" }]).problems, ["old.csv: no column arrived, on_time, on_time_first, cancelled"]);
	});
});

it("reads the board's own download straight away", () => {
	const text = countsFile([{ date: "2026-12-20", place: "palm-cafe", expected: 9, people: 20, came: 10, arrived: 5, onTime: 4, onTimeFirst: 2, cancelled: 1 }]);
	const { days, problems } = readDays([{ name: "download.csv", text }]);
	assert.deepEqual(problems, []);
	assert.deepEqual(scorePlace(days, "palm-cafe").result, "pass"); // 5 of 10 came, 4 of 5 on time
});

it("runs from the command line, and says so when the sheet is wrong", () => {
	const folder = mkdtempSync(join(tmpdir(), "claim1-"));
	try {
		const good = join(folder, "good.csv"), bad = join(folder, "bad.csv");
		writeFileSync(good, sheet(day()).text);
		writeFileSync(bad, sheet(day({ arrived: 99 })).text);
		const script = new URL("../scripts/claim1.js", import.meta.url).pathname;
		const out = execFileSync(process.execPath, [script, good, "--place", "palm-cafe"], { encoding: "utf8" });
		assert.match(out, /Taps: +10/);
		assert.match(out, /PASS/);
		assert.throws(() => execFileSync(process.execPath, [script, bad], { encoding: "utf8", stdio: "pipe" }), (error) => error.status === 1 && /Problems in the sheet/.test(error.stdout));
	} finally {
		rmSync(folder, { recursive: true, force: true });
	}
});
