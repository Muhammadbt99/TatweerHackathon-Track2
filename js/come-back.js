// When the day is over, one small card on Now: the places they went to, a message to any of them that sells, and the next
// real date worth coming back for. Everything in it is already on this phone.
import { el, icon } from './dom.js';
import { dateText, language, pick } from './words.js';
import { dubaiDate } from './time.js';
import { now } from './clock.js';
import { whatsappLink } from './messages.js';
import { load } from './store.js';

export const COME_WORDS = {
  en: { title: 'You went to', order: 'Order again', write: 'Send a message', ask: 'Hello! I visited {place} on {date}. Can I order from you?', item: 'Hello! I ordered {item} from {place} on {date}. Can I order it again?', next: 'Next holiday: {name}, {date}' },
  ar: { title: 'زرت', order: 'اطلب مرة أخرى', write: 'أرسل رسالة', ask: 'مرحبًا! زرت {place} يوم {date}. هل يمكنني الطلب منكم؟', item: 'مرحبًا! طلبت {item} من {place} يوم {date}. هل يمكنني طلبه مرة أخرى؟', next: 'العطلة القادمة: {name}، {date}' },
};
const say = (key, vars = {}) => COME_WORDS[language()][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// The next holiday in data/calendar.json after `date`, or null. Only dates already fixed are in that file.
export const nextHoliday = (calendar, date) => (calendar?.holidays ?? []).filter(h => h.date > date).sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;

// { id, name, whatsapp, item }: the places of the day, then anybody else they ordered from that day on our food page.
// An order is kept as { id, name, item, whatsapp, date } (SHAPES.orders in js/store.js), on this phone only.
export function visited(day, places, orders = []) {
  const mine = orders.filter(o => o.date === day.trip.date), ordered = id => mine.find(o => o.id === id);
  const stops = day.stops.map(s => places.find(p => p.id === s.id)).filter(Boolean)
    .map(p => ({ id: p.id, name: p.name, whatsapp: p.example ? null : p.whatsapp ?? null, item: ordered(p.id)?.item ?? null }));
  return [...stops, ...mine.filter(o => !stops.some(s => s.id === o.id)).map(({ id, name, whatsapp, item }) => ({ id, name, whatsapp, item }))];
}

export function comeBackCard(app) {
  const { trip } = app.day, list = visited(app.day, app.data.places, load('orders') ?? []);
  if (!list.length) return null;
  const words = p => say(p.item ? 'item' : 'ask', { place: pick(p.name), item: pick(p.item), date: dateText(trip.date) });
  const next = el('p', { class: 'come-next', hidden: true });
  fetch('data/calendar.json').then(r => r.json()).then(calendar => {
    const day = nextHoliday(calendar, dubaiDate(now()));
    if (day) { next.append(icon('clock'), say('next', { name: pick(day.name), date: dateText(day.date) })); next.hidden = false; }
  }).catch(() => {}); // no signal and not saved: the card is fine without it
  return el('section', { class: 'come-back', 'aria-labelledby': 'come-back-title' },
    el('h2', { id: 'come-back-title' }, say('title')),
    el('ul', {}, list.map(p => el('li', {}, el('span', { dir: 'auto' }, pick(p.name)),
      p.whatsapp && el('a', { class: 'plain', href: whatsappLink(p.whatsapp, words(p)), target: '_blank', rel: 'noopener', 'aria-label': `${say(p.item ? 'order' : 'write')}: ${pick(p.name)}` }, icon('chat'), say(p.item ? 'order' : 'write'))))),
    next);
}
