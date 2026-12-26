// What a visitor needs near the station besides food: toilets, a mosque, cash, a pharmacy, fuel and a clinic,
// from OpenStreetMap (data/essentials.json, made by scripts/essentials.js). Only what the map says.
import { km } from './eat.js';

// the kinds in the order a visitor fresh off a train looks for them
export const ESSENTIALS = ['toilets', 'mosque', 'atm', 'pharmacy', 'health', 'fuel'];
const AMENITY = { toilets: 'toilets', place_of_worship: 'mosque', atm: 'atm', bank: 'atm', pharmacy: 'pharmacy',
  hospital: 'health', clinic: 'health', doctors: 'health', fuel: 'fuel' };
const MOSQUE_NAME = /mosque|masjid|مسجد|جامع|مصلى/i;

// OpenStreetMap's elements → { id, kind, name?, lat, lon, station }. A place of worship counts as a mosque only when
// the map says so (religion=muslim, or the word in its name). A name is kept when the map has one; many have none.
export function essentialShape(elements, stations) {
  const seen = new Set(), out = [];
  for (const e of elements ?? []) {
    const tags = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    const id = `${e.type}/${e.id}`, kind = AMENITY[tags.amenity];
    if (!kind || typeof lat !== 'number' || typeof lon !== 'number' || seen.has(id)) continue;
    if (tags.amenity === 'place_of_worship' && tags.religion !== 'muslim' && !MOSQUE_NAME.test(`${tags.name ?? ''} ${tags['name:en'] ?? ''}`)) continue;
    seen.add(id);
    const en = tags['name:en'] ?? (/[؀-ۿ]/.test(tags.name ?? '') ? null : tags.name);
    const ar = tags['name:ar'] ?? (/[؀-ۿ]/.test(tags.name ?? '') ? tags.name : null);
    const near = stations.map(s => ({ id: s.id, d: km({ lat, lon }, s) })).sort((a, b) => a.d - b.d)[0];
    out.push({ id, kind, ...((en || ar) && { name: { ...(en && { en }), ...(ar && { ar }) } }),
      lat: Math.round(lat * 1e5) / 1e5, lon: Math.round(lon * 1e5) / 1e5, station: near.id });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

// For one station: each kind the map has, with its nearest few, nearest first. [{ kind, places: [{ ..., km }] }]
// Only what is really near: past NEAR_KM it is a drive across the desert, not "near the station".
export const NEAR_KM = 15;
export function nearStation(list, station, most = 3, far = p => km(p, station)) {
  const here = (list ?? []).filter(p => p.station === station.id).map(p => ({ ...p, km: far(p) })).filter(p => p.km <= NEAR_KM);
  return ESSENTIALS.map(kind => ({ kind, places: oneEach(here.filter(p => p.kind === kind)).sort((a, b) => a.km - b.km).slice(0, most) }))
    .filter(g => g.places.length);
}

// The map often has one place twice or three times (a point and its building): within SAME_KM of each other it is
// one place. The one with the most of its name kept (English and Arabic) stands for it.
const SAME_KM = 0.15;
const named = p => Object.keys(p.name ?? {}).length;
function oneEach(places) {
  const kept = [];
  for (const p of [...places].sort((a, b) => named(b) - named(a))) if (!kept.some(k => km(k, p) < SAME_KM)) kept.push(p);
  return kept;
}
