// The gap map page (gaps.html): "Where would a stall sell?"
// The engine (js/gaps.js) runs right here on our data files, so the page works offline and its numbers
// can never drift from the data. Nobody typed them: evidence/gaps.md is the same answer, written by a script.
import { el, icon } from './dom.js';
import { t, pick, setLanguage, language, dateText } from './words.js';
import { load, save, started } from './store.js';
import { loadData } from './data.js';
import { daySplit, gapMap, nextStep, NEAR } from './gaps.js';
import { RULES } from './rules.js';
import { clockText } from './time.js';

const $ = id => document.getElementById(id);
const NEEDS = ['food', 'shop', 'do', 'nothing'];
const ICON = { food: 'cafe', shop: 'shop', do: 'fort', nothing: 'clock' };
const TOP = 5, TODO = 3; // cards shown

// Times read left to right, even inside Arabic.
const ltr = text => `⁦${text}⁩`;
const hours = (a, b) => ltr(`${clockText(a)}–${clockText(b)}`);
const day = date => dateText(date, language(), false);
const join = (items, type = 'conjunction') => new Intl.ListFormat(language(), { style: 'long', type }).format(items);

let data = null;
let dayType = 'all';
const maps = {};
const mapFor = type => (maps[type] ??= gapMap(data, { dayType: type === 'all' ? null : type }));

// ---------- the words around a gap ----------

const placeName = id => pick(data.places.find(p => p.id === id)?.name);
const areaOf = (map, id) => map.areas.find(a => a.id === id);
const needsText = needs => needs.map(n => t(`gaps.need.${n}`)).join(' · ');

function trainLines(pairs) {
  return [...new Set(pairs.map(p => p.arrive))].map(a => t('gaps.trainLine', {
    arrive: ltr(clockText(a)),
    homes: join(pairs.filter(p => p.arrive === a).map(p => ltr(clockText(p.depart))), 'disjunction'),
  }));
}

// One plain-language card: what is missing, where, which hours, how many train windows, which trains and days.
function card(map, g) {
  const area = areaOf(map, g.area);
  const fact = (word, ...lines) => el('div', { class: 'fact' }, el('dt', {}, t(word)), ...lines.map(x => el('dd', {}, x)));
  const unknown = [
    g.dependsOnUnchecked
      ? el('li', { class: 'flag' }, t('gaps.depends', { places: g.maybe.map(placeName).join(' · ') }))
      : g.maybe.length > 0 && el('li', {}, t('gaps.smaller', { places: g.maybe.map(placeName).join(' · ') })),
    el('li', {}, t('gaps.noPeople')),
    el('li', {}, t('gaps.drives')),
    el('li', {}, g.nearest ? t('gaps.nearest', { place: placeName(g.nearest.id), n: g.nearest.minutes }) : t('gaps.noneOpen')),
  ];
  return el('li', { class: g.dependsOnUnchecked ? 'card unsure' : 'card' },
    el('p', { class: 'card-need' }, el('span', { class: 'rank' }, String(g.rank)), icon(ICON[g.needs[0]]),
      el('span', {}, `${t('gaps.missing')}: ${needsText(g.needs)}`)),
    el('h3', {}, pick(area.town)),
    el('p', { class: 'card-near' }, t('gaps.near', { places: area.draws.map(placeName).join(' · ') })),
    el('p', { class: 'card-hours' }, hours(g.start, g.end)),
    el('p', { class: 'card-fits' }, `${t('gaps.fits')} `, el('strong', {}, String(g.windows)), ` ${t('gaps.windows')}`),
    el('p', { class: 'card-idea' }, t(`gaps.${nextStep(g).idea}`)),
    // the rest is there for whoever wants it, one press away
    el('details', { class: 'card-more' }, el('summary', {}, t('gaps.details')),
    el('dl', { class: 'facts' },
      fact('gaps.trains', ...trainLines(g.pairs)),
      fact('gaps.days', t('gaps.dayRange', { n: g.days.n, first: day(g.days.first), last: day(g.days.last) }),
        daySplit(g.days).map(part => t(`gaps.${part.key}`, part)).join(' · ')),
      fact('gaps.busiest', t('gaps.busiestAt', { time: hours(g.busiest.at, g.busiest.at + 30), n: g.busiest.n }))),
    g.related.length > 0 && el('ul', { class: 'also' }, g.related.map(r => el('li', {}, t('gaps.also', {
      what: needsText(r.needs).toLocaleLowerCase(language()), area: pick(areaOf(map, r.area).town), hours: hours(r.start, r.end), n: r.windows, days: r.days,
    })))),
    doNext(g),
    el('h4', {}, t('gaps.unknown')),
    el('ul', { class: 'unknown' }, unknown)));
}

// "What you could do": an idea for this kind of gap, what to check first, and who to talk to.
function doNext(g) {
  const step = nextStep(g);
  return el('div', { class: 'do-next' },
    el('h4', {}, t('gaps.doTitle')),
    el('ul', {},
      el('li', {}, t(`gaps.${step.check.key}`, { places: step.check.places.map(placeName).join(' · ') })),
      el('li', {}, t(`gaps.${step.talk}`))));
}

// ---------- the heat strips ----------

// Runs of half hours with something dead, for the words under a strip: "10:30–16:00 (busiest half hour: 74 train windows)".
function runs(cells) {
  const out = [];
  for (const c of cells) {
    const last = out.at(-1);
    if (!c.dead) continue;
    if (last && last.end === c.at) { last.end = c.at + 30; last.n = Math.max(last.n, c.dead); }
    else out.push({ start: c.at, end: c.at + 30, n: c.dead });
  }
  return out;
}

function heat(map) {
  const most = Math.max(1, ...map.strips.flatMap(s => s.cells.map(c => c.dead)));
  const columns = map.slots.length;
  // the time along the bottom: a label every three hours
  const axis = el('div', { class: 'axis', 'aria-hidden': 'true', style: `--n:${columns}` },
    map.slots.map((at, i) => (at % 180 === 0 && columns - i >= 4
      ? el('span', { style: `grid-column:${i + 1} / span ${Math.min(6, columns - i)}` }, ltr(clockText(at))) : null)));
  return map.areas.map(area => el('section', { class: 'area' },
    el('h3', {}, pick(area.town), ' ', el('small', {}, t('gaps.station', { name: pick(data.stations.find(s => s.id === area.station)?.name) }))),
    el('p', { class: 'card-near' }, t('gaps.near', { places: area.draws.map(placeName).join(' · ') })),
    NEEDS.map(need => {
      const { cells } = map.strips.find(s => s.area === area.id && s.need === need);
      const found = runs(cells);
      // Half hours that are dead only because we have not checked a place: never shown as sure.
      const mine = map.gaps.filter(g => g.area === area.id && g.need === need);
      const within = (list, at) => list.some(g => at >= g.start && at < g.end);
      const sure = mine.filter(g => !g.dependsOnUnchecked), unsure = mine.filter(g => g.dependsOnUnchecked);
      const unchecked = [...new Set(unsure.flatMap(g => g.maybe))];
      const summary = [found.length
        ? t('gaps.stripRuns', { runs: join(found.map(r => t('gaps.stripRun', { hours: hours(r.start, r.end), n: r.n }))) })
        : t('gaps.stripNone'),
      unchecked.length > 0 && t('gaps.stripUnsure', { places: unchecked.map(placeName).join(' · ') })].filter(Boolean).join(' ');
      const label = t(`gaps.need.${need}`);
      return el('div', { class: 'strip-row' },
        el('p', { class: 'strip-label' }, icon(ICON[need]), label),
        el('div', { class: 'strip', role: 'img', 'aria-label': `${label}: ${summary}`, style: `--n:${columns}` },
          cells.map(c => el('span', {
            class: c.dead ? (within(unsure, c.at) && !within(sure, c.at) ? 'cell dead unsure' : 'cell dead')
              : c.present ? 'cell served' : 'cell',
            style: c.dead ? `--v:${(c.dead / most).toFixed(2)}` : null,
          }))),
        el('p', { class: 'strip-sum', 'aria-hidden': 'true' }, summary));
    }),
    axis.cloneNode(true)));
}

// ---------- the page ----------

function filter(all) {
  if (!all.dayTypesDiffer) return el('p', { class: 'gap-note' }, t('gaps.sameDays'));
  return el('div', { class: 'days', role: 'group', 'aria-label': t('gaps.dayFilter') },
    ['all', 'sunThu', 'friSat'].map(type => el('button', { type: 'button', 'aria-pressed': String(type === dayType),
      onclick: () => { dayType = type; draw(); $('filter').querySelector('[aria-pressed=true]').focus(); } }, t(`gaps.${type}`))));
}

function draw() {
  const all = mapFor('all'), map = mapFor(dayType);
  $('top-note').hidden = true; // the cards say it; no note above them
  $('cards').replaceChildren(...map.top.slice(0, TOP).map(g => card(map, g)));
  $('todo-cards').replaceChildren(...map.todo.slice(0, TODO).map(g => card(map, g)));
  $('filter').replaceChildren(filter(all));
  $('areas').replaceChildren(...heat(map));
  $('how').replaceChildren(...[
    t('gaps.how1', { first: day(all.dates[0]), last: day(all.dates.at(-1)), n: all.windows.total }),
    t('gaps.how2', { leave: RULES.leaveStation, back: RULES.backBefore }),
    t('gaps.how3', { near: NEAR }),
    t('gaps.how4'),
    t('gaps.how5'),
  ].map(x => el('li', {}, x)));
}

// The words that only change with the language.
function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('gaps.pageTitle')} · ${t('appName')}`;
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const [id, key] of [['kicker', 'kicker'], ['title', 'title'], ['lede', 'lede'], ['top-title', 'topTitle'],
    ['heat-title', 'heatTitle'], ['heat-note', 'heatNote'], ['todo-title', 'todoTitle'], ['todo-note', 'todoNote'], ['how-title', 'howTitle'], ['more-title', 'more']]) {
    $(id).textContent = t(`gaps.${key}`);
  }
  $('honest').replaceChildren(el('strong', {}, t('gaps.honest')), ' ', t('gaps.ceiling'));
  $('legend').replaceChildren(...[['dead', 'legendDead'], ['dead unsure', 'legendUnsure'], ['served', 'legendServed'], ['', 'legendNone']]
    .map(([kind, key]) => el('li', {}, el('span', { class: `cell ${kind}`, style: kind.startsWith('dead') ? '--v:1' : null, 'aria-hidden': 'true' }), t(`gaps.${key}`))));
  $('foot').replaceChildren(
    el('button', { class: 'gap-button', type: 'button', onclick: () => print() }, icon('print'), t('gaps.print')),
    el('a', { class: 'link', href: 'evidence/gaps.md' }, t('gaps.evidence')),
    el('a', { class: 'link', href: './' }, t('home')));
  if (data) draw();
}

// Printing shows everything, folded or not.
addEventListener('beforeprint', () => document.querySelectorAll('details').forEach(d => { d.open = true; }));

async function start() {
  const wanted = new URLSearchParams(location.search).get('lang');
  setLanguage(wanted ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    save('lang', language());
    drawWords();
    $('lang').focus();
  });
  drawWords();
  started();
  $('status').textContent = t('gaps.working');
  try {
    data = await loadData();
  } catch {
    $('status').textContent = t('gaps.failed');
    return;
  }
  draw();
  $('status').textContent = '';
  document.body.dataset.ready = 'true'; // for the browser tests
}

start();
