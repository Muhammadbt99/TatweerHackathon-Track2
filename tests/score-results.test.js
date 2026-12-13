// The scorer must mark plans exactly as evidence/test-plan.md says, and never invent a result.
// These tests use their own small sheets, never our real evidence/results.csv: that file will
// fill up with real people, and npm test must keep passing when it does.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseCsv, readTable } from "../scripts/csv.js";
import { markdown, scorePerson, summarize, summarizeContacts, verdict } from "../scripts/score-results.js";

const HEADER = "person,group,date,minutes_taken,places_visited,leaves_for_station,thinks_back_at,really_back_at,back_by_1900,all_open,pass,how_sure_1_to_5,where_they_got_stuck,notes";
const sheet = (...rows) => [HEADER, ...rows].join("\n");
const row = ({ person = "P01", group = "app", places = "2", back = "18:50", backBy = "yes", open = "yes", pass = "yes", stuck = "" } = {}) =>
	`${person},${group},2026-12-14,8,${places},18:40,18:50,${back},${backBy},${open},${pass},4,${stuck},`;

describe("reading a CSV", () => {
	it("copes with quotes, commas, a BOM and Windows line endings", () => {
		const text = "﻿a,b\r\n\"one, two\",\"say \"\"hi\"\"\"\r\n\r\n";
		assert.deepEqual(parseCsv(text), [["a", "b"], ["one, two", "say \"hi\""]]);
	});

	it("names each cell by its column, and keeps the line number people see", () => {
		const { rows } = readTable("Person,Group\nP01, app \n");
		assert.equal(rows[0].person, "P01");
		assert.equal(rows[0].group, "app");
		assert.equal(rows[0].line, 2);
	});
});

describe("marking one plan", () => {
	const one = (options) => scorePerson(readTable(sheet(row(options))).rows[0]);

	it("passes a plan that visits a place, is back by 19:00 and finds everything open", () => {
		assert.equal(one().result, "pass");
		assert.equal(one({ back: "19:00" }).result, "pass");
		assert.equal(one({ back: "19:00:00" }).result, "pass", "Excel may add seconds");
	});

	it("fails a plan that is back at 19:01, even though the train is at 19:20", () => {
		const p = one({ back: "19:01", backBy: "no", pass: "no" });
		assert.equal(p.result, "fail");
		assert.match(p.reasons[0], /after 19:00/);
	});

	it("fails a plan that stays at the station, or finds a place closed", () => {
		assert.equal(one({ places: "0", pass: "no" }).result, "fail");
		assert.equal(one({ open: "No", pass: "no" }).result, "fail");
	});

	it("does not guess when a cell is empty", () => {
		const p = one({ back: "", pass: "" });
		assert.equal(p.result, "incomplete");
		assert.deepEqual(p.reasons, ["no really_back_at"]);
	});

	it("notices when the marker's pass column disagrees with the rule", () => {
		assert.equal(one({ back: "19:05", backBy: "no", pass: "yes" }).disagrees, true);
		assert.equal(one({ back: "19:05", backBy: "yes", pass: "no" }).disagrees, true);
		assert.equal(one().disagrees, false);
	});
});

describe("the whole sheet", () => {
	it("says 'not yet tested' when there is only the header", () => {
		const s = summarize(`${HEADER}\n`);
		assert.deepEqual(s.groups.app, { pass: 0, fail: 0, incomplete: 0, scored: 0 });
		assert.match(verdict(s), /^Not yet tested/);
		assert.match(markdown(s), /not yet tested/);
	});

	it("counts each group, and says when the app group does better", () => {
		const s = summarize(sheet(
			row({ person: "P01", group: "app" }),
			row({ person: "P02", group: "app" }),
			row({ person: "P03", group: "own" }),
			row({ person: "P04", group: "own", back: "19:10", backBy: "no", pass: "no" }),
		));
		assert.deepEqual(s.groups.app, { pass: 2, fail: 0, incomplete: 0, scored: 2 });
		assert.deepEqual(s.groups.own, { pass: 1, fail: 1, incomplete: 0, scored: 2 });
		assert.match(verdict(s), /supports our claim.*Only 4 of the 10/);
	});

	it("says plainly when the result goes against our claim", () => {
		const s = summarize(sheet(
			row({ person: "P01", group: "app", open: "no", pass: "no" }),
			row({ person: "P02", group: "own" }),
		));
		assert.match(verdict(s), /did NOT pass more often.*does not support our claim/);
	});

	it("refuses to give a verdict while the sheet has problems", () => {
		const s = summarize(sheet(row({ person: "P01" }), row({ person: "P01", group: "own" }), row({ person: "x", group: "both" })));
		assert.ok(s.problems.some((p) => /twice/.test(p)));
		assert.ok(s.problems.some((p) => /should look like P01/.test(p)));
		assert.ok(s.problems.some((p) => /own or app/.test(p)));
		assert.match(verdict(s), /^Not ready/);
	});

	it("keeps every plan in results.md, including the ones that failed", () => {
		const s = summarize(sheet(row({ person: "P01" }), row({ person: "P02", group: "own", places: "0", pass: "no" })));
		const md = markdown(s);
		assert.match(md, /\| P01 \| app \| pass \|/);
		assert.match(md, /\| P02 \| own \| fail \| visits no place \|/);
	});
});

describe("the contact log", () => {
	it("counts businesses, not messages, and only real replies", () => {
		const log = [
			"date,business,place_id,channel,where_we_found_the_number,reply,said_yes,locally_owned,notes",
			"2026-12-14,Cafe A,,whatsapp,Google listing,no reply,,,",
			"2026-12-15,Cafe A,,call,Google listing,\"Yes, add us\",yes,yes,",
			"2026-12-15,Shop B,,whatsapp,own website,No reply,,,",
		].join("\n");
		assert.deepEqual(summarizeContacts(log), { messages: 3, businesses: 2, replied: 1, saidYes: 1, localOwned: 1 });
	});
});

describe("running the script", () => {
	it("prints the summary from the evidence folder, and writes results.md only when asked", () => {
		const folder = mkdtempSync(join(tmpdir(), "liwa-score-"));
		try {
			cpSync(new URL("../scripts/", import.meta.url), join(folder, "scripts"), { recursive: true });
			mkdirSync(join(folder, "evidence"));
			writeFileSync(join(folder, "package.json"), "{\"type\":\"module\"}");
			writeFileSync(join(folder, "evidence", "results.csv"), sheet(row({ person: "P01" }), row({ person: "P02", group: "own" })));
			const out = execFileSync(process.execPath, [join(folder, "scripts", "score-results.js"), "--write"], { encoding: "utf8" });
			assert.match(out, /app {2}1 passed, 0 failed \(100%\)/);
			assert.match(out, /Wrote evidence\/results.md/);
			assert.match(readFileSync(join(folder, "evidence", "results.md"), "utf8"), /\| P02 \| own \| pass \|/);
		} finally {
			rmSync(folder, { recursive: true, force: true });
		}
	});
});
