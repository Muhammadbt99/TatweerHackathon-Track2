// Where to eat: the map's answer shaped into places, and the list a visitor sees.
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { eatShape, roadKm, whereToEat, km, mapLink, usualHours } from "../js/eat.js";
import { withHours } from "../js/data.js";

const liwa = { id: "liwa", lat: 23.1265, lon: 53.8212 };
const zayed = { id: "madinat-zayed", lat: 23.662922, lon: 53.741563 };

test("the map's answer becomes named places of three kinds, each at its nearest station", () => {
	const elements = [
		{ type: "node", id: 1, lat: 23.13, lon: 53.80, tags: { amenity: "restaurant", name: "مطعم الحضارة", "name:en": "Alhadarah" } },
		{ type: "way", id: 2, center: { lat: 23.66, lon: 53.70 }, tags: { amenity: "cafe", name: "Latte" } },
		{ type: "node", id: 3, lat: 23.13, lon: 53.80, tags: { amenity: "fuel", name: "ADNOC" } }, // not food
		{ type: "node", id: 4, lat: 23.13, lon: 53.80, tags: { amenity: "cafe" } }, // no name
		{ type: "node", id: 1, lat: 23.13, lon: 53.80, tags: { amenity: "restaurant", name: "Alhadarah" } }, // seen
	];
	assert.deepEqual(eatShape(elements, [liwa, zayed]), [
		{ id: "node/1", name: { en: "Alhadarah", ar: "مطعم الحضارة" }, kind: "restaurant", lat: 23.13, lon: 53.8, station: "liwa" },
		{ id: "way/2", name: { en: "Latte" }, kind: "cafe", lat: 23.66, lon: 53.7, station: "madinat-zayed" },
	]);
});

test("our own places come with the map's, nearest first, and a map entry that is one of ours is left out", () => {
	const data = {
		places: [
			{ id: "almaha", name: { en: "Almaha" }, kind: "cafe", lat: 23.135, lon: 53.775, phone: null },
			{ id: "fort", name: { en: "Fort" }, kind: "fort", lat: 23.13, lon: 53.82 }, // not food
			{ id: "far", name: { en: "Far" }, kind: "cafe", lat: 24.4, lon: 54.4 }, // too far
		],
		eat: [
			{ id: "node/9", name: { en: "Almaha Cafe" }, kind: "cafe", lat: 23.1351, lon: 53.7751, station: "liwa" }, // ours
			{ id: "node/8", name: { en: "Near" }, kind: "fast_food", lat: 23.127, lon: 53.822, station: "liwa" },
			{ id: "node/7", name: { en: "Other town" }, kind: "cafe", lat: 23.66, lon: 53.74, station: "madinat-zayed" },
		],
	};
	const list = whereToEat(data, liwa);
	assert.deepEqual(list.map((p) => [p.id, p.ours]), [["node/8", false], ["almaha", true]]);
	assert.ok(list[0].km < list[1].km);
	assert.equal(mapLink(list[0]), "https://www.google.com/maps/search/?api=1&query=23.127,53.822");
});

test("a festival's food is on the list on the days it runs, and only near its station", () => {
	const data = JSON.parse(readFileSync(new URL("../data/places.json", import.meta.url), "utf8"));
	const ids = (station, date) => whereToEat({ places: data.places ?? data, eat: [] }, station, station, date).filter((p) => p.eats).map((p) => p.id);
	assert.deepEqual(ids(liwa, "2026-12-26").sort(), ["liwa-village", "liwa-walk"]);
	assert.deepEqual(ids(liwa, "2027-01-03"), ["liwa-walk"]);
	assert.deepEqual(ids(liwa, "2027-01-04"), []);
	assert.deepEqual(ids(zayed, "2026-12-26"), []);
});

test("km is the distance on the earth", () => {
	assert.equal(Math.round(km(liwa, zayed)), 60);
});

test("a place's hours show only when they are the same every day", () => {
	const all = (h) => Object.fromEntries(["sun", "mon", "tue", "wed", "thu", "fri", "sat"].map((d) => [d, h]));
	assert.deepEqual(usualHours(all([["08:00", "24:00"]])), { from: "08:00", to: "00:00" });
	assert.equal(usualHours({ ...all([["08:00", "24:00"]]), fri: [["14:00", "24:00"]] }), null);
	assert.equal(usualHours(all([["08:00", "12:00"], ["16:00", "22:00"]])), null);
	assert.equal(usualHours(null), null);
});

test("hours we read by hand go on the map's places, and add the ones the map doesn't have", () => {
	const map = [{ id: "node/1", name: { en: "A" }, kind: "restaurant", lat: 23.13, lon: 53.8, station: "liwa" }];
	const list = withHours(map, [{ id: "node/1", phone: "+971" }, { id: "b", name: { en: "B" } }]);
	assert.deepEqual(list.map((p) => [p.id, p.name.en, p.phone ?? null]), [["node/1", "A", "+971"], ["b", "B", null]]);
	assert.deepEqual(withHours(map, null), map); // offline or missing: the map's list, as before
	const { places } = JSON.parse(readFileSync(new URL("../data/eat-hours.json", import.meta.url), "utf8"));
	for (const p of places) {
		assert.ok(usualHours(p.hours), `${p.id}: the same hours all seven days`);
		assert.ok(p.name.en && ["restaurant", "cafe"].includes(p.kind) && typeof p.lat === "number" && p.station, p.id);
	}
});

test("from the festival, town is as far as the road, not as the crow flies", () => {
	const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
	const data = { places: read("places.json").places, drives: read("drive-times.json") };
	const festival = data.places.find((p) => p.id === "liwa-village"), asmaa = read("eat-hours.json").places.find((p) => p.name.en.startsWith("Asmaa"));
	assert.ok(km(festival, asmaa) < 20);
	const road = roadKm(data, festival, asmaa);
	assert.ok(road > 28 && road < 34, String(road));
	assert.equal(roadKm(data, festival, festival), 0);
	assert.equal(roadKm({ places: data.places }, festival, asmaa), km(festival, asmaa)); // no road times loaded
});

test("Map opens a place's own page on Google where we know it, and never one for a place that is gone", async () => {
	const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8")).places;
	const { googlePage, hoursOnGoogle } = await import("../js/on-google.js");
	const { openAt, openText } = await import("../js/open-at.js");
	const places = [...read("places"), ...read("eat"), ...read("eat-hours")];
	assert.match(mapLink({ id: "almaha-cafe", lat: 1, lon: 2 }), /^https:\/\/www\.google\.com\/maps\?cid=\d{15,20}$/);
	for (const p of places) if (p.status === "closed") assert.equal(googlePage(p.id), null, p.id);
	const essentials = read("essentials");
	assert.ok(essentials.filter((p) => p.kind === "health" && p.station === "liwa").every((p) => googlePage(p.id)), "a clinic's Map shows if it is open");
	assert.equal(googlePage("sables-cafe-liwa"), null, "its own hours differ from Google's");
	const starbucks = places.find((p) => p.name.en === "Starbucks");
	assert.ok(hoursOnGoogle(starbucks.id) && googlePage(starbucks.id));
	assert.equal(openText(openAt(starbucks, "2026-12-26", 600), starbucks, "en"), "Hours on the map");
});
