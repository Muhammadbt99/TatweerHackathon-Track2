// Help on the Now screen: the UAE's emergency numbers, what to do if you miss the train home, and phrases to
// show a seller. All works with no signal: the numbers and phrases are here, the trains and stays are in our data.
import { el, icon } from './dom.js';
import { t, pick, language } from './words.js';
import { callLink } from './messages.js';
import { nextTrain } from './live.js';
import { taxiOf } from './rides.js';
import { time, nextDay } from './screen-day.js';

// The UAE's own numbers: police, ambulance, civil defence (fire). Free from any phone, also without a SIM.
export const EMERGENCY = [['police', '999'], ['ambulance', '998'], ['fire', '997']];

export function emergencyCard(app) {
  return el('section', { class: 'emergency', 'aria-labelledby': 'emergency-title' },
    el('h2', { id: 'emergency-title' }, t('help.emergency')),
    el('ul', {}, EMERGENCY.map(([what, number]) => el('li', {},
      el('a', { href: callLink(number) },
        el('strong', {}, number), ' ', el('span', {}, t(`help.${what}`)))))),
    app.data.railPhone && el('p', {}, t('help.rail'), ' ', el('a', { class: 'rail-call', href: callLink(app.data.railPhone) }, icon('phone'), el('span', { dir: 'ltr' }, app.data.railPhone))));
}

// If you miss the train home: the next train (tomorrow's, after the last one), somewhere to stay near the
// station with a number to call, and the taxi and Etihad Rail numbers. Open by itself once the train is at risk.
export function missCard(app) {
  const { trip } = app.day;
  const next = nextTrain(app.data.trains, trip.station, trip.date, trip.depart);
  const stays = app.data.places.filter(p => p.kind === 'hotel' && p.nearestStation === trip.station && p.phone);
  const taxi = taxiOf(app.data.rides, trip.station);
  return el('details', { class: 'miss-card' },
    el('summary', {}, icon('train'), t('help.missTitle', { time: time(trip.depart) })),
    el('ol', {},
      el('li', {}, next ? [t('help.next', { time: time(next.at) }), nextDay(next.at)] : t('help.noNext')),
      ...stays.map(p => el('li', {}, t('help.stay', { place: pick(p.name).replace(/\s*\(.*\)$/, '') }), ' ',
        el('a', { href: callLink(p.phone) }, icon('phone'), t('help.callStay')))),
      taxi?.phone && el('li', {}, t('help.taxi'), ' ', el('a', { href: callLink(taxi.phone) }, icon('phone'), taxi.phone)),
      app.data.railPhone && el('li', {}, t('help.ticket'), ' ', el('a', { href: callLink(app.data.railPhone) }, icon('phone'), app.data.railPhone))));
}

// Phrases to show a seller: the other language large, so the seller can read it, and yours small under it.
const PHRASES = [
  ['السلام عليكم', 'Hello'],
  ['بكم هذا؟', 'How much is this?'],
  ['ممكن أتذوق؟', 'Can I taste it?'],
  ['هل هذا من مزرعتكم؟', 'Is this from your farm?'],
  ['كيلو واحد، لو سمحت', 'One kilo, please'],
  ['هل أستطيع الدفع بالبطاقة؟', 'Can I pay by card?'],
  ['ممكن تغلّفه؟ سأركب القطار', 'Can you wrap it? I am taking the train'],
  ['أين أقرب مسجد؟', 'Where is the nearest mosque?'],
  ['ممكن تطلب لي تاكسي إلى محطة القطار؟', 'Can you call me a taxi to the train station?'],
  ['شكرًا جزيلًا', 'Thank you very much'],
];
export const phrases = () => PHRASES.map(([ar, en]) => (language() === 'ar' ? { show: en, mine: ar, dir: 'ltr', lang: 'en' } : { show: ar, mine: en, dir: 'rtl', lang: 'ar' }));

export function phrasesSheet(app) {
  app.redoSheet = () => phrasesSheet(app); // in the other language, if it changes while open
  app.sheet(t('help.phrasesTitle'),
    el('p', { class: 'quiet' }, t('help.phrasesWhy')),
    el('ul', { class: 'phrases' }, phrases().map(p => el('li', {},
      el('strong', { lang: p.lang, dir: p.dir }, p.show), el('span', {}, p.mine)))));
}

export const phrasesLink = app => el('button', { class: 'food-link phrases-link', type: 'button', onclick: () => phrasesSheet(app) },
  el('span', { class: 'food-link-node' }, icon('chat')),
  el('span', {}, el('strong', {}, t('help.phrasesTitle')), el('small', {}, t('help.phrasesWhy'))),
  icon('go'));
