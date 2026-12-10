// A tiny made-up Al Dhafra, so the tests never depend on real timetables.
const everyDay = periods => Object.fromEntries(
  ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map(d => [d, periods]));

export const place = (id, extra = {}) => ({
  id, name: id, kind: 'farm', town: 'Liwa', minutes: 30, hours: everyDay([['08:00', '22:00']]),
  localOwned: true, ownerAgreed: false, status: 'open', ...extra,
});

export const data = () => ({
  places: [
    place('farm'),
    place('cafe', { kind: 'cafe' }),
    place('dune', { kind: 'nature', localOwned: false, hours: null }),
    place('fort', { kind: 'fort', localOwned: false }),
  ],
  drives: {
    safetyFactor: 1.2,
    minutes: {
      'st|farm': 10, 'st|cafe': 15, 'st|dune': 25, 'st|fort': 5,
      'farm|cafe': 5, 'farm|dune': 20, 'farm|fort': 8, 'cafe|dune': 15, 'cafe|fort': 12, 'dune|fort': 22,
    },
  },
});

// Saturday, 10:20 to 13:50: the three-and-a-half-hour day visitor.
export const trip = (extra = {}) => ({
  date: '2026-12-12', station: 'st', arrive: 620, depart: 830, backBefore: 30, people: 4, ...extra,
});

export { everyDay };
