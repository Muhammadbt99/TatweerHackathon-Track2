// "Did this plan help?" after a trip: yes or no, and a few words if you like. Sent to the board server with the
// trip's date and station only: no name, no id, no time. The server takes out anything that looks like a phone
// number (visits.py, visitor_feedback). Asked once per trip, and only on this phone.
import { el, icon } from './dom.js';
import { t } from './words.js';
import { load, save } from './store.js';

export const WORDS_MOST = 200; // visits.py WORDS_MOST

export async function sendFeedback(answer) {
  try {
    const response = await fetch('api/feedback', {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(6000),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(answer),
    });
    return response.ok && (await response.json().catch(() => null))?.ok === true;
  } catch { return false; }
}

export function feedbackCard(trip, send = sendFeedback) {
  if (load('answered') === trip.date) return null;
  const box = el('section', { class: 'feedback', 'aria-labelledby': 'feedback-title' });
  const words = el('textarea', { id: 'feedback-words', maxlength: String(WORDS_MOST), rows: '3' });
  const said = el('p', { class: 'feedback-said', role: 'status' });
  let helped = null;
  const choice = (yes) => el('button', {
    type: 'button', class: 'feedback-choice', 'aria-pressed': 'false',
    onclick: (e) => {
      helped = yes;
      for (const b of box.querySelectorAll('.feedback-choice')) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      more.hidden = false;
    },
  }, icon(yes ? 'up' : 'down'), t(yes ? 'feedback.yes' : 'feedback.no'));
  const sendIt = el('button', { type: 'button', class: 'big', onclick: async () => {
    if (helped === null) return;
    sendIt.disabled = true;
    const ok = await send({ helped, words: words.value.trim().slice(0, WORDS_MOST), date: trip.date, station: trip.station });
    if (ok) {
      save('answered', trip.date);
      box.replaceChildren(el('p', { class: 'feedback-thanks', role: 'status' }, t('feedback.thanks')));
    } else {
      sendIt.disabled = false;
      said.textContent = t('feedback.notSent');
    }
  } }, t('feedback.send'));
  const more = el('div', { class: 'feedback-more', hidden: true },
    el('label', { for: 'feedback-words' }, t('feedback.words')), words,
    el('p', { class: 'feedback-note' }, t('feedback.private')), sendIt, said);
  box.append(el('h2', { id: 'feedback-title' }, t('feedback.title')),
    el('div', { class: 'feedback-choices' }, choice(true), choice(false)), more);
  return box;
}
