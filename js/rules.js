// The numbers we chose. They are our own choices, not official railway rules.
// Change them here and the whole app follows.
export const RULES = {
  busEarly: 10,      // minutes to be back at the stop before a bus home
  leaveStation: 15,  // minutes to get off the train and out of the station
  backBefore: 30,    // minutes to be back before the train. A user may raise it, never lower it.
  backBeforeMax: 90,
  taxiWait: 15,      // off a bus: minutes kept free for the taxi back from the festival
  shortFestival: 60, // the festival stay may go down to this many minutes, to leave time for one local place
  maxPlaces: 4,      // the most we suggest
  farDay: 360,       // a car here for this long can also drive to the other town
  fortDay: 300, // on a visit shorter than this we do not send anyone to a fort that may be locked; they can still add it
  longStop: 75,      // by road: more minutes than this at one shop, cafe or fort, and we look for another place...
  fillDrive: 30,     // ...that adds no more driving than this
  mostPlaces: 6,     // the most you can add yourself
  longDay: 120,      // more than this many minutes to spare: stay longer at each place...
  longStay: 1.5,     // ...up to half as long again...
  keepSpare: 60,     // ...but always keep this many minutes to spare
  stillTime: 60,     // with this much to spare, say "you still have time: add a place"
  maxWait: 15,       // we may wait this long outside a place for it to open
  getReady: 15,      // "Now" says "get ready" this many minutes before leaving
  mayMiss: 10,       // this many minutes after "leave by", we say you may miss the train
  taxiSeats: 4,      // people in one taxi, unless rides.json says otherwise
  late: 15,          // one press of "running late"
  meals: [['12:00', '14:30'], ['18:30', '21:00']], // lunch and dinner
  mealOverlap: 45,   // only plan a meal if this much of it falls inside the visit
  extraDrive: 45,    // we add at most this much driving just to eat at mealtime or wait less. More, and we ask first.
  shareDrive: 20,    // minutes more driving, at most, so that places as good as each other can take turns. Our choice.
  // We only suggest forts and dunes while there is light. 17:40 is the earliest sunset of the season at Tal
  // Moreeb (docs/sources.md: tad-sun-moreeb), so it is safe all season; later months may need their own. Once a month's times are checked, add them as '01': [dawn, dusk].
  daylight: ['07:00', '17:40'],
  daylightByMonth: {},
};

// ---------- how people come ----------
// A trip with `by` came by road; one without it came by train. Whoever drives, or is driven, leaves from the last
// place when they like. A bus goes back from where they got off, and doesn't wait.
export const WAYS = ['car', 'train', 'bus', 'taxi', 'tour'];
// How many of you: one tap on a cafe's screen is for up to MOST (visits.py MOST_PEOPLE). A convoy or a tour coach can be
// more: those plan the day the same way, and call or write to each place instead, so nobody fakes 50 people with a tap.
export const MOST = 12, BIGGER = [15, 20, 25, 30, 40, 50];
export const sizesFor = (by, demo = false) => [...Array.from({ length: MOST }, (_, i) => i + 1), ...(!demo && ['car', 'tour'].includes(by) ? BIGGER : [])];
// one step up or down from n, staying in the list
export const nextSize = (n, by, way, demo) => { const sizes = sizesFor(way, demo); return (by > 0 ? sizes.find(x => x > n) : sizes.findLast(x => x < n)) ?? (by > 0 ? sizes.at(-1) : 1); };
export const byRoad = trip => !!trip.by;
export const goesBack = trip => !trip.by || trip.by === 'bus';
// The two towns, as a place to start from. Their drives are borrowed from a place in the middle of each.
export const TOWNS = { 'town-liwa': { station: 'liwa', at: 'mezairaa-fort' }, 'town-madinat-zayed': { station: 'madinat-zayed', at: 'latte-cafe' } };
// Where the day begins, as an id our drive times know.
export const startOf = trip => TOWNS[trip.start]?.at ?? trip.start ?? trip.station;
// Minutes to be back before the train or the bus. A car leaves when they say.
export const leastEarly = trip => (byRoad(trip) ? RULES.busEarly : RULES.backBefore);
export const backEarly = trip => (goesBack(trip) ? Math.max(trip.backBefore ?? 0, leastEarly(trip)) : 0);
// Minutes before they can set off after getting in.
export const offIn = trip => (byRoad(trip) ? 0 : RULES.leaveStation);

// [dawn, dusk] on a date such as "2026-12-19".
export const daylightOn = date => RULES.daylightByMonth[date.slice(5, 7)] ?? RULES.daylight;

