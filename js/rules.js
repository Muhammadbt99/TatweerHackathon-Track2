// The numbers we chose. They are our own choices, not official railway rules.
// Change them here and the whole app follows.
export const RULES = {
  leaveStation: 15,  // minutes to get off the train and out of the station
  backBefore: 30,    // minutes to be back before the train. A user may raise it, never lower it.
  backBeforeMax: 90,
  maxPlaces: 4,
  maxWait: 15,       // we may wait this long outside a place for it to open
  getReady: 15,      // "Now" says "get ready" this many minutes before leaving
  mayMiss: 10,       // this many minutes after "leave by", we say you may miss the train
  late: 15,          // one press of "running late"
  meals: [['12:00', '14:30'], ['18:30', '21:00']], // lunch and dinner
  mealOverlap: 45,   // only plan a meal if this much of it falls inside the visit
  daylight: ['07:00', '17:40'], // we only suggest forts and dunes while there is light (December)
};

// Places that only open for part of the year (first day, last day).
// From the hoursNote in places.json: the festival runs 11 Dec 2026 to 2 Jan 2027.
export const SEASONS = { 'liwa-village': ['2026-12-11', '2027-01-02'] };
