// Is it open when you get there? After midnight, Friday hours, past validTo, and what owners said.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { OPEN_WORDS, openAt, openText, sortOpen } from "../js/open-at.js";

const { places } = JSON.parse(readFileSync(new URL("../data/places.json", import.meta.url), "utf8"));
const place = id => places.find(p => p.id === id);
const SAT = "2026-12-26", at = (h, m = 0) => h * 60 + m;
const state = (id, date, minutes, options) => openAt(place(id), date, minutes, options).state;
const text = (p, date, minutes, options) => openText(openAt(p, date, minutes, options), p, "en").replace(/[\u2066\u2069]/g, "");

test("open, not yet open, and closing time itself", () => {
	assert.equal(text(place("sables-cafe-liwa"), SAT, at(16)), "Open until 01:00");
	assert.equal(text({ id: "x", hours: Object.fromEntries(["sun", "mon", "tue", "wed", "thu", "fri", "sat"].map((d) => [d, [["08:00", "24:00"]]])) }, SAT, at(16)), "Open until midnight");
	assert.equal(text(place("sables-cafe-liwa"), SAT, at(12)), "Closed then. Opens 16:00");
	assert.equal(text(place("liwa-dates-store"), SAT, at(21, 59)), "Open until 22:00");
	assert.equal(text(place("liwa-dates-store"), SAT, at(22)), "Closed then", "tomorrow morning is not later today");
});

test("after midnight it is still last night, asked either way", () => {
	assert.equal(openAt(place("sables-cafe-liwa"), SAT, 1440 + 30).until, 1440 + 60);
	assert.equal(openAt(place("sables-cafe-liwa"), "2026-12-27", 30).until, 60);
	assert.equal(state("sables-cafe-liwa", "2026-12-27", 60), "closed");
	assert.equal(state("sables-cafe-liwa", SAT, 1440 + 60), "closed");
});

test("Friday's longer night belongs to Friday, not to Saturday morning's own hours", () => {
	assert.equal(openAt(place("liwa-village"), "2026-12-25", at(23)).until, 1440 + 120);
	assert.equal(state("liwa-village", "2026-12-26", at(1)), "open", "01:00 on Saturday is Friday night");
	assert.equal(state("liwa-village", "2026-12-25", at(1)), "closed", "01:00 on Friday is Thursday night, which ended at midnight");
	const split = { hours: { fri: [["08:00", "11:30"], ["13:30", "23:00"]] } };
	assert.equal(text(split, "2026-12-25", at(12)), "Closed then. Opens 13:30");
	assert.equal(text(split, SAT, at(12)), "Closed then", "no hours that day");
});

test("a place past its last day is closed, after its last night is over", () => {
	assert.equal(state("liwa-village", "2027-01-02", at(20)), "open");
	assert.equal(state("liwa-village", "2027-01-03", at(1)), "open");
	assert.equal(text(place("liwa-village"), "2027-01-03", at(20)), "Not running then");
	assert.equal(text(place("liwa-village"), "2026-12-10", at(20)), "Not running then");
	assert.equal(state("liwa-walk", "2027-01-05", at(20)), "closed");
});

test("hours nobody confirmed are unknown, and only a place with a number says call", () => {
	assert.equal(state("durrat-al-nukhba-farm", SAT, at(10)), "unknown");
	assert.equal(text(place("liwa-hotel"), SAT, at(10)), "Call first");
	assert.equal(text(place("mezairaa-fort"), SAT, at(10)), "Check first");
	assert.equal(text(place("tal-moreeb"), SAT, at(10)), "Always open");
	assert.equal(text({ hours: Object.fromEntries(["sun", "mon", "tue", "wed", "thu", "fri", "sat"].map(d => [d, [["00:00", "24:00"]]])) }, SAT, at(3)), "Always open");
});

test("an owner's word counts for its own day, and never makes a closed hour open", () => {
	const said = status => ({ today: SAT, says: { "sables-cafe-liwa": { status } } }), cafe = place("sables-cafe-liwa");
	assert.equal(text(cafe, SAT, at(18), said("closed")), "Closed today");
	assert.equal(text(cafe, SAT, 1440 + 30, said("closed")), "Closed today", "00:30 is the same cafe day");
	assert.equal(text(cafe, "2026-12-27", at(18), said("closed")), "Open until 01:00");
	assert.equal(text(cafe, SAT, at(18), said("busy")), "Open, but busy");
	assert.equal(openAt(cafe, SAT, at(12), said("open")).state, "closed");
	assert.equal(text({ id: "x", today: { status: "open" } }, SAT, at(12), { today: SAT }), "Open then");
	assert.equal(openAt({ id: "x", today: { status: "open" } }, SAT, at(12)).state, "unknown");
	assert.equal(openAt({ ...cafe, closedOn: SAT }, SAT, at(18)).why, "owner");
	assert.equal(openAt({ ...cafe, status: "closed" }, SAT, at(18)).state, "closed");
});

test("food left first, then open, then call first, then closed, keeping the order given", () => {
	const left = { id: "left", left: { date: SAT, until: "21:00" } }, options = { today: SAT };
	const list = [place("liwa-dates-store"), place("liwa-hotel"), place("almaha-cafe"), left, place("sables-cafe-liwa")];
	const order = minutes => sortOpen(list, SAT, minutes, options).map(r => [r.place.id, r.group]);
	assert.deepEqual(order(at(20)), [["left", "left"], ["liwa-dates-store", "open"], ["almaha-cafe", "open"], ["sables-cafe-liwa", "open"], ["liwa-hotel", "unknown"]]);
	assert.deepEqual(order(at(23)).map(r => r[1]), ["open", "open", "unknown", "unknown", "closed"]);
	assert.equal(text(left, SAT, at(20), options), "Food left until 21:00");
	assert.equal(openAt({ ...left, today: { status: "closed" } }, SAT, at(20), options).state, "closed");
	assert.equal(openAt(left, "2026-12-27", at(20), options).left, null);
});

test("both languages have the same words", () => assert.deepEqual(Object.keys(OPEN_WORDS.ar), Object.keys(OPEN_WORDS.en)));
