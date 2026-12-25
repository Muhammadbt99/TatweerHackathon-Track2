// Past trips and trip links. Both stay out of any server: history is kept only on this phone (it survives
// "End my trip", and "Clear" removes it), and a shared link carries the trip inside itself, after the #,
// which browsers never send to a server.
import { load, save } from './store.js';
import { RULES, TOWNS, WAYS, backEarly, leastEarly } from './rules.js';

export const TRIPS_MOST = 12;

const sameTrip = (a, b) => a.date === b.date && a.station === b.station;

// A trip as kept and as put in a link: the station, how they come, the date, the times as minutes, and the places in order.
export const tripOf = (trip, order, sunset) => ({ station: trip.station, date: trip.date, arrive: trip.arrive, depart: trip.depart, order: [...order],
  ...(trip.by && { by: trip.by, start: trip.start }),
  ...(sunset && { sunset }), // minutes at the dune, when they stay for the sunset (js/sunset.js)
  ...(backEarly(trip) > leastEarly(trip) && { backBefore: trip.backBefore }) }); // only when they asked to be back sooner

// "Start my day" keeps the trip; starting the same day again replaces it. Newest first.
export function remember(trip, order, sunset) {
  const kept = { ...tripOf(trip, order, sunset), people: trip.people }; // how many: for "Same as last time", never in a link
  const trips = [kept, ...(load('trips') ?? []).filter(x => !sameTrip(x, kept))].slice(0, TRIPS_MOST);
  save('trips', trips);
  return trips;
}

export const pastTrips = () => load('trips') ?? [];
export const forgetTrips = () => save('trips', []);

// base64url of a short JSON: { s, d, a, p, o }, and b when they want to be back sooner than usual
export function tripCode(trip) {
  const text = JSON.stringify({ s: trip.station, d: trip.date, a: trip.arrive, p: trip.depart, o: trip.order, b: trip.backBefore, w: trip.by, f: trip.start, u: trip.sunset });
  const bytes = new TextEncoder().encode(text);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const isMinutes = v => Number.isInteger(v) && v >= 0 && v < 2880;
const isId = v => typeof v === 'string' && /^[a-z0-9-]{1,60}$/.test(v);

// The other way; null for anything that is not a trip we made.
export function readTripCode(code) {
  try {
    const text = new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
    const { s, d, a, p, o, b, w, f, u } = JSON.parse(text);
    if (!isId(s) || !/^\d{4}-\d{2}-\d{2}$/.test(d) || !isMinutes(a) || !isMinutes(p) || p <= a) return null;
    if (!Array.isArray(o) || o.length > 12 || !o.every(isId)) return null;
    if (b !== undefined && !(Number.isInteger(b) && b > leastEarly({ by: w }) && b <= RULES.backBeforeMax)) return null;
    if (w !== undefined && !(WAYS.includes(w) && w !== 'train' && isId(f) && (!f.startsWith('town-') || Object.hasOwn(TOWNS, f)))) return null;
    if (u !== undefined && ![30, 45, 60].includes(u)) return null;
    return { station: s, date: d, arrive: a, depart: p, order: o, ...(w && { by: w, start: f }), ...(b && { backBefore: b }), ...(u && { sunset: u }) };
  } catch { return null; }
}

export const tripLink = (trip, base = location.href) => new URL(`trip.html#${tripCode(trip)}`, base).href;
