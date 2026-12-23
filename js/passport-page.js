// The Liwa passport (passport.html): a short fact and a question for each place, and an ink stamp for a right answer.
// For families and school groups. The stamps stay on this phone, and nobody is asked for a name.
import { el, svgEl, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language, dateText, pick } from './words.js';
import { keepLang, load, save, started } from './store.js';
import { now } from './clock.js';
import { dubaiDate } from './time.js';
import { stampsFor, isRight, addStamp, isFull, nextPage, lastDay } from './passport.js';
import { buildScene, setHour } from './scene.js';

const $ = id => document.getElementById(id);

// Each stamp: its ink, its edge and its drawing, on a 120 by 120 square.
const STAMPS = {
  train: { ink: 'terra', edge: 'M18 14h84a10 10 0 0 1 10 10v72a10 10 0 0 1-10 10H18a10 10 0 0 1-10-10V24a10 10 0 0 1 10-10Z',
    art: 'M40 28h40a5 5 0 0 1 5 5v18a9 9 0 0 1-9 9H44a9 9 0 0 1-9-9V33a5 5 0 0 1 5-5ZM35 45h50M60 28v17M46 53h.01M74 53h.01M46 60l-5 6M74 60l5 6' },
  moreeb: { ink: 'earth', edge: 'M60 8a52 52 0 1 1 0 104a52 52 0 1 1 0-104Z',
    art: 'M28 64C42 60 50 38 62 28C68 42 80 58 94 64ZM62 28C57 42 67 52 60 64M80 30a5 5 0 1 0 10 0a5 5 0 1 0-10 0' },
  falcon: { ink: 'night', edge: 'M38 8h44l30 30v44l-30 30H38L8 82V38Z',
    art: 'M60 34C50 22 38 24 28 32C38 32 44 38 48 46C52 44 56 46 60 62C64 46 68 44 72 46C76 38 82 32 92 32C82 24 70 22 60 34Z' },
  dhafeer: { ink: 'terra', edge: 'M10 110V16h14v10h12V16h16v10h16V16h16v10h12V16h14v94Z',
    art: 'M46 64L50 36H70L74 64M48 36V30h5v3h5v-3h4v3h5v-3h5v6ZM30 64V54h17M73 54h17v10M30 64h60M57 64V54h6v10' },
  mezairaa: { ink: 'palm', edge: 'M12 110V60a48 48 0 0 1 96 0v50Z',
    art: 'M34 64V38h12v8h28v-8h12v26ZM55 64v-8a5 5 0 0 1 10 0v8M34 38l6-6 6 6M74 38l6-6 6 6' },
  dates: { ink: 'earth', edge: 'M60 8a52 52 0 1 1 0 104a52 52 0 1 1 0-104Z', dots: true,
    art: 'M60 24C58 32 50 34 47 38M60 24C62 32 70 34 73 38M47 38c8 0 9 8 8 14s-4 12-8 12-7-6-8-12 0-14 8-14ZM73 38c8 0 9 8 8 14s-4 12-8 12-7-6-8-12 0-14 8-14Z' },
  craft: { ink: 'palm', edge: 'M60 6l48 27v54l-48 27L12 87V33Z',
    art: 'M36 40h48l-6 24H42ZM36 40c4-18 44-18 48 0M39 48h42M41 56h38M50 40l3 24M60 40v24M70 40l-3 24' },
};

// small: only the edge and the drawing, for the row at the top. The words are always beside or inside it in text.
function stampArt(page, date, small = false) {
  const look = STAMPS[page.id];
  return svgEl('svg', { class: `stamp ink-${look.ink}`, viewBox: '0 0 120 120', 'aria-hidden': 'true', focusable: 'false' },
    svgEl('path', { class: look.dots ? 'edge dots' : 'edge', d: look.edge }),
    small ? [] : svgEl('path', { class: 'edge-in', d: look.edge, transform: 'translate(6 6) scale(.9)' }),
    svgEl('path', { class: 'art', d: look.art }),
    small ? [] : [stampText('name', 80, pick(page.stamp)), stampText('date', 94, dateText(date, language(), false))]);
}
function stampText(kind, y, words) {
  const text = svgEl('text', { class: `stamp-${kind}`, x: 60, y, 'text-anchor': 'middle' });
  text.textContent = words;
  return text;
}

let pages = [], stamps = {}, open = null, tried = new Set();

const say = words => { $('say').textContent = words; };

function show(id) {
  open = id;
  tried = new Set();
  say('');
  draw();
}

function answer(page, choice) {
  if (!isRight(page, choice)) {
    tried.add(choice);
    drawPage();
    $('page').querySelectorAll('.choice')[choice]?.focus();
    say(t('passport.again'));
    return;
  }
  stamps = addStamp(stamps, page.id, dubaiDate(now()));
  save('passport', stamps);
  tried = new Set();
  draw();
  $('page').querySelector('.pass-stamp').classList.add('fresh');
  say(t('passport.right'));
  $('next')?.focus();
}

const source = page => el('p', { class: 'pass-source' }, el('span', {}, t('passport.source')), ' ',
  page.sources.map((s, i) => [i ? ' · ' : null, el('a', { href: s.url, target: '_blank', rel: 'noopener', lang: 'en', dir: 'ltr' }, s.title)]).flat(),
  ' ', el('span', {}, t('passport.checked', { date: `${dateText(page.sources[0].checked, language(), false)} ${page.sources[0].checked.slice(0, 4)}` })));

function drawRow() {
  $('count').textContent = t('passport.count', { n: Object.keys(stamps).length, all: pages.length });
  $('row').replaceChildren(...pages.map((p, i) => {
    const done = stamps[p.id];
    return el('li', {}, el('button', { type: 'button', class: done ? 'slot done' : 'slot', 'aria-current': open === p.id ? 'true' : null,
      'aria-label': `${i + 1}. ${pick(p.title)}: ${t(done ? 'passport.stamped' : 'passport.notYet')}`,
      onclick: () => { show(p.id); $('row').querySelectorAll('button')[i].focus({ preventScroll: true }); } },
      done ? stampArt(p, done, true) : el('span', { 'aria-hidden': 'true' }, String(i + 1))));
  }));
}

function drawPage() {
  const page = pages.find(p => p.id === open);
  if (!page) return;
  const done = stamps[page.id], next = nextPage(pages, stamps, page.id);
  $('page').replaceChildren(
    el('div', { class: 'pass-words' },
      el('h2', {}, pick(page.title)),
      el('p', { class: 'pass-fact' }, pick(page.fact)),
      source(page),
      el('p', { class: 'pass-look' }, pick(page.look))),
    el('div', { class: 'pass-ask' },
      el('h3', { id: 'question' }, pick(page.question)),
      done
        ? [el('p', { class: 'pass-answer' }, pick(page.choices[page.answer])),
          el('div', { class: 'pass-stamp' }, stampArt(page, done)),
          el('p', { class: 'pass-day' }, t('passport.stampedOn', { date: dateText(done, language(), false) })),
          el('button', { class: 'pass-go', id: 'next', type: 'button', onclick: () => {
            if (!next) { $('award').scrollIntoView({ block: 'start' }); $('award-title').focus({ preventScroll: true }); return; }
            show(next);
            $('page').scrollIntoView({ block: 'nearest' });
            $('page').focus({ preventScroll: true });
          } }, t(next ? 'passport.next' : 'passport.seeFull'), icon('go'))]
        : el('div', { class: 'choices', role: 'group', 'aria-labelledby': 'question' }, page.choices.map((c, i) =>
          el('button', { type: 'button', class: tried.has(i) ? 'choice tried' : 'choice', onclick: () => answer(page, i) },
            el('span', {}, pick(c)), tried.has(i) && el('small', {}, t('passport.notThis')))))));
}

function drawAward() {
  const full = isFull(pages, stamps);
  $('award').hidden = !full;
  document.body.dataset.print = full ? 'award' : 'class'; // what the browser's own Print gives
  if (!full) return;
  const last = lastDay(stamps);
  $('award-card').replaceChildren(
    el('h2', { id: 'award-title', tabIndex: -1 }, t('passport.fullTitle')),
    el('p', {}, t('passport.fullText')),
    el('ul', { class: 'award-stamps' }, pages.map(p => el('li', {}, stampArt(p, stamps[p.id]), el('span', {}, pick(p.title))))),
    el('p', { class: 'award-day' }, `${dateText(last, language(), false)} ${last.slice(0, 4)}`),
    el('p', { class: 'award-note' }, t('passport.game')));
}

// One A4 sheet for a group with no phones. It has the facts to read, and never says which answer is right.
function drawSheet() {
  $('sheet').replaceChildren(
    el('h2', {}, t('passport.sheetTitle')),
    el('p', {}, t('passport.sheetHow')),
    el('ol', {}, pages.map(p => el('li', {},
      el('h3', {}, pick(p.title)),
      el('p', {}, pick(p.fact)),
      el('p', { class: 'sheet-ask' }, pick(p.question)),
      el('ul', {}, p.choices.map(c => el('li', {}, pick(c))))))),
    el('p', { class: 'sheet-foot' }, t('passport.sheetFoot')));
}

function draw() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('passport.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const key of ['title', 'lede', 'private', 'game', 'classTitle', 'classText']) $(key).textContent = t(`passport.${key}`);
  $('row').setAttribute('aria-label', t('passport.places'));
  $('print-class').replaceChildren(icon('print'), t('passport.printClass'));
  $('print-award').replaceChildren(icon('print'), t('passport.printFull'));
  $('restart').textContent = t('passport.restart');
  $('restart').hidden = !Object.keys(stamps).length;
  if (!pages.length) return;
  drawRow();
  drawPage();
  drawAward();
  drawSheet();
}

function printOnly(what) {
  document.body.dataset.print = what;
  print();
}

if (globalThis.document) {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); say(''); draw(); });
  $('print-class').addEventListener('click', () => printOnly('class'));
  $('print-award').addEventListener('click', () => printOnly('award'));
  addEventListener('afterprint', () => { if (pages.length) document.body.dataset.print = isFull(pages, stamps) ? 'award' : 'class'; });
  $('restart').addEventListener('click', () => {
    if (!confirm(t('passport.restartSure'))) return;
    stamps = {};
    save('passport', stamps);
    show(pages[0].id);
    $('page').focus();
  });
  buildScene($('view'));
  setHour($('view'), 16.5);
  $('print-class').disabled = true;
  draw();
  started();
  fetch('data/passport.json').then(r => { if (!r.ok) throw new Error(`passport: ${r.status}`); return r.json(); }).then(d => {
    pages = d.pages;
    stamps = stampsFor(pages, load('passport'));
    open = nextPage(pages, stamps) ?? pages[0].id;
    $('print-class').disabled = false;
    draw();
  }).catch(() => say(t('gaps.failed')));
}
