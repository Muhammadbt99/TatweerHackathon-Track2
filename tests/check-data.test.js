// Our data must fit together, and every fact must point to docs/sources.md. This is what lets
// someone add a station or a place as data alone (docs/scalability.md).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkData, loadRepo, planEveryStation, readSources } from "../scripts/check-data.js";

const SOURCES = [
	"| Id | Source | Date | What |",
	"| `gov` | [A ministry](https://example.org) (official) | 1 Dec | x |",
	"| `news` | [A paper](https://example.com) | 1 Dec | x |",
	"| `blog` | [A blog](https://example.net) | 1 Dec | x |",
].join("\n");

// A tiny but complete data pack: one station, one train, one place, one ride.
const pack = (change = (x) => x) => change({
	stations: {
		stations: [{ id: "st", status: "open", lat: 23, lon: 53 }, { id: "home", status: "open", lat: 24, lon: 54 }, { id: "next", status: "coming" }],
		trains: [{ id: "t1", fromStation: "home", toStation: "st", validFrom: "2026-12-10", validTo: "2027-01-03", confidence: "official", sourceIds: ["gov"] }],
		stationRules: { sourceIds: ["gov"] },
	},
	places: { places: [{ id: "cafe", nearestStation: "st", lastChecked: "2026-12-10", localOwned: null, ownerAgreed: false, sourceIds: ["news"] }] },
	rides: { rides: [{ id: "taxi", status: "confirmed", stations: ["st"], lastChecked: "2026-12-10", sourceIds: ["gov"] }] },
	drives: { sourceIds: ["news"], method: { en: "A map server", ar: "خادم خرائط" }, minutes: { "st|cafe": 5 } },
	sources: SOURCES,
});

describe("checking a data pack", () => {
	it("finds no problem in our real data", () => {
		assert.deepEqual(checkData(loadRepo()), []);
	});

	it("finds no problem in a small, complete pack", () => {
		assert.deepEqual(checkData(pack()), []);
	});

	it("reads which sources are official", () => {
		const { ids, official } = readSources(SOURCES);
		assert.deepEqual([...ids], ["gov", "news", "blog"]);
		assert.deepEqual([...official], ["gov"]);
	});

	it("refuses a drive-time method in one language only", () => {
		const problems = checkData(pack((p) => { p.drives.method = "A map server"; return p; }));
		assert.match(problems.join(), /method needs both en and ar/);
	});

	it("refuses a fact whose source is not in docs/sources.md", () => {
		const problems = checkData(pack((p) => { p.places.places[0].sourceIds = ["made-up"]; return p; }));
		assert.match(problems.join(), /cites "made-up"/);
	});

	it("refuses a new place with no date, or no drive time from its station", () => {
		const problems = checkData(pack((p) => {
			p.places.places.push({ id: "fort", nearestStation: "st", ownerAgreed: false, localOwned: null, sourceIds: ["news"] });
			return p;
		}));
		assert.ok(problems.some((x) => /fort: needs lastChecked/.test(x)));
		assert.ok(problems.some((x) => /fort: no drive time from st/.test(x)));
	});

	it("refuses a ride called confirmed on one unofficial source", () => {
		const one = checkData(pack((p) => { p.rides.rides[0].sourceIds = ["blog"]; return p; }));
		assert.match(one.join(), /"confirmed" needs an official source or two sources/);
		const two = checkData(pack((p) => { p.rides.rides[0].sourceIds = ["blog", "news"]; return p; }));
		assert.deepEqual(two, []);
	});

	it("refuses a train called official with no official source, or with no end date", () => {
		const problems = checkData(pack((p) => { Object.assign(p.stations.trains[0], { sourceIds: ["news"], validTo: undefined }); return p; }));
		assert.ok(problems.some((x) => /says official but has no official source/.test(x)));
		assert.ok(problems.some((x) => /needs validFrom and validTo/.test(x)));
	});

	it("lets a coming station wait for its trains and places, but not an open one without a position", () => {
		const problems = checkData(pack((p) => { p.stations.stations[0] = { id: "st", status: "open" }; return p; }));
		assert.match(problems.join(), /an open station needs lat and lon/);
	});

	it("plans a real day from every station people can pick, not just Liwa", () => {
		const plans = planEveryStation(loadRepo());
		assert.deepEqual(plans.map((p) => p.station).sort(), ["liwa", "madinat-zayed"]);
		for (const p of plans) assert.ok(p.order.length > 0, `${p.station} gets at least one place`);
	});
});
