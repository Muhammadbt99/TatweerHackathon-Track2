// Drive times for a new place: node scripts/drives.js <place id> [--write]
// Asks the public OSRM server once for the drives between that place, both stations and every other place.
// Without --write it only prints them. With --write it adds the minutes and km that are missing, and never changes one we have.
import { readFileSync, writeFileSync } from 'node:fs';

const file = name => new URL(`../data/${name}.json`, import.meta.url);
const read = name => JSON.parse(readFileSync(file(name), 'utf8'));
const [id] = process.argv.slice(2).filter(a => !a.startsWith('--')), write = process.argv.includes('--write');

const { places } = read('places'), stations = read('stations').stations ?? read('stations'), drives = read('drive-times');
const place = places.find(p => p.id === id);
if (!place) { console.error(`No place called "${id}" in data/places.json.`); process.exit(1); }

// The road to Liwa Station is not on the map OSRM uses, so its drives start where that road meets Lane 2915,
// plus 90 seconds and 1 km for the road (docs/sources.md, "How we placed Liwa Station").
const GATE = { lat: 23.1187, lon: 53.8102, seconds: 90, km: 1 };
const AT_GATE = ['liwa', 'liwa-station-coffee'];
const spot = p => (AT_GATE.includes(p.id) ? { id: p.id, ...GATE } : { id: p.id, lat: p.lat, lon: p.lon, seconds: 0, km: 0 });
const known = new Set(Object.keys(drives.minutes).flatMap(pair => pair.split('|')));
const others = [...stations, ...places].filter(p => p.id !== id && known.has(p.id) && p.lat).map(spot), here = spot(place), all = [here, ...others];

const url = `https://router.project-osrm.org/table/v1/driving/${all.map(p => `${p.lon},${p.lat}`).join(';')}?annotations=duration,distance`;
const response = await fetch(url, { headers: { 'User-Agent': 'route-check/1.0' }, signal: AbortSignal.timeout(40000) });
const table = await response.json();
if (table.code !== 'Ok') { console.error('OSRM gave no answer:', table.code ?? response.status); process.exit(1); }

let added = 0;
for (let j = 1; j < all.length; j++) for (const [a, b] of [[0, j], [j, 0]]) {
  if (table.durations[a][b] === null) { console.error(`No road found: ${all[a].id} to ${all[b].id}`); process.exit(1); }
  const pair = `${all[a].id}|${all[b].id}`, extra = [all[a], all[b]];
  const minutes = Math.round((table.durations[a][b] + extra[0].seconds + extra[1].seconds) / 60);
  const km = Math.round((table.distances[a][b] / 1000 + extra[0].km + extra[1].km) * 10) / 10;
  const had = drives.minutes[pair], hadKm = drives.km[pair];
  console.log(`${pair.padEnd(48)} ${String(minutes).padStart(4)} min ${String(km).padStart(6)} km${had === undefined ? '' : `   (we have ${had} min, ${hadKm ?? 'no'} km: kept)`}`);
  if (had === undefined) drives.minutes[pair] = minutes;
  if (hadKm === undefined) drives.km[pair] = km; // without it My day has no taxi price
  if (had === undefined || hadKm === undefined) added++;
}
if (write && added) writeFileSync(file('drive-times'), `${JSON.stringify(drives, null, 1)}\n`);
console.log(write ? `${added} added.` : `${added} missing. Add --write to save them.`);
