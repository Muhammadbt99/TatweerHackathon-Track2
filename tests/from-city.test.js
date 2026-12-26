// The road from Abu Dhabi: bus X60's times to tap, and when a driver sets off.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { busChips, busFor, cityNote, DRIVE, FROM_CITY } from "../js/from-city.js";
import { toMinutes } from "../js/time.js";
import { setLanguage } from "../js/words.js";

const { rides } = JSON.parse(readFileSync(new URL("../data/rides.json", import.meta.url), "utf8"));
const bus = busFor(rides, "town-liwa");

test("bus X60: 8 to Liwa and 6 back, about three hours each way, from both towns", () => {
	for (const town of ["town-liwa", "town-madinat-zayed"]) {
		const one = busFor(rides, town);
		assert.deepEqual([one.in.length, one.out.length, one.fare], [8, 6, 35]);
		for (const x of [...one.in, ...one.out]) assert.ok([145, 195].includes(Math.abs(toMinutes(x.town) - toMinutes(x.city))), `${town} ${x.town}`);
	}
	assert.equal(busFor(rides, "almaha-cafe"), null, "somebody who starts at a cafe came some other way");
});

test("the times to tap leave a way home the same day, and none has gone", () => {
	assert.deepEqual(busChips(bus, "arrive", null, -1000), ["09:45", "11:45", "13:45", "15:45", "17:45"]);
	assert.deepEqual(busChips(bus, "arrive", null, 13 * 60), ["13:45", "15:45", "17:45"]);
	assert.deepEqual(busChips(bus, "depart", toMinutes("11:45"), -1000), ["14:30", "16:30", "20:30"]);
	assert.deepEqual(busChips(bus, "depart", toMinutes("17:45"), -1000), ["20:30"]);
});

test("under each time: the other end of the bus, or the drive", () => {
	setLanguage("en");
	assert.equal(cityNote({ by: "bus", arrive: "09:45" }, "arrive", bus), "Leaves Abu Dhabi 06:30");
	assert.equal(cityNote({ by: "bus", depart: "20:30" }, "depart", bus), "Reaches Abu Dhabi 23:45");
	assert.equal(cityNote({ by: "bus", arrive: "10:00" }, "arrive", bus), "", "a bus we do not know");
	assert.equal(cityNote({ by: "car", station: "liwa", arrive: "12:00" }, "arrive", null), "From Abu Dhabi? Set off by 09:30");
	assert.equal(cityNote({ by: "car", station: "liwa", depart: "22:00" }, "depart", null), "Back in Abu Dhabi about 00:30");
	for (const by of ["taxi", "tour"]) assert.equal(cityNote({ by, station: "liwa", arrive: "12:00" }, "arrive", null), "");
	assert.ok(DRIVE.liwa > 134 && DRIVE["madinat-zayed"] > 99, "more than Google Maps said");
	assert.deepEqual(Object.keys(FROM_CITY.en), Object.keys(FROM_CITY.ar));
});
