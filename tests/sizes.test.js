// How many of you: up to 12 by train, bus or taxi; a convoy or a tour can be 50.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MOST, nextSize, sizesFor } from "../js/rules.js";

test("a car trip or a tour can be a big group; the others stop where one tap stops", () => {
	for (const way of ["car", "tour"]) assert.equal(sizesFor(way).at(-1), 50);
	for (const way of ["", "bus", "taxi", undefined]) assert.equal(sizesFor(way).at(-1), MOST);
	assert.equal(sizesFor("tour", true).at(-1), MOST, "the demo's cafe always takes a tap");
	assert.match(readFileSync(new URL("../visits.py", import.meta.url), "utf8"), new RegExp(`MOST_PEOPLE = ${MOST}\\b`));
});

test("plus and minus walk the list and stop at its ends", () => {
	assert.equal(nextSize(2, 1, "tour"), 3);
	assert.equal(nextSize(12, 1, "tour"), 15);
	assert.equal(nextSize(15, -1, "tour"), 12);
	assert.equal(nextSize(50, 1, "tour"), 50);
	assert.equal(nextSize(12, 1, "taxi"), 12);
	assert.equal(nextSize(1, -1, "car"), 1);
});
