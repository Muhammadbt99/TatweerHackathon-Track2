// The real counts, for anyone (numbers.html): zeros are shown as zeros. The server adds them up (visits.py
// numbers()); there are no names and no single cafe's numbers in them. Nothing here comes from the demo.
import { el } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language, dateText } from './words.js';
import { keepLang, load, started } from './store.js';
import { now } from './clock.js';
import { clockText, dubaiDate, dubaiMinutes } from './time.js';
import { buildScene, setHour } from './scene.js';
import { INFO_ONLY } from './info-only.js';

const $ = id => document.getElementById(id);
let answer; // undefined while loading, null if it could not load
let read = 0;

// [what, number, vars]. `visits` is null until enough cafes have joined: a total of one cafe would be that cafe's own.
export const rowsOf = (a, agreed) => [
  ['agreed', agreed], ['listed', a.listed], ['cafes', a.cafes],
  ...(a.visits ? [['taps', a.visits.taps], ['came', a.visits.came]] : [['taps', null, { n: a.visitsFrom }]]),
  ['rides', a.ridePeople], ['wishes', a.wishes, { days: a.days }], ['helped', a.helped, { all: a.answers }],
];

function draw() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('numbers.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, 'try.html');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('title').textContent = t('numbers.title');
  $('lede').textContent = t('numbers.lede');
  $('note').textContent = t('numbers.note');
  const today = dubaiDate(read);
  $('status').textContent = answer === undefined ? t('gaps.working') : answer === null ? t('wish.offline')
    : t('numbers.read', { date: dateText(today), time: clockText(dubaiMinutes(read, today)) });
  $('nums').replaceChildren(...(answer ? rowsOf(answer, INFO_ONLY.length) : []).map(([what, n, vars = {}]) => el('div', { class: 'num' },
    el('dt', {}, t(`numbers.${what}`, vars)),
    el('dd', { class: n === null ? 'wait' : '' }, n === null ? t('numbers.wait', vars) : n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB')))));
}

if (globalThis.document) {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); });
  buildScene($('view'));
  setHour($('view'), 16.5);
  read = now();
  draw();
  started();
  fetch('api/numbers', { cache: 'no-store', signal: AbortSignal.timeout(6000) }).then(r => r.json()).then(a => (a.ok ? a : null)).catch(() => null)
    .then(a => { answer = a; read = now(); draw(); });
}
