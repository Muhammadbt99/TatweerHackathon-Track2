// The Visitor Board: the screen in the cafe. It looks like a station's arrivals board, and the
// people on it are visitors who pressed "I'm coming" on their phone.
//
// The link looks like  board.html#place=palm-cafe&key=...   Browsers keep the part after # to
// themselves, so the key is never in a web address that travels or gets written down.
import { el, icon } from './dom.js';
import { t, pick, setLanguage, language, dateText, lengthText } from './words.js';
import { isDemo, load, save } from './store.js';
import { now, usePretendClock } from './clock.js';
import { clockText, dubaiDate, dubaiMinutes } from './time.js';
import { loadData } from './data.js';
import { buildScene, setHour } from './scene.js';
import { startDemo } from './demo.js';
import { exampleCafe } from './example.js';
import { arrival, boardFor, cafeNow, countsFile, trainArrived, NOT_COMING } from './visits.js';
import { flap, timeFlaps } from './flaps.js';
import { post } from './post.js';
import { ding, soundIsOn, switchSound } from './sound.js';

const $ = id => document.getElementById(id);
const FRESH = 9000; // a new arrival glows for this long, in milliseconds
const EMPTY_LINES = matchMedia('(min-width: 700px)').matches ? 4 : 1; // blank lines to show when few people are coming

const time = minutes => `\u2066${clockText(minutes)}\u2069`; // times read left to right, even inside Arabic
const group = n => (n === 1 ? t('onePerson') : t('manyPeople', { n }));

let place = null;
let visits = null;        // null until we first hear from the post
let trouble = null;       // null, 'lost' or 'badKey'
let heardAt = 0;          // when we last heard something
const lines = [];         // the lines on the board, top to bottom
const glowing = new Map();
const hidden = new Map(); // key → expected|people, for old rows the cafe chose to hide
let staleShown = false;   // whether the "clear old" tool is on screen

// ---------- one line of flaps ----------

function makeLine() {
  const at = timeFlaps(), people = flap(), train = flap(), when = flap();
  const words = el('p', { class: 'sr' }), home = el('small', { class: 'home' }), peopleWord = el('small', {}), trainWord = el('small', {});
  const button = el('button', { class: 'mark', type: 'button' });
  train.node.classList.add('word', 'train');
  when.node.classList.add('word', 'when');
  people.node.classList.add('people');
  const node = el('li', { class: 'line' }, words,
    el('div', { class: 'cell at', 'aria-hidden': 'true' }, at.node),
    el('div', { class: 'cell when', 'aria-hidden': 'true' }, when.node),
    el('div', { class: 'cell people', 'aria-hidden': 'true' }, people.node, peopleWord),
    el('div', { class: 'cell train', 'aria-hidden': 'true' }, trainWord, train.node, home),
    el('div', { class: 'cell press' }, button));
  let shown = null, changedAt = 0, busy = false;

  button.addEventListener('click', async () => {
    // the line has just changed under your finger, so that tap was meant for somebody else
    if (!shown || busy || Date.now() - changedAt < 700) return;
    // nobody can be here before their train gets in, however sure the cafe is
    if (!shown.came && !trainArrived(shown, cafeNow(now()).minutes)) {
      say(t('board.waitTrain', { time: time(shown.trainIn) }), true);
      return;
    }
    busy = true;
    try { await post.mark(shown.key, !shown.came); say(''); } catch (error) { say(error.why === 'early' ? t('board.waitTrain', { time: time(shown.trainIn) }) : t('board.notSaved'), true); }
    busy = false;
  });

  return {
    node,
    show(visit, minutes) {
      const blank = !visit, other = visit?.key !== shown?.key;
      if (other) changedAt = Date.now();
      shown = visit;
      node.classList.toggle('blank', blank);
      node.classList.toggle('here', !!visit?.came);
      node.classList.toggle('fresh', glowing.has(visit?.key));
      if (blank) node.setAttribute('aria-hidden', 'true'); else node.removeAttribute('aria-hidden');
      button.hidden = blank;

      const { state, n } = blank ? {} : arrival(visit, minutes);
      at.spin(blank ? null : visit.expected);
      people.spin(blank ? '' : String(visit.people), other ? 260 : 0, other && !blank ? 4 : 0);
      train.spin(blank ? '' : time(visit.trainIn), other ? 420 : 0);
      const wait = blank ? '' : t(`board.${state}`, { time: lengthText(n) });
      when.spin(wait, other ? 620 : 0);
      when.node.classList.toggle('long', wait.length > 10);
      when.node.dataset.state = state ?? '';
      home.textContent = blank ? '' : t('board.home', { time: time(visit.trainHome) });
      if (blank) { words.textContent = ''; return; }
      peopleWord.textContent = t('board.people');
      trainWord.textContent = t('board.train');
      words.textContent = sentence(visit);
      const word = t(visit.came ? 'board.undo' : 'board.theyCame');
      if (button.textContent !== word) button.replaceChildren(icon(visit.came ? 'undo' : 'check'), word);
      button.setAttribute('aria-label', `${word}: ${t('pair', { a: group(visit.people), b: time(visit.expected) })}`);
      const canMark = visit.came || trainArrived(visit, minutes);
      button.classList.toggle('not-yet', !canMark);
      button.setAttribute('aria-disabled', String(!canMark));
      button.title = canMark ? '' : t('board.waitTrain', { time: time(visit.trainIn) });
    },
  };
}

const sentence = v => t('board.line', { people: group(v.people), time: time(v.expected), train: time(v.trainIn) });
const oldSig = v => `${v.expected}|${v.people}`;
const isHidden = (v, minutes) => !v.came && minutes - v.expected > NOT_COMING && hidden.get(v.key) === oldSig(v);
const isStale = (v, minutes) => !v.came && minutes - v.expected > NOT_COMING;

// ---------- the whole board ----------

function draw() {
  const clock = cafeNow(now());
  const board = boardFor(visits ?? [], clock);
  const shown = board.lines.filter(v => !isHidden(v, clock.minutes));
  const count = Math.max(EMPTY_LINES, shown.length);
  while (lines.length < count) { lines.push(makeLine()); $('lines').append(lines.at(-1).node); }
  while (lines.length > count) lines.pop().node.remove();
  document.body.style.setProperty('--lines', count); // more lines, smaller flaps
  lines.forEach((line, i) => line.show(shown[i] ?? null, clock.minutes));

  $('date').textContent = dateText(clock.date);
  clockFlaps.set(Math.floor(clock.minutes));
  const noOne = visits !== null && shown.length === 0;
  $('empty').hidden = !noOne;
  if (noOne) put($('empty'), `${visits.length ? 'old' : 'new'}|${language()}`, [
    el('strong', {}, t(visits.length ? 'board.emptyNow' : 'board.empty')),
    el('span', {}, t('board.emptyMore')),
  ]);
  $('today').hidden = visits === null; // we do not know yet, so we do not say 0
  $('sign').classList.toggle('old-news', !!trouble);
  drawToday(board);
  drawTrouble();

  // the "clear old" action appears when the first row gets old, and leaves when none is left
  const hasStale = (visits ?? []).some(v => !isHidden(v, clock.minutes) && isStale(v, clock.minutes));
  if (hasStale !== staleShown) { staleShown = hasStale; drawTools(); }
}

// A number that only touches the page when it changes, so the flaps and the keyboard are left in peace.
function put(node, key, children) {
  if (node.dataset.key === key) return;
  node.dataset.key = key;
  node.replaceChildren(...children.filter(Boolean));
}

function drawToday({ expected, came, later }) {
  const key = JSON.stringify([expected, came, later, language()]);
  put($('today'), key, [
    el('p', { class: 'today-big' }, el('strong', {}, String(expected)), el('span', {}, t(expected === 1 ? 'board.expectedOne' : 'board.expected'))),
    el('p', { class: 'today-came' }, icon('check'), t('board.cameCount', { n: came })),
    later.length > 0 && el('p', { class: 'today-later' }, el('strong', {}, `${t('board.later')}: `),
      later.map(d => t('pair', { a: dateText(d.date), b: group(d.people) })).join(' · ')),
  ]);
}

function drawTrouble() {
  const key = `${trouble}${language()}`;
  const box = $('trouble');
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.hidden = !trouble;
  box.textContent = !trouble ? '' : trouble === 'badKey' ? t('board.badKey')
    : [t('board.lost'), heardAt && t('board.lostSince', { time: time(Math.floor(dubaiMinutes(heardAt, dubaiDate(heardAt)))) })].filter(Boolean).join(' ');
  drawTools();
}

// The words that only change with the language.
function drawWords() {
  document.documentElement.lang = language();
  document.documentElement.dir = language() === 'ar' ? 'rtl' : 'ltr';
  const name = pick(place?.name) || t('appName');
  document.title = `${t('board.title')} · ${name}`;
  $('place').textContent = name;
  if (isDemo) $('example').textContent = t('board.example');
  $('heads').replaceChildren(...['time', 'people', 'train', 'when'].map(word => el('span', { class: word }, t(`board.${word}`))), el('span', {}));
  delete $('trouble').dataset.key;
  draw();
  drawTools();
}

function drawTools() {
  const tool = (name, word, action, extra = {}) => el('button', { class: 'tool-button', type: 'button', onclick: action, ...extra }, icon(name), el('span', {}, t(word)));
  const state = trouble ? 'lost' : visits ? 'live' : 'wait';
  const other = language() === 'en' ? 'ar' : 'en';
  const minutes = cafeNow(now()).minutes;
  const hasStale = (visits ?? []).some(v => !isHidden(v, minutes) && isStale(v, minutes));
  $('tools').replaceChildren(...[
    el('p', { class: `dot ${state}` }, trouble ? '' : t(visits ? 'board.live' : 'board.connecting')),
    tool(soundIsOn() ? 'sound' : 'mute', 'board.sound', () => { switchSound(); drawTools(); $('tools').querySelector('.sound').focus(); }, { class: 'tool-button sound', 'aria-pressed': String(soundIsOn()) }),
    document.fullscreenEnabled && tool('full', 'board.full', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}))),
    post.counts && tool('download', 'board.counts', download),
    hasStale && tool('clear', 'board.clearOld', clearOld),
    el('button', { class: 'lang', type: 'button', lang: other, 'aria-label': t('otherLanguage'), onclick: () => {
      setLanguage(other);
      save('boardLang', other);
      drawWords();
      parent.postMessage({ type: 'lang', lang: other }, '*');
      $('tools').querySelector('.lang').focus();
    } }, other === 'ar' ? 'عربي' : 'EN'),
  ].filter(Boolean));
}

// ---------- news ----------

// Read out quietly for people using a screen reader. Loud also shows it, for things you must know.
function say(text, loud = false) {
  $('say').textContent = text;
  if (!loud) return;
  $('trouble').dataset.key = '';
  $('trouble').hidden = false;
  $('trouble').textContent = text;
  setTimeout(draw, 5000);
}

function hear(list) {
  const before = visits && new Map(visits.map(v => [v.key, v]));
  const first = visits === null;
  visits = list;
  trouble = null;
  heardAt = now();
  // a hidden old row comes back if its time or group changes, or if it is marked here
  for (const [key, sig] of hidden) {
    const v = list.find(x => x.key === key);
    if (!v || v.came || oldSig(v) !== sig) hidden.delete(key);
  }
  if (before) {
    const today = cafeNow(now()).date;
    const told = v => (v.date === today ? '' : `${dateText(v.date)}: `) + sentence(v);
    const changed = v => ['date', 'people', 'expected', 'trainIn', 'trainHome'].some(k => before.get(v.key)[k] !== v[k]);
    const news = [
      ...list.filter(v => !before.has(v.key)).map(v => ['sayNew', v]),
      ...list.filter(v => before.has(v.key) && changed(v)).map(v => ['sayChanged', v]),
    ];
    const gone = [...before.values()].filter(v => v.date >= today && !list.some(x => x.key === v.key));
    for (const [, v] of news) glow(v.key);
    if (news.length) { ding(); shine(); }
    const words = [...news, ...gone.map(v => ['sayGone', v])].map(([word, v]) => t(`board.${word}`, { line: told(v) }));
    if (words.length) say(words.join('. '));
  }
  draw();
  if (first) drawTools();
}

function glow(key) {
  clearTimeout(glowing.get(key));
  glowing.set(key, setTimeout(() => { glowing.delete(key); draw(); }, FRESH));
}

// The whole sign lights up for a moment.
function shine() {
  const sign = $('sign');
  sign.classList.remove('shine');
  void sign.offsetWidth; // so the light can start again if it is still on
  sign.classList.add('shine');
}

async function download() {
  try {
    const text = countsFile(await post.counts());
    const link = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: `visitors-${place.id}.csv` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch { say(t('board.lost'), true); }
}

// Rows for people who are long past their expected time are only clutter. Hide them from the live
// board; the phone still has its visit, and the day's totals still remember them. If the time or
// the group changes, the row comes back.
function clearOld() {
  const minutes = cafeNow(now()).minutes;
  for (const v of visits ?? []) if (isStale(v, minutes)) hidden.set(v.key, oldSig(v));
  staleShown = false;
  say(t('board.cleared'));
  draw();
  drawTools();
  $('tools').querySelector('.sound')?.focus();
}

// ---------- start ----------

const clockFlaps = timeFlaps();

async function start() {
  const wantedLang = new URLSearchParams(location.search).get('lang');
  setLanguage(wantedLang ?? load('boardLang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  addEventListener('message', event => {
    const lang = event.data?.lang;
    if (event.source === window || event.data?.type !== 'lang' || !['en', 'ar'].includes(lang)) return;
    setLanguage(lang);
    save('boardLang', lang);
    drawWords();
  });
  startDemo();
  $('clock').append(clockFlaps.node);
  buildScene($('view'));
  setHour($('view'), (cafeNow(now()).minutes % 1440) / 60);

  const link = new URLSearchParams(location.hash.slice(1));
  place = isDemo ? exampleCafe : (await loadData().catch(() => null))?.places.find(p => p.id === link.get('place')) ?? null;
  if (!place) trouble = 'badKey';
  drawWords();
  if (!place) return;

  post.watch({
    place: place.id, key: link.get('key'), show: hear,
    lost: why => { trouble = why === 'key' ? 'badKey' : 'lost'; draw(); },
    // our server, or the demo's phone, says what time it really is
    clock: ms => { const got = Date.now(); usePretendClock(() => ms + Date.now() - got); draw(); },
  });
  setInterval(draw, 1000);
  setInterval(() => setHour($('view'), (cafeNow(now()).minutes % 1440) / 60), 60000);
  keepAwake();
}

// Ask the tablet not to switch its screen off.
const keepAwake = () => navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { keepAwake(); if (place) draw(); } });
addEventListener('hashchange', () => location.reload()); // a new link

start();
navigator.serviceWorker?.register('sw.js').catch(() => {});
