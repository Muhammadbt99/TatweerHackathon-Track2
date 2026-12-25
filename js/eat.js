// Where to eat: restaurants, cafes and fast food near the station, from OpenStreetMap (data/eat.json,
// made by scripts/eat.js). The same code shapes the map's answer and sorts the list in the app.
import { googlePage } from './on-google.js';

const KINDS = ['restaurant', 'cafe', 'fast_food'];

// Straight-line distance in km between two points on the earth.
export function km(a, b) {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// By road, from one of our places (or a station) to anywhere: the road to the nearest place whose road we know, then straight on.
// From the festival it is about 30 km to town, but only 17 in a straight line. Straight where we know no road near it.
export function roadKm(data, from, p) {
  const known = data.drives?.km, straight = km(from, p);
  if (!known || !from.id || straight < 0.3) return straight;
  const road = id => (id === from.id ? 0 : known[`${from.id}|${id}`] ?? known[`${id}|${from.id}`]);
  const near = data.places.filter(q => typeof q.lat === 'number' && typeof road(q.id) === 'number').map(q => ({ id: q.id, d: km(q, p) })).sort((a, b) => a.d - b.d)[0];
  return near && near.d < 5 ? Math.max(straight, road(near.id) + near.d) : straight;
}

// OpenStreetMap's elements → our places: { id, name: { en, ar }, kind, lat, lon, station }.
// Only named places of the three kinds; the nearest station is the one it belongs to; one entry per id.
export function eatShape(elements, stations) {
  const seen = new Set(), out = [];
  for (const e of elements ?? []) {
    const tags = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lon = e.lon ?? e.center?.lon;
    const id = `${e.type}/${e.id}`;
    if (!KINDS.includes(tags.amenity) || typeof lat !== 'number' || typeof lon !== 'number' || seen.has(id)) continue;
    const en = tags['name:en'] ?? (/[؀-ۿ]/.test(tags.name ?? '') ? null : tags.name);
    const ar = tags['name:ar'] ?? (/[؀-ۿ]/.test(tags.name ?? '') ? tags.name : null);
    if (!en && !ar) continue;
    seen.add(id);
    const near = stations.map(s => ({ id: s.id, d: km({ lat, lon }, s) })).sort((a, b) => a.d - b.d)[0];
    out.push({ id, name: { ...(en && { en }), ...(ar && { ar }) }, kind: tags.amenity,
      lat: Math.round(lat * 1e5) / 1e5, lon: Math.round(lon * 1e5) / 1e5, station: near.id });
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

// Our own checked places to eat first (cafes, restaurants, the hotel's restaurant), then the map's, leaving out a
// map entry that is one of ours (within 200 m). Each: { id, name, kind, lat, lon, km, phone?, ours }.
// { from: '08:00', to: '02:00' } if a place opens and closes at the same times every day, else null: we don't show half of it.
export function usualHours(hours) {
  const days = Object.values(hours ?? {}), one = JSON.stringify(days[0]);
  if (days.length !== 7 || days[0].length !== 1 || days.some(d => JSON.stringify(d) !== one)) return null;
  const [from, to] = days[0][0];
  return { from, to: to === '24:00' ? '00:00' : to };
}

const OUR_KINDS = ['cafe', 'restaurant', 'hotel'];
// A festival's food (`eats` in data/places.json says how much there is) comes too, on the days it runs: `date`.
export function whereToEat(data, station, from = station, date = null) {
  const reach = station.id === 'liwa' ? 60 : 30; // km, as scripts/eat.js asks the map
  const ours = data.places.filter(p => OUR_KINDS.includes(p.kind) && p.status !== 'closed' && typeof p.lat === 'number' && km(p, station) <= reach)
    .map(p => ({ id: p.id, name: p.name, kind: p.kind === 'hotel' ? 'restaurant' : p.kind, lat: p.lat, lon: p.lon,
      phone: p.phone ?? null, hours: usualHours(p.hours), note: usualHours(p.hours) ? null : p.hoursNote ?? null, ours: true }));
  const map = (data.eat ?? []).filter(p => p.station === station.id && !ours.some(o => km(o, p) < 0.2))
    .map(p => ({ ...p, hours: usualHours(p.hours), week: p.hours ?? null, ours: false }));
  const festival = data.places.filter(p => p.eats && km(p, station) <= reach && date && !(p.validFrom > date) && !(p.validTo < date))
    .map(p => ({ id: p.id, name: p.name, kind: 'festival', eats: p.eats, lat: p.lat, lon: p.lon, phone: null, hours: null, note: null, ours: false }));
  return [...ours, ...map, ...festival].map(p => ({ ...p, km: from === station ? km(p, from) : roadKm(data, from, p) })).sort((a, b) => a.km - b.km);
}

// A link that opens the place in the phone's own maps app: its own page if we know it, or else a pin.
export const mapLink = p => googlePage(p.id) ?? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lon}`;
