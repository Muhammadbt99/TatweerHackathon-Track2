// Where to eat near each station people arrive at: restaurants, cafes and fast food from OpenStreetMap.
// Run it again to refresh:  npm run eat
// Writes data/eat.json. Only what the map says: a name, a kind, where it is. Nothing is added by hand;
// places marked permanently closed on Google Maps, or not found there (25 Dec 2026), are left out.
import { readFileSync, writeFileSync } from "node:fs";
import { eatShape } from "../js/eat.js";

// metres around each station: the Liwa oasis is a 100 km arc of villages, so it gets more room
const RADIUS = { liwa: 60000, "madinat-zayed": 30000 };
const STATIONS = Object.keys(RADIUS);
const KINDS = "restaurant|cafe|fast_food";
const SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]; // the second when the first is busy

const stations = JSON.parse(readFileSync(new URL("../data/stations.json", import.meta.url))).stations;
const around = STATIONS.map((id) => stations.find((s) => s.id === id))
	.map((s) => `nwr(around:${RADIUS[s.id]},${s.lat},${s.lon})["amenity"~"^(${KINDS})$"]["name"];`).join("");
const query = `[out:json][timeout:60];(${around});out center tags;`;

let response;
for (const server of SERVERS) {
	response = await fetch(server, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "qadimoon-data-refresh" },
		body: `data=${encodeURIComponent(query)}`,
	}).catch(() => null);
	if (response?.ok) break;
}
if (!response?.ok) throw new Error(`OpenStreetMap answered ${response?.status ?? "nothing"}`);
const { elements } = await response.json();

const GONE = new Set(["node/10018259480", "node/11114236123", "node/11505874219", "node/6181252348", "node/6181252349"]);
const FIXED = { "node/4305002091": { en: "City Mall food court", ar: "ردهة مطاعم سيتي مول" } }; // the map's name has a typing mistake
const places = eatShape(elements, stations.filter((s) => STATIONS.includes(s.id)))
	.filter((p) => !GONE.has(p.id)).map((p) => (FIXED[p.id] ? { ...p, name: FIXED[p.id] } : p));
const today = new Date().toISOString().slice(0, 10);
writeFileSync(new URL("../data/eat.json", import.meta.url), `${JSON.stringify({
	note: "Restaurants, cafes and fast food within 60 km of Liwa station and 30 km of Madinat Zayed station, from OpenStreetMap (© OpenStreetMap contributors, ODbL). Made by scripts/eat.js.",
	checked: today,
	sourceIds: ["osm"],
	places,
}, null, 1)}\n`);
console.log(`${places.length} places to eat written to data/eat.json`);
