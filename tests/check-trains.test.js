// The daily check against Etihad Rail's timetable feed: it must notice a train that moved,
// one that vanished, and a new timetable after ours ends. No network here: the feed is faked.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkTrains, compareDay, expectedOn, feedTrains, report, toFix } from "../scripts/check-trains.js";

const { trains } = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url), "utf8"));
const MON = "2026-12-21", SAT = "2026-12-19";

// One day of the feed, in its own shape, from lines such as "abu-dhabi 08:00 → liwa 09:20".
const NAMES = { liwa: "Liwa Station", "abu-dhabi": "Abu Dhabi Station" };
const feedDay = (date, lines) => ({
	date: date.replaceAll("-", ""),
	trains: [
		{ departure_station: "Dubai Station", departure_time: `${date}T08:40:00+04:00`, arrival_station: "Abu Dhabi Station", arrival_time: `${date}T09:50:00+04:00` },
		...lines.map((l) => {
			const [, from, dep, to, arr] = l.match(/^(\S+) (\d\d:\d\d) → (\S+) (\d\d:\d\d)$/);
			return { departure_station: NAMES[from], departure_time: `${date}T${dep}:00+04:00`, arrival_station: NAMES[to], arrival_time: `${date}T${arr}:00+04:00` };
		}),
	],
});
// A feed that agrees with our data on every day, unless a day is changed.
const agreeing = (changes = {}) => async (date) => feedDay(date, changes[date] ?? expectedOn(trains, date));

describe("checking train times against Etihad Rail's feed", () => {
	it("knows our eight Liwa trains, with 07:35 on Mondays and 08:00 on other days", () => {
		const sat = expectedOn(trains, SAT), mon = expectedOn(trains, MON);
		assert.equal(sat.length, 8);
		assert.ok(sat.includes("abu-dhabi 08:00 → liwa 09:20") && !sat.includes("abu-dhabi 07:35 → liwa 08:55"));
		assert.ok(mon.includes("abu-dhabi 07:35 → liwa 08:55") && !mon.includes("abu-dhabi 08:00 → liwa 09:20"));
		assert.ok(sat.includes("liwa 00:55 → abu-dhabi 02:15"), "the 00:55 on the date it leaves");
		assert.deepEqual(expectedOn(trains, "2027-01-04"), [], "no timetable after 3 January");
	});

	it("reads only Liwa and Abu Dhabi trains from the feed", () => {
		assert.deepEqual(feedTrains(feedDay(SAT, ["liwa 19:20 → abu-dhabi 20:40"])), ["liwa 19:20 → abu-dhabi 20:40"]);
		assert.deepEqual(feedTrains({}), []);
	});

	it("finds a train that moved: one missing, one extra", () => {
		const listed = ["abu-dhabi 14:25 → liwa 15:45", "liwa 19:20 → abu-dhabi 20:40"];
		assert.deepEqual(compareDay(["abu-dhabi 14:10 → liwa 15:30", "liwa 19:20 → abu-dhabi 20:40"], listed),
			{ missing: ["abu-dhabi 14:10 → liwa 15:30"], extra: ["abu-dhabi 14:25 → liwa 15:45"] });
	});

	it("passes when the feed agrees on every day", async () => {
		const problems = await checkTrains(trains, "2026-12-28", agreeing());
		assert.deepEqual(problems, []);
		assert.match(report(problems, "2026-12-28"), /^Train times OK/);
	});

	it("reports a changed day, and a new timetable published after ours ends", async () => {
		const moved = expectedOn(trains, SAT).map((x) => x.replace("14:10 → liwa 15:30", "14:25 → liwa 15:45"));
		const problems = await checkTrains(trains, SAT, agreeing({ [SAT]: moved, "2027-01-05": ["abu-dhabi 14:10 → liwa 15:30"] }));
		assert.deepEqual(problems.map((p) => [p.date, p.published]), [[SAT, false], ["2027-01-05", true]]);
		const text = report(problems, SAT);
		assert.match(text, /2026-12-19\*\*\n {2}- in our data, not in the feed: abu-dhabi 14:10 → liwa 15:30\n {2}- in the feed, not in our data: abu-dhabi 14:25 → liwa 15:45/);
		assert.match(text, /2027-01-05\*\* \(after our timetable ends/);
	});

	it("does not call new trains after our timetable ends a fault: the live site adds them by itself", async () => {
		const later = await checkTrains(trains, "2027-01-03", agreeing({ "2027-01-05": ["abu-dhabi 14:40 → liwa 16:03"] }));
		assert.equal(later.length, 1);
		assert.deepEqual(toFix(later), []);
		assert.match(report(later, "2027-01-03"), /^Train times OK.*1 day\(s\) after our timetable ends, from 2027-01-05/);
		const gone = await checkTrains(trains, "2027-01-03", agreeing({ "2027-01-03": [] }));
		assert.equal(toFix(gone).length, 1, "a train of ours that vanished is still a fault");
	});

	it("reports a day the feed lists nothing on, while our data has trains", async () => {
		const problems = await checkTrains(trains, "2027-01-03", agreeing({ "2027-01-03": [] }));
		assert.equal(problems.length, 1);
		assert.equal(problems[0].missing.length, 8);
	});
});
