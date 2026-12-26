// Businesses answer what visitors couldn't find (js/wishes.js). On their own page an owner taps "I have this" or "I could
// start" beside a wish at their station. Visitors see "Now at: Umm Saeed Kitchen" for "I have this" only; "I could start" is
// a plan, so it only adds to the number of businesses that answered. We count taps, never people, and the page says so.
import { el, icon } from './dom.js';
import { language, t } from './words.js';
import { answerWish } from './listing.js';
import { timesText, wishName } from './wishes.js';

export const ANSWER_WORDS = {
  en: { title: 'Not found near {station}', lede: 'Do you have it? Visitors will see your name.', have: 'I have this', could: 'I could start', now: 'Now at', group: 'Your answer: {what}',
    saidHave: 'Visitors see your business there now.', saidCould: 'Thank you. Visitors don’t see this.', saidNone: 'Taken back.', failed: 'Not saved. Try again.', demo: 'An example: nothing was sent.',
    taps: 'These are requests, not people: one person can ask more than once.', dayOne: 'on 1 day', days: 'on {n} days', none: 'no business answered yet', one: '1 business answered', many: '{n} businesses answered', yours: 'Do you have one of these? Answer on your page' },
  ar: { title: 'لم يجده الزوار قرب {station}', lede: 'هل هو عندك؟ سيرى الزوار اسمك.', have: 'هذا عندي', could: 'يمكنني البدء به', now: 'الآن لدى', group: 'إجابتك: {what}',
    saidHave: 'يرى الزوار نشاطك هناك الآن.', saidCould: 'شكرًا. لا يرى الزوار هذا.', saidNone: 'أُلغيت الإجابة.', failed: 'لم يُحفظ. حاول مرة أخرى.', demo: 'هذا مثال: لم يُرسل شيء.',
    taps: 'هذه طلبات وليست عدد أشخاص: قد يطلب الشخص أكثر من مرة.', dayOne: 'في يوم واحد', dayTwo: 'في يومين', dayFew: 'في {n} أيام', days: 'في {n} يومًا',
    none: 'لم يُجب أي نشاط بعد', one: 'أجاب نشاط واحد', two: 'أجاب نشاطان', few: 'أجابت {n} أنشطة', many: 'أجاب {n} نشاطًا', yours: 'هل عندك شيء من هذا؟ أجب من صفحتك' },
};
const word = (key, vars = {}, lang = language()) => String(ANSWER_WORDS[lang][key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// "on 5 days · 2 businesses answered". A server from before we kept these says nothing about them, and so do we.
export function strength(wish, lang = language()) {
  const { days, answers } = wish, ar = lang === 'ar';
  const when = days > 0 && word(days === 1 ? 'dayOne' : ar && days === 2 ? 'dayTwo' : ar && days <= 10 ? 'dayFew' : 'days', { n: days }, lang);
  const who = answers >= 0 && word(answers === 0 ? 'none' : answers === 1 ? 'one' : ar && answers === 2 ? 'two' : ar && answers <= 10 ? 'few' : 'many', { n: answers }, lang);
  return [when, who].filter(Boolean).join(' · ');
}
export const tapsNote = () => el('p', { class: 'quiet taps-note' }, word('taps'));
export const answerOnYourPage = () => el('a', { class: 'link', href: `mine.html?lang=${language()}#wishes` }, word('yours'));

// The two buttons beside one wish. `send(answer)`: 'have', 'could' or null to take it back; answers false when it failed.
export function answerButtons(wish, answer, send) {
  const chips = ['have', 'could'].map(a => el('button', { type: 'button', class: 'chip', 'data-answer': a, 'aria-pressed': String(answer === a), onclick: async () => {
    const wanted = answer === a ? null : a;
    for (const c of chips) c.disabled = true;
    const ok = await send(wanted);
    for (const c of chips) c.disabled = false;
    if (ok) answer = wanted;
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.answer === answer));
    chips.find(c => c.dataset.answer === a).focus({ preventScroll: true });
  } }, word(a)));
  return el('div', { class: 'wish-answer', role: 'group', 'aria-label': word('group', { what: wishName(wish) }) }, chips);
}
export const answerSaid = answer => word(answer === 'have' ? 'saidHave' : answer === 'could' ? 'saidCould' : 'saidNone');
export const demoSaid = () => word('demo');

// On the owner's page: what visitors looked for at this listing's station. null when there is nothing to answer.
export function answerBox({ mine, own, wishes, station, say }) {
  const answers = own.wishes;
  if (!answers || !wishes) return null;
  const here = wishes.wishes.filter(w => w.station === own.listing.station), asked = new Set(here.map(w => w.what));
  // an answer given earlier stays here to take back, also when nobody has asked for two weeks
  const rows = [...here.slice(0, 6), ...here.slice(6).filter(w => answers[w.what]), ...Object.keys(answers).filter(w => !asked.has(w)).map(what => ({ what, n: 0, name: own.things?.[what] }))];
  if (!rows.length) return null;
  return el('section', { class: 'own-today-box own-wishes', id: 'wishes' }, el('h3', {}, word('title', { station })), el('p', { class: 'quiet' }, word('lede')),
    el('ul', {}, rows.map(w => el('li', {},
      el('strong', {}, wishName(w)),
      w.n > 0 && el('span', { class: 'quiet' }, [timesText(w.n), strength(w)].filter(Boolean).join(' · ')),
      answerButtons(w, answers[w.what] ?? null, async answer => {
        try { await answerWish(mine.id, mine.key, w.what, answer); } catch { say(word('failed'), true); return false; }
        if (answer) answers[w.what] = answer; else delete answers[w.what];
        say(answerSaid(answer));
        return true;
      })))), tapsNote());
}

// For visitors, inside "Not here?": who says they have it. `have`: [{ what, id, name }] for this station.
export function nowAt(have, { example = false } = {}) {
  if (!have.length) return null;
  const whats = [...new Set(have.map(h => h.what))];
  return el('ul', { class: 'now-at' }, whats.map(what => el('li', {}, icon('check'),
    el('span', {}, el('strong', {}, wishName({ what, name: have.find(h => h.what === what).thing })), ' ', el('span', {}, `${word('now')}: `),
      have.filter(h => h.what === what).slice(0, 3).flatMap((h, i) => [i > 0 && t('comma'), el('a', { href: `#${h.id}` }, el('bdi', {}, h.name))]))),
  ), example && el('li', { class: 'demo-tag' }, t('sample.tag')));
}
