// Scores our test exactly as evidence/test-plan.md says, from evidence/results.csv.
// It also counts evidence/contact-log.csv, because if it isn't in the log, we don't claim it.
//
//   node scripts/score-results.js            print the summary
//   node scripts/score-results.js --write    also write evidence/results.md (UTF-8, safe from PowerShell)
//
// The pass rule was written before testing anybody (10 Dec 2026, changed to 20 minutes on 13 Dec
// 2026, still before testing). A plan passes only if ALL of these are true:
//   1. it visits at least one place outside the station
//   2. it is back at the station by 19:00 (20 minutes before the 19:20 train), by Google Maps times
//   3. every place is open when they get there
// We work the pass out again from these three, and say so if the marker's "pass" column disagrees.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readTable } from "./csv.js";

export const BACK_BY = "19:00";
export const GROUPS = ["own", "app"];
export const PLANNED_PEOPLE = 10; // five in each group, from the test plan
export const LEAST_PEOPLE = 2; // the fewest the plan allows for Milestone 3

const minutes = (text) => {
	const found = /^(\d{1,2}):(\d{2})$/.exec(text ?? "");
	if (!found || Number(found[1]) > 23 || Number(found[2]) > 59) return null;
	return Number(found[1]) * 60 + Number(found[2]);
};

const yesNo = (text) => {
	const word = (text ?? "").trim().toLowerCase();
	if (["yes", "y", "true", "1"].includes(word)) return true;
	if (["no", "n", "false", "0"].includes(word)) return false;
	return null;
};

// One person's plan, marked by the rule above.
export function scorePerson(row) {
	const missing = [];
	const places = /^\d+$/.test(row.places_visited ?? "") ? Number(row.places_visited) : null;
	const back = minutes(row.really_back_at);
	const open = yesNo(row.all_open);
	if (places === null) missing.push("places_visited");
	if (back === null) missing.push("really_back_at");
	if (open === null) missing.push("all_open");
	const marker = yesNo(row.pass);
	const base = { person: row.person, group: (row.group ?? "").toLowerCase(), line: row.line, marker };
	if (missing.length) return { ...base, result: "incomplete", reasons: missing.map((m) => `no ${m}`), disagrees: false };

	const reasons = [];
	if (places < 1) reasons.push("visits no place");
	if (back > minutes(BACK_BY)) reasons.push(`back at ${row.really_back_at}, after ${BACK_BY}`);
	if (!open) reasons.push("a place was closed");
	const result = reasons.length ? "fail" : "pass";
	const backBy = yesNo(row.back_by_1900);
	const disagrees = (marker !== null && marker !== (result === "pass"))
		|| (backBy !== null && backBy !== back <= minutes(BACK_BY));
	return { ...base, result, reasons, disagrees };
}

// Problems with the sheet itself: these must be fixed before anyone quotes a number.
function sheetProblems(rows, people) {
	const problems = [];
	const seen = new Set();
	for (const row of rows) {
		if (!/^P\d+$/.test(row.person)) problems.push(`line ${row.line}: person "${row.person}" should look like P01`);
		if (seen.has(row.person)) problems.push(`line ${row.line}: ${row.person} is in the sheet twice`);
		seen.add(row.person);
		if (!GROUPS.includes(row.group.toLowerCase())) problems.push(`line ${row.line}: group "${row.group}" should be own or app`);
		if (row.extra) problems.push(`line ${row.line}: more cells than columns (a comma without quotes?)`);
	}
	for (const p of people.filter((x) => x.disagrees)) {
		problems.push(`line ${p.line}: ${p.person} is marked differently from the rule (the rule says ${p.result})`);
	}
	return problems;
}

export function summarize(csvText) {
	const { rows } = readTable(csvText);
	const people = rows.map(scorePerson);
	const groups = Object.fromEntries(GROUPS.map((g) => {
		const mine = people.filter((p) => p.group === g);
		const pass = mine.filter((p) => p.result === "pass").length;
		const fail = mine.filter((p) => p.result === "fail").length;
		return [g, { pass, fail, incomplete: mine.length - pass - fail, scored: pass + fail }];
	}));
	return { people, groups, problems: sheetProblems(rows, people) };
}

const percent = (g) => (g.scored ? Math.round((100 * g.pass) / g.scored) : null);

// What the numbers say about our claim, in the words of the test plan. No test of significance
// was planned, so we do not run one: ten people can show us something, but it is not proof.
export function verdict({ groups, problems }) {
	const { own, app } = groups;
	const scored = own.scored + app.scored;
	if (scored === 0) return "Not yet tested. There are no scored plans in evidence/results.csv.";
	if (problems.length) return "Not ready: fix the problems in the sheet first.";
	if (!own.scored || !app.scored) return "Not enough yet: each group needs at least one scored plan.";
	const size = scored < PLANNED_PEOPLE
		? ` Only ${scored} of the ${PLANNED_PEOPLE} planned people, so this is weaker than planned.`
		: " Ten people is a small test: it can show us something, but it is not proof.";
	if (percent(app) > percent(own)) return `The app group passed more often (${percent(app)}% vs ${percent(own)}%). This supports our claim in this small sample.${size}`;
	return `The app group did NOT pass more often (${percent(app)}% vs ${percent(own)}%). This does not support our claim.${size}`;
}

// The contact log: who we asked, who answered, who said yes.
export function summarizeContacts(csvText) {
	const { rows } = readTable(csvText);
	const unique = (list) => new Set(list.map((r) => r.business.toLowerCase())).size;
	const replied = rows.filter((r) => r.reply && !/^no reply$/i.test(r.reply));
	return {
		messages: rows.length,
		businesses: unique(rows),
		replied: unique(replied),
		saidYes: unique(rows.filter((r) => yesNo(r.said_yes) === true)),
		localOwned: unique(rows.filter((r) => yesNo(r.locally_owned) === true)),
	};
}

export function report(summary, contacts) {
	const { groups, people, problems } = summary;
	const lines = ["Test: do people get back in time? (rules: evidence/test-plan.md)", ""];
	for (const g of GROUPS) {
		const x = groups[g], pct = percent(x);
		lines.push(`  ${g.padEnd(4)} ${x.pass} passed, ${x.fail} failed${x.incomplete ? `, ${x.incomplete} not complete` : ""}${pct === null ? "" : ` (${pct}%)`}`);
	}
	lines.push("", verdict(summary));
	if (problems.length) lines.push("", "Problems in the sheet:", ...problems.map((p) => `  - ${p}`));
	const failed = people.filter((p) => p.result !== "pass" && p.reasons.length);
	if (failed.length) lines.push("", "Why plans did not pass:", ...failed.map((p) => `  - ${p.person} (${p.group}): ${p.reasons.join("; ")}`));
	if (contacts) {
		lines.push("", "Businesses (evidence/contact-log.csv):",
			`  ${contacts.businesses} contacted, ${contacts.replied} replied, ${contacts.saidYes} said yes, ${contacts.localOwned} told us they are locally owned`);
		if (!contacts.saidYes) lines.push("  So we do not call any business a partner.");
	}
	return lines.join("\n");
}

// evidence/results.md: every plan, including the ones that failed.
export function markdown(summary, contacts) {
	const rows = summary.people.map((p) =>
		`| ${p.person} | ${p.group} | ${p.result} | ${p.reasons.join("; ") || "-"} |`);
	return [
		"# Test results",
		"",
		"Made by `node scripts/score-results.js --write` from [results.csv](results.csv). Do not edit by hand.",
		"The rules were written before testing: [test-plan.md](test-plan.md).",
		"",
		"```text",
		report(summary, contacts),
		"```",
		"",
		"| Person | Group | Result | Why |",
		"| --- | --- | --- | --- |",
		...(rows.length ? rows : ["| - | - | not yet tested | - |"]),
		"",
	].join("\n");
}

function main(args) {
	const root = new URL("../", import.meta.url);
	const read = (file) => readFileSync(new URL(file, root), "utf8");
	const summary = summarize(read("evidence/results.csv"));
	const contacts = existsSync(new URL("evidence/contact-log.csv", root)) ? summarizeContacts(read("evidence/contact-log.csv")) : null;
	console.log(report(summary, contacts));
	if (args.includes("--write")) {
		writeFileSync(new URL("evidence/results.md", root), markdown(summary, contacts), "utf8");
		console.log("\nWrote evidence/results.md");
	}
	return summary.problems.length ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
