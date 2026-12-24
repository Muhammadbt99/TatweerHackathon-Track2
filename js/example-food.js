// Made-up businesses for "Food near the station", so a visitor (or a judge) can see how a listing, its menu
// and a WhatsApp order work before real businesses have joined. They are in no data file and on no server.
// Each one says "Example: made up" on its card. They have no phone, no WhatsApp and no place on the map,
// so nobody can call, order from or drive to a business that does not exist. They show only while a
// station has fewer than SHOW_UNTIL real listings. The names are checked against data/: none is a real place.

export const SHOW_UNTIL = 3;

const item = (name, nameAr, price, picture) => ({ name, nameAr, price, photo: null, picture: `photos/${picture}.jpg` });

export const EXAMPLE_FOOD = [
  {
    id: 'example-kitchen', station: 'liwa', kind: 'restaurant', facts: ['no-steps', 'family-seating', 'big-groups', 'lang-ar', 'lang-ur'],
    name: { en: 'Bait Al Rutab Kitchen', ar: 'مطبخ بيت الرطب' },
    about: { en: 'Home cooking. Order before you arrive.', ar: 'طبخ بيتي. اطلب قبل وصولك.' },
    menu: [item('Chicken machboos', 'مجبوس دجاج', 35, 'machboos'), item('Chicken biryani', 'برياني دجاج', 30, 'biryani'), item('Samosa, 5 pieces', 'سمبوسة، 5 قطع', 10, 'samosa'), item('Fresh lemon mint', 'ليمون بالنعناع', 12, 'lemon-mint')],
    left: { what: { en: 'Chicken machboos', ar: 'مجبوس دجاج' }, n: 4, price: 15 },
  },
  {
    id: 'example-stall', station: 'liwa', kind: 'stall', facts: ['no-steps', 'takes-cards'],
    name: { en: 'Sadu Corner', ar: 'ركن السدو' },
    about: { en: 'Karak and luqaimat, made while you wait.', ar: 'كرك ولقيمات تُحضّر أمامك.' },
    menu: [item('Karak', 'كرك', 3, 'karak'), item('Luqaimat, 10 pieces', 'لقيمات، 10 قطع', 10, 'luqaimat'), item('Arabic coffee', 'قهوة عربية', 8, 'arabic-coffee')],
    left: { what: { en: 'Luqaimat, 10 pieces', ar: 'لقيمات، 10 قطع' }, n: 2, price: 0 },
  },
  {
    id: 'example-farm', station: 'liwa', kind: 'farm',
    name: { en: 'Al Waha Farm Dates', ar: 'تمور مزرعة الواحة' },
    about: { en: 'Dates from a family farm, packed to take home.', ar: 'تمور من مزرعة عائلية، مغلّفة لتأخذها معك.' },
    menu: [item('Fresh yellow dates, 1 kg', 'تمر أصفر طازج، 1 كغ', 40, 'fresh-dates'), item('Date pastries, a box', 'معجنات بالتمر، علبة', 20, 'date-pastries'), item('A pot of Arabic coffee', 'دلة قهوة عربية', 15, 'coffee-pot')],
  },
  {
    id: 'example-bakery', station: 'madinat-zayed', kind: 'shop',
    name: { en: 'Dhafra Bread Corner', ar: 'ركن خبز الظفرة' },
    about: { en: 'Fresh cheese and zaatar bread for the road.', ar: 'خبز طازج بالجبن والزعتر للطريق.' },
    menu: [item('Cheese bread', 'خبز بالجبن', 7, 'cheese-bread'), item('Zaatar bread', 'خبز بالزعتر', 5, 'zaatar-bread'), item('Karak', 'كرك', 3, 'karak')],
    left: { what: { en: 'Cheese bread', ar: 'خبز بالجبن' }, n: 6, price: 3 },
  },
];

// The examples for one station, in one language, shaped like a real listing (js/listing.js), with example: true.
// None when the station already has enough real ones. `ends` ({ date, until }) also gives them their food left today
// (js/left.js): only the demo does, so nobody waiting for a train sees made-up food at the top of the real page.
export function examplesFor(station, lang, real = 0, ends = null) {
  if (real >= SHOW_UNTIL) return [];
  return EXAMPLE_FOOD.filter(p => p.station === station).map(p => ({
    ...p, example: true, name: p.name[lang] ?? p.name.en, about: p.about[lang] ?? p.about.en,
    phone: null, whatsapp: null, cover: null, picture: p.menu[0].picture, today: null,
    left: ends && p.left ? { ...p.left, ...ends, what: p.left.what[lang] ?? p.left.what.en } : null,
  }));
}
