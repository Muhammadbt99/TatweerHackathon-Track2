// Cafe reviews, only from people who really came: the cafe pressed "They came", and then their phone can say
// Good or Not great, and tap what was good (or what could be better) from a short list. Nothing is typed, so
// nobody's name and nothing unkind can end up on a cafe's page. One review for each visit, on the same day.
// The server keeps the date, the place and the taps (visits.py review). Visitors see a place's reviews once it has
// FROM of them, so no single guest can be picked out. In the demo nothing is sent, and the counts are made up and say so.
import { el, icon } from './dom.js';
import { t } from './words.js';
import { isDemo } from './store.js';
import { EXAMPLE_ID } from './example.js';

export const ABOUT = ['food', 'welcome', 'speed', 'price', 'finding', 'children']; // visits.py REVIEW_ABOUT
export const FROM = 3;                                                             // visits.py REVIEWS_FROM
export const EXAMPLE_REVIEWS = { n: 12, liked: 11, good: { food: 9, welcome: 7, speed: 4 }, better: { finding: 1 } };

let heard = isDemo ? { [EXAMPLE_ID]: EXAMPLE_REVIEWS } : {};

const ask = async (path, options) => {
  const response = await fetch(`api/reviews${path}`, { cache: 'no-store', signal: AbortSignal.timeout(6000), ...options });
  return { status: response.status, answer: response.ok ? await response.json().catch(() => null) : null };
};

// Every place's reviews, for everybody. true if something is new, so the screen can be drawn again.
export async function loadReviews() {
  if (isDemo) return false;
  const { answer } = await ask('').catch(() => ({ answer: null }));
  if (answer?.ok !== true || typeof answer.reviews !== 'object') return false;
  const changed = JSON.stringify(answer.reviews) !== JSON.stringify(heard);
  heard = answer.reviews;
  return changed;
}

// 409: this visit has its review already, so it did arrive
export async function sendReview(id, review) {
  if (isDemo) return true;
  try {
    const { status, answer } = await ask(`/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(review) });
    return status === 409 || answer?.ok === true;
  } catch { return false; }
}

const most = tally => Object.entries(tally ?? {}).filter(([what]) => ABOUT.includes(what)).sort((a, b) => b[1] - a[1]).slice(0, 2)
  .map(([what]) => t(`review.what.${what}`)).join(t('review.and'));

// "11 of 12 guests liked it. Best: Food and drink, Welcome". `owner`: also what could be better, for the cafe's own screen.
export function reviewText(r, owner = false) {
  if (!r?.n) return '';
  return [t('review.line', { liked: r.liked, n: r.n }), most(r.good) && t('review.best', { list: most(r.good) }),
    owner && most(r.better) && t('review.better', { list: most(r.better) })].filter(Boolean).join(' ');
}

export function reviewLine(id) {
  const words = Object.hasOwn(heard, id) && reviewText(heard[id]);
  return words ? el('p', { class: 'review-line' }, icon('check'), el('span', {}, words, isDemo && el('small', {}, ` ${t('review.example')}`))) : null;
}

// For someone the cafe has marked as here. `done` is called once the review is in.
export function reviewCard(id, place, done = () => {}, send = sendReview) {
  const box = el('section', { class: 'review', 'aria-label': t('review.ask', { place }) });
  const picked = new Set(), said = el('p', { class: 'review-said', role: 'status' });
  const question = el('p', { class: 'review-what' }), more = el('div', { class: 'review-more', hidden: true });
  let liked = null;
  const chips = ABOUT.map(what => el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', onclick: e => {
    if (picked.has(what)) picked.delete(what); else picked.add(what);
    e.currentTarget.setAttribute('aria-pressed', String(picked.has(what)));
  } }, t(`review.what.${what}`)));
  const choice = yes => el('button', { type: 'button', class: 'review-choice', 'aria-pressed': 'false', onclick: e => {
    if (liked !== yes) { picked.clear(); for (const c of chips) c.setAttribute('aria-pressed', 'false'); }
    liked = yes;
    for (const b of box.querySelectorAll('.review-choice')) b.setAttribute('aria-pressed', String(b === e.currentTarget));
    question.textContent = t(yes ? 'review.askGood' : 'review.askBetter');
    more.hidden = false;
  } }, t(yes ? 'review.good' : 'review.bad'));
  const go = el('button', { type: 'button', class: 'big', onclick: async () => {
    go.disabled = true;
    if (await send(id, { liked, about: ABOUT.filter(what => picked.has(what)) })) {
      box.replaceChildren(el('p', { class: 'review-thanks', role: 'status' }, t('review.thanks')));
      done();
    } else { go.disabled = false; said.textContent = t('review.notSent'); }
  } }, t('review.send'));
  more.append(question, el('div', { class: 'review-chips' }, chips), go, said, el('p', { class: 'review-private' }, t('review.private')));
  box.append(el('h3', {}, t('review.ask', { place })), el('div', { class: 'review-choices' }, choice(true), choice(false)), more);
  return box;
}
