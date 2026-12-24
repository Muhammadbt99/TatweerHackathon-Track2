import { test } from "node:test";
import assert from "node:assert/strict";
import { SHOPS, STOCK_WORDS } from "../js/stock-up.js";
import { km } from "../js/eat.js";
import { readFileSync } from "node:fs";

test("every shop is within 15 km of the station it is under, with a name in both languages", () => {
	const { stations } = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url)));
	for (const s of SHOPS) {
		assert.ok(s.name.en && s.name.ar);
		assert.ok(km(s, stations.find((x) => x.id === s.station)) < 15, s.name.en);
	}
	assert.deepEqual(Object.keys(STOCK_WORDS.en), Object.keys(STOCK_WORDS.ar));
});
