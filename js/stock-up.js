// "Camping? Stock up": where to buy food and fill up near the station, and in Madinat Zayed, which the road from
// Abu Dhabi passes on the way to Liwa. Savage Club UAE, who camp there, told us this is what is hardest to find out.
// Named shops and fuel stations on OpenStreetMap, read 25 Dec 2026. The map gives no butcher near Liwa, so neither do we.
import { el, icon } from './dom.js';
import { language, pick, t } from './words.js';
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
export const STOCK_WORDS = {
  en: { title: 'Camping? Stock up', shops: 'Shops', way: 'On the way, in Madinat Zayed', fuel: 'Fuel', hours: 'Hours on the map', group: 'Big group? Ask a place first', meat: 'The map shows no butcher near Liwa. Try a big supermarket on your way in:' },
  ar: { title: 'تخيّم؟ تزوّد بما تحتاج', shops: 'متاجر', way: 'في الطريق، في مدينة زايد', fuel: 'وقود', hours: 'المواعيد على الخريطة', group: 'مجموعة كبيرة؟ اسأل المكان أولًا', meat: 'لا تُظهر الخريطة ملحمة قرب ليوا. جرّب سوبرماركت كبيرًا في طريقك:' },
};
export const stockWord = key => STOCK_WORDS[language()][key];

// `find`: a name that opens the right shop on Google Maps, with its hours (looked up 25 Dec 2026). The others get a pin:
// searching for "SPAR" by name opens shops in other cities.
const shopMap = p => p.find ? `https://www.google.com/maps/search/${encodeURIComponent(p.find)}/@${p.lat},${p.lon},16z` : mapLink(p);

const row = (p, far = null) => el('li', {},
  el('div', { class: 'eat-what' }, el('h4', { dir: 'auto' }, pick(p.name)), (far !== null || p.find) && el('p', {}, [far !== null && distanceText(far), p.find && stockWord('hours')].filter(Boolean).join(' · '))),
  el('div', { class: 'eat-go' }, el('a', { class: 'eat-map', href: shopMap(p), target: '_blank', rel: 'noopener', 'aria-label': `${t('eat.map')}: ${pick(p.name)}` }, t('eat.map'))));

export function stockUp(station, essentials, { open = false } = {}) {
  const near = SHOPS.filter(s => s.station === station.id).map(s => ({ ...s, km: km(s, station) })).sort((a, b) => a.km - b.km);
  const fuel = nearStation(essentials, station).find(g => g.kind === 'fuel')?.places.filter(p => p.name) ?? [];
  const part = (title, rows) => rows.length > 0 && [el('h3', {}, stockWord(title)), el('ul', { class: 'eat' }, rows)];
  return el('details', { class: 'wish stock', open },
    el('summary', {}, icon('shop'), el('span', {}, stockWord('title'))),
    part('shops', near.map(p => row(p, p.km))),
    part('fuel', fuel.map(p => row(p, p.km))),
    station.id === 'liwa' && part('way', SHOPS.filter(s => s.station === 'madinat-zayed').map(p => row(p))),
    station.id === 'liwa' && el('a', { class: 'link stock-group', href: `car.html?lang=${language()}#people=20` }, stockWord('group')));
}
