// "Shops, meat and fuel": where to buy food and fill up near the station, and in Madinat Zayed, which the road from
// Abu Dhabi passes on the way to Liwa. Savage Club UAE, who camp there, told us this is what is hardest to find out.
// Every shop, butcher and slaughterhouse here has its own Google Maps listing, looked up 25 Dec 2026. Fuel: OpenStreetMap.
import { el, icon } from './dom.js';
import { language, phoneShown, pick, t } from './words.js';
import { callLink } from './messages.js';
import { km, mapLink } from './eat.js';
import { pageLink } from './on-google.js';
import { nearStation } from './essentials.js';
import { distanceText } from './eat-view.js';

export const SHOPS = [
  { station: 'liwa', name: { en: 'ADCOOP supermarket', ar: 'سوبرماركت أدكوب' }, lat: 23.14046, lon: 53.79666, page: '13802820479669109607' },
  { station: 'liwa', name: { en: 'Village Supermarket', ar: 'القرية سوبرماركت' }, lat: 23.13894, lon: 53.79671, page: '5356779467804438549' },
  { station: 'liwa', name: { en: 'Mougab Grocery', ar: 'بقالة موقب' }, lat: 23.1074, lon: 53.683, page: '11559831320585937647' },
  { station: 'madinat-zayed', name: { en: 'Lulu Hypermarket', ar: 'لولو هايبرماركت' }, lat: 23.6383, lon: 53.7092, page: '3193489299058859942' },
  { station: 'madinat-zayed', name: { en: 'Al Dhafra Cooperative', ar: 'تعاونية الظفرة' }, lat: 23.6522, lon: 53.7062, page: '10949899155494404016' },
];
// Where to get fresh meat. We don't print hours: they change on Fridays, so each has a phone number instead.
export const MEAT = [
  { station: 'liwa', name: { en: 'Liwa government slaughterhouse', ar: 'مسلخ مدينة ليوا' }, lat: 23.13962, lon: 53.80037, phone: '+97128989919', page: '14529804477006495763', ask: true },
  { station: 'madinat-zayed', name: { en: 'Al Bidaa Butchery', ar: 'ملحمة البدع' }, lat: 23.64951, lon: 53.70485, phone: '+971568053000', page: '5649742015415626120' },
  { station: 'madinat-zayed', name: { en: 'Al Daif Butchery', ar: 'ملحمة الضيف' }, lat: 23.65806, lon: 53.73106, phone: '+971567117965', page: '576928183171989398' },
];
// Three ADNOC stations are open 24 hours on Google Maps (25 Dec 2026): Liwa (977), Madinat Zayed (962) and Marabia Aldafra (742).
export const ALL_DAY = [[23.14181, 53.7965, '3504570568564854495'], [23.65781, 53.70397, '12878438313177159584'], [23.61457, 53.71794, '8177957570015891143']];
const allDay = p => ALL_DAY.find(([lat, lon]) => Math.abs(p.lat - lat) < .0005 && Math.abs(p.lon - lon) < .0005);

export const STOCK_WORDS = {
  en: { title: 'Shops, meat and fuel', charge: 'Electric car? Chargers on the map', shops: 'Shops: the map has their hours', meats: 'Fresh meat: call first', always: 'Open 24 hours', ring: 'Call', ask: 'Ask if they sell meat', way: 'On the way, in Madinat Zayed', fuel: 'Fuel', group: 'Big group? Ask a place first', meat: 'Butchers in Madinat Zayed, on the way to Liwa. Call first:' },
  ar: { title: 'متاجر ولحوم ووقود', charge: 'سيارة كهربائية؟ نقاط الشحن على الخريطة', shops: 'متاجر: مواعيدها على الخريطة', meats: 'لحوم طازجة: اتصل أولًا', always: 'مفتوح 24 ساعة', ring: 'اتصل', ask: 'اسألهم إن كانوا يبيعون اللحم', way: 'في الطريق، في مدينة زايد', fuel: 'وقود', group: 'مجموعة كبيرة؟ اسأل المكان أولًا', meat: 'ملاحم في مدينة زايد، في الطريق إلى ليوا. اتصل أولًا:' },
};
export const stockWord = key => STOCK_WORDS[language()][key];

// `page`: Google's number for the place, so Map opens its own page, with today's hours.
export const shopMap = p => { const page = p.page ?? allDay(p)?.[2]; return page ? pageLink(page) : mapLink(p); };

const row = (p, far = null) => el('li', {},
  el('div', { class: 'eat-what' }, el('h4', { dir: 'auto' }, pick(p.name)), far !== null && el('p', {}, [distanceText(far), allDay(p) && stockWord('always'), p.ask && stockWord('ask')].filter(Boolean).join(' · '))),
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
