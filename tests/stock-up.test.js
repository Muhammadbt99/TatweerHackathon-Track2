import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_DAY, MEAT, SHOPS, STOCK_WORDS } from "../js/stock-up.js";
import { km } from "../js/eat.js";
import { readFileSync } from "node:fs";

test("every shop is within 15 km of the station it is under, with a name in both languages", () => {
	const { stations } = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url)));
	for (const s of [...SHOPS, ...MEAT]) {
		assert.ok(s.name.en && s.name.ar);
		assert.ok(km(s, stations.find((x) => x.id === s.station)) < 15, s.name.en);
	}
	for (const m of MEAT) assert.match(m.phone, /^\+971\d{8,9}$/, m.name.en);
	assert.deepEqual(Object.keys(STOCK_WORDS.en), Object.keys(STOCK_WORDS.ar));
});

test("every shop, butcher and fuel station opens its own page on the map", () => {
	const pages = [...SHOPS, ...MEAT].map((s) => s.page).concat(ALL_DAY.map((p) => p[2]));
	for (const page of pages) assert.match(page, /^\d{15,20}$/);
	assert.equal(new Set(pages).size, pages.length, "no two places share a page");
	const fuel = JSON.parse(readFileSync(new URL("../data/essentials.json", import.meta.url), "utf8")).places.filter((p) => p.kind === "fuel");
	for (const [lat, lon] of ALL_DAY) assert.ok(fuel.some((p) => Math.abs(p.lat - lat) < 0.0005 && Math.abs(p.lon - lon) < 0.0005), `${lat},${lon}`);
});
