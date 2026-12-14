// What a visitor needs near each station besides food: toilets, mosques, ATMs and banks, pharmacies, clinics and
// hospitals, fuel. From OpenStreetMap. Run it again to refresh:  npm run essentials
// Writes data/essentials.json. Only what the map says: a kind, where it is, and a name when it has one.
import { readFileSync, writeFileSync } from "node:fs";
import { essentialShape } from "../js/essentials.js";

// metres around each station, as for places to eat (scripts/eat.js)
const RADIUS = { liwa: 60000, "madinat-zayed": 30000 };
const STATIONS = Object.keys(RADIUS);
const KINDS = "toilets|place_of_worship|atm|bank|pharmacy|hospital|clinic|doctors|fuel";
const SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]; // the second when the first is busy

const stations = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url))).stations;
const around = STATIONS.map((id) => stations.find((s) => s.id === id))
	.map((s) => `nwr(around:${RADIUS[s.id]},${s.lat},${s.lon})["amenity"~"^(${KINDS})$"];`).join("");
const query = `[out:json][timeout:90];(${around});out center tags;`;

let response;
for (const server of [...SERVERS, ...SERVERS]) { // twice round: the servers are often busy for a moment
	response = await fetch(server, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "qadimoon-data-refresh" },
		body: `data=${encodeURIComponent(query)}`,
	}).catch(() => null);
	if (response?.ok) break;
}
if (!response?.ok) throw new Error(`OpenStreetMap answered ${response?.status ?? "nothing"}`);
const { elements } = await response.json();

const places = essentialShape(elements, stations.filter((s) => STATIONS.includes(s.id)));
const today = new Date().toISOString().slice(0, 10);
writeFileSync(new URL("../data/essentials.json", import.meta.url), `${JSON.stringify({
	note: "Toilets, mosques, ATMs and banks, pharmacies, clinics and hospitals, and fuel within 60 km of Liwa station and 30 km of Madinat Zayed station, from OpenStreetMap (© OpenStreetMap contributors, ODbL). Made by scripts/essentials.js.",
	checked: today,
	sourceIds: ["osm"],
	places,
}, null, 1)}\n`);
console.log(`${places.length} essentials written to data/essentials.json`);
