// The numbers we chose. They are our own choices, not official railway rules.
// Change them here and the whole app follows.
export const RULES = {
  leaveStation: 15,  // minutes to get off the train and out of the station
  backBefore: 30,    // minutes to be back before the train. A user may raise it, never lower it.
  backBeforeMax: 90,
  maxPlaces: 4,      // the most we suggest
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
  // We only suggest forts and dunes while there is light. 17:40 is the earliest sunset of the season at Tal
  // Moreeb (docs/sources.md: tad-sun-moreeb), so it is safe all season; later months may need their own. Once a month's times are checked, add them as '01': [dawn, dusk].
  daylight: ['07:00', '17:40'],
  daylightByMonth: {},
};

// [dawn, dusk] on a date such as "2026-12-19".
export const daylightOn = date => RULES.daylightByMonth[date.slice(5, 7)] ?? RULES.daylight;

