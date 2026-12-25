// "Not sent yet": what the phone says while a tap waits for a signal, on Now and on car.html. The sending itself is in
// js/coming.js and js/car.js, and it always uses the number made on the phone, so trying again never makes two.
import { language } from './words.js';
import { isVisit } from './visits.js';
import { load, save } from './store.js';

export const NOT_SENT_WORDS = {
  en: { send: 'Not sent yet: {place}', cancel: 'Not cancelled yet: {place}', past: 'Not sent. That time has passed.' },
  ar: { send: 'لم يُرسل بعد: {place}', cancel: 'لم يُلغَ بعد: {place}', past: 'لم يُرسل. فات هذا الوقت.' },
};
export const notSent = (key, place = '') => NOT_SENT_WORDS[language()][key].replace('{place}', place);

// ---------- car.html: one tap that waits, kept so it still goes if the page was closed ----------
// { send: the visit as pressed, or null; undo: the number of one to take back, or null }
const NONE = { send: null, undo: null };
export const keepLater = later => save('carLater', later.send || later.undo ? later : null);

// What was waiting. `past`: its time went by, so it must not be sent; it may have landed, so it is taken back.
export function readLater(clock) {
  const kept = load('carLater');
  if (!kept) return NONE;
  const send = isVisit(kept.send) ? kept.send : null, undo = /^[0-9a-f]{32}$/.test(kept.undo) ? kept.undo : null;
  const past = send && (send.date < clock.date || (send.date === clock.date && send.expected < clock.minutes));
  return past ? { send: null, undo: send.id, past: true } : { send, undo };
}
