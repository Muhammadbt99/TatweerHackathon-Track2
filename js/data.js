// Loads our data files and puts them in the shape the app uses.
const read = async name => {
  const response = await fetch(`data/${name}.json`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
};

// `extras: false`: only what a visit needs, for a page that must open fast on a bad signal (js/join.js).
export async function loadData({ extras = true } = {}) {
  const extra = name => (extras ? read(name).catch(() => null) : null);
  const [files, eat, essentials, fares, pickups] = await Promise.all([Promise.all(['stations', 'places', 'rides', 'drive-times'].map(read)),
    // places to eat, and toilets, mosques and cash near the station: nice to have, never a reason not to start
    extra('eat'), extra('essentials'), extra('fares'), extra('pickups')]);
  return shape(...files, eat, essentials, fares, pickups);
}

// Kept apart from the loading so the tests can use it too.
export function shape(stations, places, rides, drives, eat = null, essentials = null, fares = null, pickups = null) {
  const knownDrives = new Set(Object.keys(drives.minutes).flatMap(k => k.split('|')));
  return {
    places: places.places,
    eat: eat?.places ?? [], // restaurants and cafes from OpenStreetMap (scripts/eat.js)
    fares, // the lowest published train fares and entry prices (data/fares.json), for the cost of the day
    pickups: pickups?.places ?? [], // where a ride can be asked for, from or to (js/any-ride.js)
    essentials: essentials?.places ?? [], // toilets, mosques, cash, pharmacies, clinics, fuel (scripts/essentials.js)
    events: places.events ?? [], // festival events on a date: names only, as no times are published
    plan: { places: places.places, drives }, // what the planner needs
    drives,
    rides: Array.isArray(rides) ? rides : rides.rides,
    advice: rides.advice ?? null,
    // A station you can plan from is one we know drives for. Abu Dhabi, where people start, is not.
    stations: stations.stations.filter(s => s.status === 'coming' || knownDrives.has(s.id)),
    trains: stations.trains,
    railPhone: stations.stationRules?.helpPhone ?? null,
    gatesClose: stations.stationRules?.gatesCloseMinutesBefore ?? null, // minutes before the train
    checked: { trains: stations.checked, places: places.checked, rides: rides.checked ?? places.checked, drives: drives.checked },
  };
}
