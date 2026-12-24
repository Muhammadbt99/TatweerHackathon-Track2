// The made-up cafe in the demo. The example board never uses a real business's
// name. This cafe is added in memory, only in the demo, and is in no data file.

export const EXAMPLE_ID = 'example-cafe';
const STANDS_NEAR = 'almaha-cafe'; // it borrows the drives to other places from a real place in Mezaira'a...
const FROM_STATION = 8; // ...but the drive from Liwa Station is made up, like the cafe: 8 minutes each way

const ALL_DAY = Object.fromEntries(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map(day => [day, [['08:00', '24:00']]]));

export const exampleCafe = {
  id: EXAMPLE_ID, example: true, name: { en: 'Rimal Cafe', ar: 'مقهى رمال' },
  what: { en: 'A made-up cafe, so you can try the Visitor Board.', ar: 'مقهى خيالي لتجربة لوحة الزوار.' },
  kind: 'cafe', nearestStation: 'liwa', minutes: 45, hours: ALL_DAY, status: 'open',
  localOwned: true, ownerAgreed: false, phone: null, whatsapp: null,
};

// { 'almaha-cafe|dhafeer-fort': 2 } → also { 'example-cafe|dhafeer-fort': 2 }
function withCopy(table) {
  const copies = Object.entries(table).filter(([pair]) => pair.split('|').includes(STANDS_NEAR))
    .map(([pair, n]) => [pair.split('|').map(id => (id === STANDS_NEAR ? EXAMPLE_ID : id)).join('|'), n]);
  return { ...table, ...Object.fromEntries(copies), [`${STANDS_NEAR}|${EXAMPLE_ID}`]: 1 };
}

export function withExample(data) {
  const minutes = { ...withCopy(data.drives.minutes), [`liwa|${EXAMPLE_ID}`]: FROM_STATION, [`${EXAMPLE_ID}|liwa`]: FROM_STATION };
  const drives = { ...data.drives, minutes, km: withCopy(data.drives.km) };
  const places = [...data.places, exampleCafe];
  return { ...data, places, drives, plan: { places, drives } };
}
