// The messages we write for people: to a business, and to their friends.
import { t, tripWords, dateText, pick, clockDay, peopleText } from './words.js';
import { el } from './dom.js';
import { clockText } from './time.js';
import { tripLink, tripOf } from './trips.js';
import { sunsetStay } from './sunset-day.js';
import { goesBack } from './rules.js';
import { needsCheck } from './planner.js';

const digits = phone => phone.replace(/\D/g, '');
export const callLink = phone => `tel:${phone.replace(/[^\d+]/g, '')}`;

const group = (n, lang) => peopleText(n, lang);

// "Hello! We are coming to ..." in English or Arabic, whichever the business prefers.
// Where we are not sure of the hours, it asks about them too.
export const BIG = 10; // a group this big asks if there is room
export function visitMessage(place, trip, at, lang) {
  const text = t(trip.people >= BIG ? 'messageBig' : 'message', { place: pick(place.name, lang), date: dateText(trip.date, lang), people: group(trip.people, lang), time: clockText(at) }, lang);
  return needsCheck(place) ? `${text} ${t('tellOpen', {}, lang)}` : text;
}

// Only on Instagram: it can't be handed a message, so the words are copied on the way out.
export const canWrite = place => Boolean(place.whatsapp || place.phone || place.instagram);
export const instagramButton = (place, words) => el('a', { class: 'big', target: '_blank', rel: 'noopener', href: `https://www.instagram.com/${place.instagram}/`,
  onclick: () => { navigator.clipboard?.writeText(words()).catch(() => {}); } }, t('openInstagram'));
export const whatsappLink = (phone, text) => `https://wa.me/${digits(phone)}?text=${encodeURIComponent(text)}`;

export function planText(app, plan) {
  const trip = app.trip();
  return [
    `${t('shareTitle', { station: app.stationName() })}${t('comma')}${dateText(trip.date)}`,
    tripWords(trip, 'shareArrive', { time: clockText(trip.arrive) }),
    ...plan.stops.map(s => t('sharePlace', { time: clockDay(s.begin), place: app.placeName(s.id) })),
    tripWords(trip, 'shareLeave', { time: clockDay(plan.leaveBy) }),
    goesBack(trip) && tripWords(trip, 'shareTrain', { time: clockDay(trip.depart) }), // a train after midnight says "(next day)"
  ].filter(Boolean).join('\n');
}

// The text in a box with a Copy button, for a browser that will not let us use its clipboard directly.
export function copySheet(app, title, text) {
  const box = el('textarea', { class: 'copy-box', readOnly: true, rows: 8, dir: 'auto', 'aria-label': title, value: text });
  app.sheet(title, box, el('button', { class: 'big', type: 'button', onclick: () => {
    box.select();
    if (document.execCommand('copy')) app.toast(t('copied'));
  } }, t('copyIt')));
}

export async function sharePlan(app, plan) {
  // the link opens this day, read-only, on any phone: the trip rides in the link, nothing is sent to us
  const text = `${planText(app, plan)}\n${t('shareSee', { link: tripLink(tripOf(app.trip(), app.order, sunsetStay(app))) })}`;
  if (navigator.share) {
    try { await navigator.share({ text }); return; } catch (error) { if (error.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    app.toast(t('copied'));
  } catch {
    copySheet(app, t('share'), text); // last resort: show it, so people can copy it themselves
  }
}
