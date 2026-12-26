// here.html: a guest scanned the code on a cafe's screen with the phone's own camera. The phone knows the visit it sent
// ("I'm coming", kept in this browser only), so it sends that visit's secret number and the code, and the visit is
// marked as here (visits.py here). Nothing else is sent: no name, no place, no camera. Safe to open twice.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { language, pick, setLanguage, t } from './words.js';
import { isDemo, keepLang, load, save, started } from './store.js';
import { now } from './clock.js';
import { clockText } from './time.js';
import { byCar, cafeNow, ON_TIME } from './visits.js';
import { heldVisits, proofWord, readHere } from './proof.js';
import { serverPost } from './post-server.js';

const $ = id => document.getElementById(id);
const post = serverPost();
const time = minutes => `\u2066${clockText(minutes)}\u2069`; // times read left to right, even inside Arabic
let link = null, names = null, state = 'wait', visit = null, from = null;

// Several visits are rare (a plan and a car): the first one that works is enough.
const WHY = { gone: 'none', key: 'old', early: 'early', busy: 'busy', offline: 'offline' };
async function checkIn() {
  state = 'wait';
  draw();
  const mine = link, held = heldVisits({ sent: load('sent'), car: load('car'), join: load(`join.${mine.place}`) }, mine.place, cafeNow(now()).date);
  let said = 'none';
  for (const one of held) {
    let why = null;
    try { await post.here(one.visit.id, mine.code); } catch (error) { why = error.unsure ? 'offline' : WHY[error.why] ?? 'offline'; }
    if (mine !== link) return; // another code was scanned meanwhile
    if (!why) {
      ({ visit, from } = one);
      said = 'done';
      remember(one);
      break;
    }
    if (said === 'none') { said = why; ({ visit, from } = one); }
  }
  state = said;
  draw();
}

// The plan and the car page show it at once, also in a tab that is already open.
function remember({ from: where, visit: { place } }) {
  if (where === 'sent') { const sent = load('sent'); if (sent?.[place]) save('sent', { ...sent, [place]: { ...sent[place], came: true, wait: false } }); }
  if (where === 'car') save('car', { ...load('car'), came: true });
}

function draw() {
  const lang = language(), other = lang === 'en' ? 'ar' : 'en';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = `${proofWord('page')} · ${t('appName')}`;
  drawBack($('lang').parentNode, './', true);
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('ask').replaceChildren(icon('qr'), proofWord('page'));
  const name = pick(names?.find(p => p.id === link?.place)?.name);
  $('place').textContent = name || t('appName');
  const say = (title, more, ...rest) => $('body').replaceChildren(...[el('h2', {}, title), el('p', { class: 'here-more' }, more), ...rest].filter(Boolean));
  const go = (href, words, cls = 'link wide') => el('a', { class: cls, href }, words);
  if (state === 'wait') $('body').replaceChildren(el('p', { class: 'here-more' }, proofWord('wait')));
  else if (state === 'done') {
    $('body').replaceChildren(el('div', { class: 'join-card stamped' }, el('p', { class: 'stamp' }, icon('check'), t('hereNow')), el('p', { class: 'join-group' }, proofWord('done'))),
      go(from === 'car' ? `car.html?lang=${lang}` : `./?lang=${lang}`, proofWord('open'), 'big'));
  } else if (state === 'early') say(proofWord('early'), byCar(visit) ? proofWord('earlyCar', { time: time(visit.expected - ON_TIME) }) : proofWord('earlyTrain', { time: time(visit.trainIn) }));
  else if (state === 'none') say(proofWord('none'), proofWord('noneMore'), el('p', { class: 'join-note' }, proofWord('noneWhere')), go(`./?go=${link.place}&lang=${lang}`, proofWord('plan')));
  else if (state === 'offline') say(proofWord('offline'), proofWord('offlineMore'), el('button', { class: 'big', type: 'button', onclick: checkIn }, t('retry')));
  else say(proofWord(state), proofWord(`${state}More`)); // old, busy, bad, demo
}

function open() {
  link = readHere(location.hash);
  if (isDemo) state = 'demo';
  else if (!link) state = 'bad';
  else return checkIn();
  draw();
}

function start() {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? load('joinLang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); $('lang').focus(); });
  addEventListener('hashchange', open); // the next scan can land in this same tab
  open();
  started();
  fetch('data/places.json').then(r => r.json()).then(({ places }) => { names = places; draw(); }).catch(() => {}); // only its name: the check-in never waits for it
}

start();
