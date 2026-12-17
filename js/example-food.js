// Made-up businesses for "Food near the station", so a visitor (or a judge) can see how a listing, its menu
// and a WhatsApp order work before real businesses have joined. They are in no data file and on no server.
// Each one says "Example: made up" on its card. They have no phone, no WhatsApp and no place on the map,
// so nobody can call, order from or drive to a business that does not exist. They show only while a
// station has fewer than SHOW_UNTIL real listings. The names are checked against data/: none is a real place.

export const SHOW_UNTIL = 3;

const item = (name, nameAr, price) => ({ name, nameAr, price, photo: null });

export const EXAMPLE_FOOD = [
  {
    id: 'example-kitchen', station: 'liwa', kind: 'restaurant',
    name: { en: 'Bait Al Rutab Kitchen', ar: 'مطبخ بيت الرطب' },
    about: { en: 'Home cooking for train visitors. Order before you arrive.', ar: 'طبخ بيتي لزوار القطار. اطلب قبل وصولك.' },
    menu: [item('Chicken machboos', 'مجبوس دجاج', 35), item('Lamb harees', 'هريس لحم', 30), item('Fresh lemon mint', 'ليمون بالنعناع', 12)],
  },
  {
    id: 'example-stall', station: 'liwa', kind: 'stall',
    name: { en: 'Sadu Corner', ar: 'ركن السدو' },
    about: { en: 'Karak and luqaimat, made while you wait.', ar: 'كرك ولقيمات تُحضّر أمامك.' },
    menu: [item('Karak', 'كرك', 3), item('Luqaimat, 10 pieces', 'لقيمات، 10 قطع', 10), item('Arabic coffee and dates', 'قهوة عربية وتمر', 8)],
  },
  {
    id: 'example-farm', station: 'liwa', kind: 'farm',
    name: { en: 'Al Waha Farm Dates', ar: 'تمور مزرعة الواحة' },
    about: { en: 'Dates from a family farm, packed to take home on the train.', ar: 'تمور من مزرعة عائلية، مغلّفة لتأخذها معك في القطار.' },
    menu: [item('Khalas dates, 1 kg', 'تمر خلاص، 1 كغ', 40), item('Date paste, 500 g', 'معجون تمر، 500 غ', 20), item('Rutab box', 'علبة رطب', 35)],
  },
  {
    id: 'example-bakery', station: 'madinat-zayed', kind: 'shop',
    name: { en: 'Dhafra Bread Corner', ar: 'ركن خبز الظفرة' },
    about: { en: 'Fresh regag and manakish for the train.', ar: 'رقاق ومناقيش طازجة للقطار.' },
    menu: [item('Regag with egg and cheese', 'رقاق بالبيض والجبن', 7), item('Zaatar manakish', 'مناقيش زعتر', 5), item('Tea', 'شاي', 2)],
  },
];

// The examples for one station, in one language, shaped like a real listing (js/listing.js), with example: true.
// None when the station already has enough real ones.
export function examplesFor(station, lang, real = 0) {
  if (real >= SHOW_UNTIL) return [];
  return EXAMPLE_FOOD.filter(p => p.station === station).map(p => ({
    ...p, example: true, name: p.name[lang] ?? p.name.en, about: p.about[lang] ?? p.about.en,
    phone: null, whatsapp: null, cover: null, today: null,
  }));
}
