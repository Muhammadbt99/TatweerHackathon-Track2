// "Shops, meat and fuel": where to buy food and fill up near the station, and in Madinat Zayed, which the road from
// Abu Dhabi passes on the way to Liwa. Savage Club UAE, who camp there, told us this is what is hardest to find out.
// Named shops and fuel stations on OpenStreetMap, read 25 Dec 2026. Butchers, the government
// slaughterhouse in Liwa and the 24-hour fuel station: their own listings on Google Maps, looked up 25 Dec 2026.
import { el, icon } from './dom.js';
import { language, phoneShown, pick, t } from './words.js';
import { callLink } from './messages.js';
import { km, mapLink } from './eat.js';
import { nearStation } from './essentials.js';
import { distanceText } from './eat-view.js';

export const SHOPS = [
  { station: 'liwa', name: { en: 'Al Rokn Al Hadi supermarket', ar: 'سوبرماركت الركن الهادئ' }, lat: 23.1327, lon: 53.7993 },
  { station: 'liwa', name: { en: 'Mouqab Grocery', ar: 'بقالة موقب' }, lat: 23.1074, lon: 53.683, find: 'Mougab Grocery liwa' },
  { station: 'madinat-zayed', name: { en: 'Lulu Hypermarket', ar: 'لولو هايبرماركت' }, lat: 23.6383, lon: 53.7092, find: 'Lulu Hypermarket' },
  { station: 'madinat-zayed', name: { en: 'Al Dhafra Cooperative', ar: 'تعاونية الظفرة' }, lat: 23.6508, lon: 53.7067, find: 'Al Dhafra Cooperative' },
  { station: 'madinat-zayed', name: { en: 'SPAR', ar: 'سبار' }, lat: 23.6494, lon: 53.7073 },
];
// Where to get fresh meat. We don't print hours: they change on Fridays, so each has a phone number instead.
export const MEAT = [
  { station: 'liwa', name: { en: 'Liwa government slaughterhouse', ar: 'مسلخ مدينة ليوا' }, lat: 23.13962, lon: 53.80037, phone: '+97128989919' },
  { station: 'madinat-zayed', name: { en: 'Al Bidaa Butchery', ar: 'ملحمة البدع' }, lat: 23.64951, lon: 53.70485, phone: '+971568053000' },
  { station: 'madinat-zayed', name: { en: 'Al Daif Butchery', ar: 'ملحمة الضيف' }, lat: 23.65806, lon: 53.73106, phone: '+971567117965' },
];
// ADNOC Liwa (977)
const allDay = p => Math.abs(p.lat - 23.14181) < .0005 && Math.abs(p.lon - 53.7965) < .0005;

export const STOCK_WORDS = {
  en: { title: 'Shops, meat and fuel', charge: 'Electric car? Chargers on the map', shops: 'Shops', meats: 'Fresh meat', call: 'Call first', always: 'Open 24 hours', ring: 'Call', way: 'On the way, in Madinat Zayed', fuel: 'Fuel', hours: 'Hours on the map', group: 'Big group? Ask a place first', meat: 'Butchers in Madinat Zayed, on the way to Liwa. Call first:' },
  ar: { title: 'متاجر ولحوم ووقود', charge: 'سيارة كهربائية؟ نقاط الشحن على الخريطة', shops: 'متاجر', meats: 'لحوم طازجة', call: 'اتصل أولًا', always: 'مفتوح 24 ساعة', ring: 'اتصل', way: 'في الطريق، في مدينة زايد', fuel: 'وقود', hours: 'المواعيد على الخريطة', group: 'مجموعة كبيرة؟ اسأل المكان أولًا', meat: 'ملاحم في مدينة زايد، في الطريق إلى ليوا. اتصل أولًا:' },
};
export const stockWord = key => STOCK_WORDS[language()][key];

// `find`: a name that opens the right shop on Google Maps, with its hours (looked up 25 Dec 2026). The others get a pin:
// searching for "SPAR" by name opens shops in other cities.
const shopMap = p => p.find ? `https://www.google.com/maps/search/${encodeURIComponent(p.find)}/@${p.lat},${p.lon},16z` : mapLink(p);

const row = (p, far = null) => el('li', {},
  el('div', { class: 'eat-what' }, el('h4', { dir: 'auto' }, pick(p.name)), (far !== null || p.find || p.phone) && el('p', {}, [far !== null && distanceText(far), p.find && stockWord('hours'), p.phone && stockWord('call'), allDay(p) && stockWord('always')].filter(Boolean).join(' · '))),
  el('div', { class: 'eat-go' }, p.phone && el('a', { class: 'eat-call', href: callLink(p.phone), 'aria-label': `${stockWord('ring')} ${pick(p.name)}: ${phoneShown(p.phone)}` }, el('span', { dir: 'ltr' }, phoneShown(p.phone))), el('a', { class: 'eat-map', href: shopMap(p), target: '_blank', rel: 'noopener', 'aria-label': `${t('eat.map')}: ${pick(p.name)}` }, t('eat.map'))));

// Chargers: a live search, not a list of ours. On 25 Dec 2026 it showed an ADNOC one in Mezaira'a, open 24 hours, and
// two nearby marked "Temporarily closed", which a list of ours would get wrong.
const chargers = s => `https://www.google.com/maps/search/${encodeURIComponent('EV charging station')}/@${s.lat},${s.lon},12z`;

export function stockUp(station, essentials, { open = false } = {}) {
  const at = list => list.filter(s => s.station === station.id).map(s => ({ ...s, km: km(s, station) })).sort((a, b) => a.km - b.km);
  const fuel = nearStation(essentials, station).find(g => g.kind === 'fuel')?.places.filter(p => p.name) ?? [];
  const part = (title, rows) => rows.length > 0 && [el('h3', {}, stockWord(title)), el('ul', { class: 'eat' }, rows)];
  return el('details', { class: 'wish stock', open },
    el('summary', {}, icon('shop'), el('span', {}, stockWord('title'))),
    part('shops', at(SHOPS).map(p => row(p, p.km))),
    part('meats', at(MEAT).map(p => row(p, p.km))),
    part('fuel', fuel.map(p => row(p, p.km))),
    station.lat && el('a', { class: 'link stock-group', href: chargers(station), target: '_blank', rel: 'noopener' }, stockWord('charge')),
    station.id === 'liwa' && part('way', [...MEAT, ...SHOPS].filter(s => s.station === 'madinat-zayed').map(p => row(p))),
    station.id === 'liwa' && el('a', { class: 'link stock-group', href: `car.html?lang=${language()}#people=20` }, stockWord('group')));
}
