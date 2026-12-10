// The made-up cafe in the demo. No real business has joined the Visitor Board yet, so we never
// show it with a real one. This cafe is added in memory, only in the demo, and is in no data file.

export const EXAMPLE_ID = 'example-cafe';
const STANDS_NEAR = 'almaha-cafe'; // it borrows the driving times of a real place in the same street

const ALL_DAY = Object.fromEntries(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map(day => [day, [['08:00', '24:00']]]));

export const exampleCafe = {
  id: EXAMPLE_ID, example: true, name: { en: 'Example Cafe', ar: 'مقهى المثال' },
  what: { en: 'A made-up cafe, so you can try the Visitor Board.', ar: 'مقهى خيالي لتجربة لوحة الزوار.' },
  kind: 'cafe', nearestStation: 'liwa', minutes: 45, hours: ALL_DAY, status: 'open',
  localOwned: true, ownerAgreed: false, phone: null, whatsapp: null,
};

// { 'liwa|almaha-cafe': 8 } → also { 'liwa|example-cafe': 8 }
function withCopy(table) {
  const copies = Object.entries(table).filter(([pair]) => pair.split('|').includes(STANDS_NEAR))
    .map(([pair, n]) => [pair.split('|').map(id => (id === STANDS_NEAR ? EXAMPLE_ID : id)).join('|'), n]);
  return { ...table, ...Object.fromEntries(copies), [`${STANDS_NEAR}|${EXAMPLE_ID}`]: 1 };
}

export function withExample(data) {
  const drives = { ...data.drives, minutes: withCopy(data.drives.minutes), km: withCopy(data.drives.km) };
  const places = [...data.places, exampleCafe];
  return { ...data, places, drives, plan: { places, drives } };
}
