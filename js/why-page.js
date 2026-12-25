// Why Liwa needs this (why.html): run a cafe for six made-up trains, then see who else has to guess.
// The game is made up and says so; the facts under it have a source and a date. Nothing is sent or kept.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language } from './words.js';
import { keepLang, load, started } from './store.js';
import { buildScene, setHour } from './scene.js';
import { MOST, newGame, outcome, tally } from './guess.js';

const $ = id => document.getElementById(id);
const WHO = [
  ['cafe', lang => `board.html?demo=1&look=owner&lang=${lang}`],
  ['driver', lang => `drivers.html?lang=${lang}`, 'https://www.khaleejtimes.com/uae/etihad-rail-liwa-station-travel-options-car-rental-taxis'],
  ['visitor', lang => `./?lang=${lang}#train`],
  ['host', lang => `together.html?lang=${lang}`],
];
const BOOKED = 'https://curlytales.com/middle-east/travel/etihad-rails-liwa-journeys-see-surge-in-bookings-ahead-of-the-weekend/';
let rounds = newGame(), cooked = [], meals = 10, open = false; // open: this train is in, and we show what happened

const result = ({ binned, missed }) => (binned ? t('why.binned', { n: binned }) : missed ? t('why.missed', { n: missed }) : t('why.exact'));
const button = (word, act) => el('button', { type: 'button', class: 'why-go', onclick: act }, t(word));
const act = fn => () => { fn(); drawGame(); $('game').querySelector('h2').focus(); };

function drawGame() {
  const i = open ? cooked.length - 1 : cooked.length, round = rounds[i];
  if (!round) { drawEnd(); return; }
  const count = el('output', { class: 'why-count', htmlFor: 'meals' }, String(meals));
  $('game').replaceChildren(...[
    el('p', { class: 'demo-tag' }, t('why.example')),
    el('h2', { tabIndex: -1 }, t(round.told === null ? 'why.guess' : 'why.told', { n: i + 1 })),
    el('p', { class: `why-news${round.told === null ? '' : ' known'}` }, round.told === null ? t('why.nobody') : t('why.some', { n: round.told })),
    ...(open ? [
      el('p', { class: 'why-came' }, t('why.came', { n: round.came, m: cooked[i] })),
      el('p', { class: `why-out${outcome(cooked[i], round.came).binned + outcome(cooked[i], round.came).missed ? '' : ' good'}` }, result(outcome(cooked[i], round.came))),
      button(cooked.length === rounds.length ? 'why.score' : 'why.next', act(() => { open = false; })),
    ] : [
      el('label', { htmlFor: 'meals' }, t('why.cook')), count,
      el('input', { id: 'meals', type: 'range', min: 0, max: MOST, step: 1, value: meals, oninput: e => { meals = Number(e.target.value); count.textContent = String(meals); } }),
      button('why.ready', act(() => { cooked.push(meals); open = true; })),
    ])].filter(Boolean));
}

function drawEnd() {
  const sum = tally(rounds, cooked);
  const row = (word, s) => el('tr', {}, el('th', { scope: 'row' }, t(word)), el('td', {}, String(s.binned)), el('td', {}, String(s.missed)));
  $('game').replaceChildren(
    el('p', { class: 'demo-tag' }, t('why.example')),
    el('h2', { tabIndex: -1 }, t('why.yours')),
    el('table', { class: 'why-table' }, el('thead', {}, el('tr', {}, el('td', {}), el('th', { scope: 'col' }, t('why.colBinned')), el('th', { scope: 'col' }, t('why.colMissed')))),
      el('tbody', {}, row('why.rowGuess', sum.guess), row('why.rowTold', sum.told))),
    el('p', {}, t('why.point')),
    button('why.again', act(() => { rounds = newGame(); cooked = []; meals = 10; open = false; })));
}

function draw() {
  const html = document.documentElement, lang = language(), other = lang === 'en' ? 'ar' : 'en';
  html.lang = lang;
  html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('why.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const key of ['title', 'lede']) $(key).textContent = t(`why.${key}`);
  const source = (href, word) => el('a', { class: 'why-source', href, target: '_blank', rel: 'noopener' }, t(word));
  $('who').replaceChildren(el('h2', {}, t('why.whoTitle')), el('ul', { class: 'why-who' }, WHO.map(([who, link, from]) => el('li', { class: who },
    el('p', {}, t(`why.${who}`)), el('h3', {}, t(`why.${who}Ask`)), el('p', {}, t(`why.${who}Why`)), from && source(from, 'why.driverFrom'), el('a', { class: 'why-see', href: link(lang) }, t(`why.${who}See`))))));
  // eight trains, six of them full: a check of the booking site on 15 December (docs/sources.md, curly-booked)
  const train = full => el('span', { class: full ? 'full' : '' }, icon('train'));
  $('fit').replaceChildren(el('h2', {}, t('why.fitTitle')), el('div', { class: 'why-trains', 'aria-hidden': 'true' }, Array.from({ length: 8 }, (_, i) => train(i < 6))),
    el('p', { class: 'why-full' }, t('why.full')), el('p', {}, t('why.fit')), source(BOOKED, 'why.fullFrom'));
  drawGame();
}

setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
$('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); });
buildScene($('view'));
setHour($('view'), 16);
draw();
started();
document.body.dataset.ready = 'true';
