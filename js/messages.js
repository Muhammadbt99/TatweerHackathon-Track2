// The messages we write for people: to a business, and to their friends.
import { t, dateText, pick, clockDay } from './words.js';
import { clockText } from './time.js';
import { tripLink, tripOf } from './trips.js';

const digits = phone => phone.replace(/\D/g, '');
export const callLink = phone => `tel:${phone.replace(/[^\d+]/g, '')}`;

const group = (n, lang) => (n === 1 ? t('onePerson', {}, lang) : t('manyPeople', { n }, lang));

// "Hello! We are coming to ..." in English or Arabic, whichever the business prefers.
export function visitMessage(place, trip, at, lang) {
  return t('message', { place: pick(place.name, lang), date: dateText(trip.date, lang), people: group(trip.people, lang), time: clockText(at) }, lang);
}

export const whatsappLink = (phone, text) => `https://wa.me/${digits(phone)}?text=${encodeURIComponent(text)}`;

export function planText(app, plan) {
  const trip = app.trip();
  return [
    `${t('shareTitle', { station: app.stationName() })}, ${dateText(trip.date)}`,
    t('shareArrive', { time: clockText(trip.arrive) }),
    ...plan.stops.map(s => t('sharePlace', { time: clockDay(s.begin), place: app.placeName(s.id) })),
    t('shareLeave', { time: clockDay(plan.leaveBy) }),
    t('shareTrain', { time: clockDay(trip.depart) }), // a train after midnight says "(next day)"
  ].join('\n');
}

export async function sharePlan(app, plan) {
  // the link opens this day, read-only, on any phone: the trip rides in the link, nothing is sent to us
  const text = `${planText(app, plan)}\n${t('shareSee', { link: tripLink(tripOf(app.trip(), app.order)) })}`;
  if (navigator.share) {
    try { await navigator.share({ text }); return; } catch (error) { if (error.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    app.toast(t('copied'));
  } catch {
    const box = document.createElement('pre');
    box.textContent = text;
    app.sheet(t('share'), box); // last resort: show it, so people can copy it themselves
  }
}
