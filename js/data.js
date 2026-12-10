// Loads our four data files and puts them in the shape the app uses.
const read = async name => {
  const response = await fetch(`data/${name}.json`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response.json();
};

export async function loadData() {
  return shape(...await Promise.all(['stations', 'places', 'rides', 'drive-times'].map(read)));
}

// The web pages our facts came from: every link in docs/sources.md.
export async function loadSources() {
  const text = await (await fetch('docs/sources.md')).text();
  const links = [...text.matchAll(/\[([^\]]+)\]\((https:[^)\s]+)\)/g)].map(([, name, url]) => ({ name, url }));
  return links.filter((x, i) => links.findIndex(y => y.url === x.url) === i);
}

// Kept apart from the loading so the tests can use it too.
export function shape(stations, places, rides, drives) {
  const knownDrives = new Set(Object.keys(drives.minutes).flatMap(k => k.split('|')));
  return {
    places: places.places,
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
