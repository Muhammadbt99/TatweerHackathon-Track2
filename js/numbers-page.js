// What we can show, for anyone (numbers.html): a replay of every train the visitor runs on their own device, who
// tried the app, which businesses are in it, and what is new. Then the real counts, zeros shown as
// zeros: the server adds them up (visits.py numbers()), with no names and no single cafe's numbers in them, and
// nothing from the demo.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { EXAMPLE } from './together.js';
import { t, setLanguage, language, dateText, lengthText, pick } from './words.js';
import { keepLang, load, started } from './store.js';
import { now } from './clock.js';
import { clockText, dubaiDate, dubaiMinutes } from './time.js';
import { buildScene, setHour } from './scene.js';
import { agreedPlaces, INFO_ONLY } from './info-only.js';
import { ONLINE_SHOPS } from './online-shops.js';
import { loadData } from './data.js';
import { morningTrain } from './morning.js';
import { SLOWER, countOnTime, planPairs } from './replay.js';

const $ = id => document.getElementById(id);
let answer; // undefined while loading, null if it could not load
let read = 0;

// [what, number, vars]. `visits` is null until enough cafes have joined: a total of one cafe would be that cafe's own.
export const rowsOf = (a, agreed) => [
  ['agreed', agreed], ['listed', a.listed], ['cafes', a.cafes],
  ...(a.visits ? [['taps', a.visits.taps], ['came', a.visits.came]] : [['taps', null, { n: a.visitsFrom }]]),
  ['wishes', a.wishes, { days: a.days }], ['helped', a.helped, { all: a.answers }],
];

// ---------- "Will it get you back for your train?" ----------

const BREATH = 12; // milliseconds of work before the page gets a turn
let slower = 25;   // the chip that is pressed
let step = 'ready'; // ready | working | done | failed
let data, planned = [];

async function run() {
  if (step === 'working') return;
  step = 'working';
  planned = [];
  drawReplay();
  try {
    data ??= await loadData();
    let since = performance.now();
    for (const pair of planPairs(data)) {
      planned.push(pair);
      if (performance.now() - since < BREATH) continue;
      $('replay-wait').value = planned.length / pair.all;
      await new Promise(done => setTimeout(done));
      since = performance.now();
    }
    step = 'done';
  } catch { step = 'failed'; }
  drawReplay();
}

function drawReplay() {
  for (const chip of $('replay-chips').children) {
    const n = Number(chip.value);
    chip.textContent = n ? t('proof.longer', { n }) : t('proof.asPlanned');
    chip.setAttribute('aria-pressed', String(n === slower));
  }
  $('replay-run').textContent = t(step === 'done' ? 'proof.again' : 'proof.run');
  $('replay-run').setAttribute('aria-disabled', String(step === 'working'));
  $('replay-wait').hidden = step !== 'working';
  if (step === 'working') $('replay-wait').value = 0;
  $('replay-bar').hidden = step !== 'done';
  if (step !== 'done') { $('replay-said').textContent = step === 'ready' ? '' : t(`proof.${step}`); return; }
  const { pairs, onTime } = countOnTime(planned, data.drives, slower);
  const share = pairs ? onTime / pairs : 0;
  // rounded down, so 100% always means every one
  $('replay-said').replaceChildren(el('strong', {}, `${Math.floor(share * 100)}%`), ' ', el('span', {}, t('proof.result', { onTime, pairs })));
  $('replay-bar').firstElementChild.style.inlineSize = `${share * 100}%`;
}

// ---------- people, businesses, what is new ----------

const EVIDENCE = 'https://github.com/Muhammadbt99/TatweerHackathon-Track2/blob/main/evidence/';
const evidence = (file, words) => el('a', { class: 'link', href: `${EVIDENCE}${file}`, target: '_blank', rel: 'noopener' }, t(words));
// where each new thing can be seen in the app
export const NEW = [
  ['bus', lang => `./?by=bus&lang=${lang}#train`],
  ['backBy', lang => `./?demo=1&by=car&lang=${lang}#day`],
  ['voice', lang => `mine.html?lang=${lang}`],
  ['scan', lang => `board.html?demo=1&look=owner&lang=${lang}`],
  ['find', lang => `food.html?lang=${lang}`],
  ['reviews', lang => `stage.html?demo=1&lang=${lang}`],
  ['game', lang => `why.html?lang=${lang}`],
  ['taxi', lang => `taxi.html?lang=${lang}`],
  ['audience', lang => `stage.html?demo=1&lang=${lang}`],
  ['ready', lang => `stage.html?demo=1&view=cafe&lang=${lang}`],
  ['link', lang => `business.html?lang=${lang}#own`],
  ['shut', lang => `./?demo=1&at=16:05&lang=${lang}#now`],
  ['host', lang => `together.html?demo=1&lang=${lang}#g=${EXAMPLE.id}&key=${EXAMPLE.key}`],
  ['lastTrain', lang => `together.html?lang=${lang}#new`],
  ['left', lang => `food.html?demo=1&lang=${lang}`],
  ['local', lang => `local.html?lang=${lang}`],
  ['morning', lang => `numbers.html?lang=${lang}#proof-morning`],
  ['passport', lang => `passport.html?lang=${lang}`],
];

function drawProofs() {
  const morning = data && morningTrain(data.trains, data.plan, dubaiDate(now()));
  const stay = (key, day, vars) => el('div', { class: `morning-row ${key}` }, el('h3', {}, t(`proof.morning.${key}`, vars)), el('strong', {}, lengthText(day.stay)),
    el('p', {}, t('proof.morning.trains', { arrive: clockText(day.arrive), home: clockText(day.home) })));
  const card = (key, ...inside) => el('section', { class: 'proof', id: `proof-${key}` }, el('h2', {}, t(`proof.${key}.title`)), ...inside);
  const business = (key, ...links) => [el('h3', {}, t(`proof.businesses.${key}`)), el('p', {}, t(`proof.businesses.${key}Is`)), el('p', { class: 'proof-links' }, links)];
  const lang = language();
  const cards = [
    card('people',
      el('p', {}, t('proof.people.who')),
      el('h3', {}, t('proof.people.changed')),
      el('ul', { class: 'proof-list' }, ['crowded', 'booking', 'list'].map(key => el('li', {}, t(`proof.people.${key}`)))),
      el('p', { class: 'proof-links' }, evidence('testing.md', 'proof.people.read'))),
    card('wrote',
      el('blockquote', {}, t('proof.wrote.quote')), el('p', { class: 'days' }, t('proof.wrote.by')), el('p', {}, t('proof.wrote.did')),
      el('p', { class: 'proof-links' }, el('a', { class: 'link', href: `food.html?station=liwa&lang=${lang}#stock` }, t('proof.wrote.see')))),
    card('businesses',
      ...business('farm', el('a', { class: 'link', href: `food.html?station=liwa&lang=${lang}` }, t('proof.businesses.farmSee')), evidence('partnership-la-familia-farm.md', 'proof.businesses.farmRead')),
      ...agreedPlaces(data?.places).flatMap(p => [el('h3', {}, pick(p.name)), el('p', {}, t('proof.businesses.agreed')),
        el('p', { class: 'proof-links' }, el('a', { class: 'link', href: `food.html?lang=${lang}#${p.id}` }, t('proof.businesses.farmSee')),
          p.id === 'sables-cafe-liwa' && evidence('sables-cafe.md', 'proof.businesses.cafeRead'))]),
      ...business('honey', el('a', { class: 'link', href: `food.html?lang=${lang}` }, t('proof.businesses.honeySee')), evidence('al-dhafra-honey.md', 'proof.businesses.honeyRead'))),
    ...(morning ? [card('morning',
      stay('now', morning.now, { date: dateText(morning.date) }),
      stay('whatIf', morning.whatIf, { time: clockText(morning.whatIf.arrive) }),
      ...(morning.gained.length ? [el('p', {}, t('proof.morning.gained', { places: morning.gained.map(p => pick(p.name)).join(language() === 'ar' ? '، ' : ', ') }))] : []),
      el('p', { class: 'days' }, t('proof.morning.note')))] : []),
    el('section', { class: 'proof', id: 'proof-fresh' }, el('details', { open: document.querySelector('#proof-fresh details')?.open ?? location.hash === '#proof-fresh' },
      el('summary', {}, el('h2', {}, t('proof.fresh.title'))), el('ul', { class: 'proof-new' }, NEW.map(([key, page]) => el('li', {}, el('a', { href: page(lang) }, el('span', {}, t(`proof.fresh.${key}`)), icon('go'))))))),
  ];
  // only what changed is drawn again: a link replaced between press and release loses the tap
  cards.forEach((next, i) => {
    const old = document.getElementById(next.id);
    if (!old) $('proofs').insertBefore(next, $('proofs').children[i] ?? null);
    else if (old.outerHTML !== next.outerHTML) old.replaceWith(next);
  });
}

function draw() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('numbers.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('title').textContent = t('numbers.title');
  $('proof-lede').textContent = t('proof.lede');
  $('replay-title').textContent = t('proof.title');
  $('replay-rule').textContent = t('proof.rule');
  $('replay-slower').textContent = t('proof.slower');
  drawReplay();
  drawProofs();
  drawCounts();
}

function drawCounts() {
  $('counts-title').textContent = t('proof.counts');
  $('lede').textContent = t('numbers.lede');
  $('note').textContent = t('numbers.note');
  const today = dubaiDate(read);
  $('status').textContent = answer === undefined ? t('gaps.working') : answer === null ? t('wish.offline')
    : t('numbers.read', { date: dateText(today), time: clockText(dubaiMinutes(read, today)) });
  $('nums').replaceChildren(...(answer && data ? rowsOf(answer, INFO_ONLY.length + agreedPlaces(data.places).length + ONLINE_SHOPS.filter(s => s.agreed).length) : []).map(([what, n, vars = {}]) => el('div', { class: 'num' },
    el('dt', {}, t(`numbers.${what}`, vars)),
    el('dd', { class: n === null ? 'wait' : '' }, n === null ? t('numbers.wait', vars) : n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB')))));
}

if (globalThis.document) {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); });
  buildScene($('view'));
  setHour($('view'), 16.5);
  read = now();
  $('replay-chips').append(...SLOWER.map(n => el('button', { type: 'button', value: String(n), onclick: () => { slower = n; drawReplay(); } })));
  $('replay-run').addEventListener('click', run);
  draw();
  started();
  const jump = () => { if (location.hash === '#proof-fresh') document.getElementById('proof-fresh')?.scrollIntoView(); }; // the card is drawn here, so the browser could not find it
  jump();
  loadData().then(d => { data ??= d; const y = scrollY; draw(); if (y) scrollTo(0, y); jump(); }).catch(() => {}); // the timetable, for the morning train
  fetch('api/numbers', { cache: 'no-store', signal: AbortSignal.timeout(6000) }).then(r => r.json()).then(a => (a.ok ? a : null)).catch(() => null)
    .then(a => { answer = a; read = now(); drawCounts(); });
}
