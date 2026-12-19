// One screen for the judges: a visitor's phone on the left, the cafe's board on the right.
// Both are the real pages in demo mode, talking to each other inside this browser.
// "Audience QR" shows the link to join.html for this stage's room. A BroadcastChannel never leaves
// this browser, so the QR code is for show; "Try it on the phone" puts join.html in the handset instead.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, pick, peopleText, setLanguage, language } from './words.js';
import { clockText, dubaiMinutes } from './time.js';
import { trainArrived } from './visits.js';
import { exampleCafe } from './example.js';
import { qrSvg } from './qr.js';
import { keepLang, started } from './store.js';

const $ = id => document.getElementById(id);
const PHONE = { width: 390, height: 844, edge: 12 };

// Two stages open at once must not hear each other, so each one gets its own room.
const room = Math.random().toString(36).slice(2);
const params = new URLSearchParams(location.search);
const day = params.get('day');
const page = (name, extra = '') => `${name}?demo=1&room=${room}&lang=${language()}${day ? `&day=${encodeURIComponent(day)}` : ''}${extra}`;

const channel = new BroadcastChannel(`liwa-demo-${room}`);
const still = matchMedia('(prefers-reduced-motion: reduce)');
let times = 0;

// When the phone sends something, a little train carries it across.
channel.onmessage = ({ data }) => {
  if (data?.type === 'visit' || data?.type === 'cancel') { asked.set(data.visit?.id ?? data.id, data.visit ?? null); travel(); }
  if (data?.type === 'got' && !data.why) heard(data.id);
  if (data?.type === 'clock') { const got = Date.now(); cafeTime = () => data.ms + Date.now() - got; drawGuide(); }
  if (data?.type === 'came' && landed && data.id === landed.id) { welcomed = data.came; drawGuide(); }
  if (data?.type === 'got' && !data.why) { $('wall').classList.remove('lit'); void $('wall').offsetWidth; $('wall').classList.add('lit'); }
};

function travel() {
  if (still.matches) return;
  $('engine').animate([{ insetInlineStart: '0px', opacity: 1 }, { insetInlineStart: 'calc(100% - 34px)', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'forwards' });
}

// ---------- the guide: the next thing to tap, then what the cafe sees ----------

const asked = new Map(); // what the phone has sent: visit id → the visit, or null for a cancel
let landed;              // the visit on the board; null once it was cancelled; undefined before any
let welcomed = false;    // the cafe marked that visit as here
let restarting = false;  // "Start again" was pressed and the phone is loading
let cafeTime = null;     // the demo's pretend clock, as the phone tells it to the board

// The board answered, so it has drawn the change. Bring that part of it into view.
function heard(id) {
  if (!asked.has(id)) return;
  landed = asked.get(id);
  welcomed = false;
  drawGuide();
  showArrivals();
}

// Where the visitor's phone is: 'plan', 'coming', 'send' or 'none' (no cafe in this day). null: nothing to say.
function stepNow() {
  if (restarting) return 'plan'; // the old page is still there for a moment
  const page = $('phone').contentDocument, screen = page?.body?.dataset.screen;
  if (!screen || screen === 'now') return null; // the audience's page in the handset, or the day has begun
  if (screen !== 'day') return 'plan';
  if (page.querySelector('#sheet[open] .coming-sheet')) return 'send';
  return page.querySelector('[data-coming]') ? 'coming' : 'none';
}

const clock = minutes => `\u2066${clockText(minutes)}\u2069`;
const trainIn = () => !!cafeTime && trainArrived(landed, dubaiMinutes(cafeTime(), landed.date));

// On the board: 'done' (they are expected), 'in' (their train is here) or 'came'. null: nobody is on it.
const boardStep = () => (!landed ? null : welcomed ? 'came' : trainIn() ? 'in' : 'done');

const BUTTONS = { plan: 'planIt', coming: 'imComing', send: 'send', none: 'stage.again' };
function drawGuide() {
  const step = landed === undefined ? stepNow() : null;
  const board = boardStep(), onCafe = document.body.dataset.view === 'cafe';
  const skips = board === 'done' && !!$('phone').contentDocument?.body?.dataset.screen; // the audience's page keeps no pretend clock to move on
  const n = board === 'done' && !skips ? 0 : ['plan', 'coming', 'send', 'done', 'in'].indexOf(step ?? board) + 1;
  const text = landed ? t(`guide.${board}`, { people: peopleText(landed.people), time: clock(landed.trainIn), button: t('board.theyCame') })
    : landed === null ? t('guide.gone') : step ? t(`guide.${step}`, { button: t(BUTTONS[step]), place: pick(exampleCafe.name) }) : '';
  // written only when it changes, so a screen reader hears each step once
  const write = (id, words) => { if ($(id).textContent !== words) $(id).textContent = words; };
  write('guide-step', n ? t('guide.step', { n }) : '');
  write('guide-text', text);
  write('guide-look', t(onCafe ? 'guide.back' : 'guide.look'));
  write('guide-skip', landed ? t('guide.skip', { time: clock(landed.expected) }) : '');
  $('guide').hidden = !text;
  $('guide').classList.toggle('done', !!landed);
  // a wide screen shows both sides, so it never needs this one (css/stage.css)
  $('guide-look').hidden = !landed || (onCafe ? board !== 'came' : board === 'came');
  $('guide-skip').hidden = !skips;
}

// The phone draws its own screens: look again whenever one changes.
function watchPhone() {
  restarting = false;
  const page = $('phone').contentDocument;
  if (page?.body) new MutationObserver(drawGuide).observe(page.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-screen', 'open'] });
  drawGuide();
}

// The board starts with the owner's buttons; who is coming is below them. Scroll there, from today's totals
// if they and the first arrival fit together, or else so that the first arrival is the last thing in view.
function showArrivals() {
  const view = $('cafe').contentWindow, page = view?.document;
  const totals = page?.querySelector('.totals'), first = page?.querySelector('#lines .line:not(.blank)');
  if (!landed || !totals || !first || !view.innerHeight) return; // on a phone the board may not be on screen yet
  const from = totals.getBoundingClientRect().top + view.scrollY - 12, to = first.getBoundingClientRect().bottom + view.scrollY + 16;
  view.scrollTo({ top: Math.max(from, to - view.innerHeight), behavior: still.matches ? 'instant' : 'smooth' });
}

function showQr() {
  const href = new URL(page('join.html'), location.href).href;
  $('qr-box').replaceChildren(
    el('h2', { id: 'qr-title' }, t('audience.titleDemo')),
    el('div', { class: 'qr-code' }, qrSvg(href, t('audience.code', { link: href }))),
    el('p', {}, t('audience.demoOnly')),
    el('div', { class: 'qr-actions' },
      el('button', { class: 'qr-button main', type: 'button', onclick: tryOnPhone }, t('audience.tryPhone')),
      el('a', { class: 'qr-button', href, target: '_blank', rel: 'noopener' }, t('audience.openHere')),
      el('button', { class: 'qr-button', type: 'button', onclick: () => $('qr-box').close() }, t('close'))));
  $('qr-box').showModal();
}

// The handset becomes an audience member's phone. "Start again" brings the visitor's app back.
function tryOnPhone() {
  $('qr-box').close();
  $('phone').contentWindow.location.replace(page('join.html', `&again=${++times}`));
  showView('phone');
}

function startAgain() {
  channel.postMessage({ type: 'reset' });
  asked.clear();
  landed = undefined;
  restarting = true;
  welcomed = false;
  cafeTime = null;
  $('cafe').contentWindow.scrollTo(0, 0);
  $('phone').contentWindow.location.replace(page('index.html', `&again=${++times}`));
  $('engine').getAnimations().forEach(a => a.cancel());
  showView('phone');
}

// One panel at a time on a phone, so the board is not a long scroll away from the handset.
function showView(next) {
  document.body.dataset.view = next;
  $('show-phone').setAttribute('aria-pressed', String(next === 'phone'));
  $('show-cafe').setAttribute('aria-pressed', String(next === 'cafe'));
  drawGuide();
  if (next === 'cafe') requestAnimationFrame(showArrivals);
}

// The phone is drawn at its real size, then made smaller or bigger to fit this screen.
function fit() {
  const narrow = innerWidth < 900;
  // on a phone, leave room for the tabs above and the buttons below (they wrap, so measure them)
  const space = narrow ? innerHeight - $('tabs').offsetHeight - $('guide').offsetHeight - document.querySelector('.track').offsetHeight - 36 : innerHeight - 28;
  const across = narrow ? innerWidth - 24 : Infinity;
  const size = Math.max(0.2, Math.min(1.35, space / (PHONE.height + 2 * PHONE.edge), across / (PHONE.width + 2 * PHONE.edge)));
  $('handset').style.setProperty('--size', size.toFixed(4));
}

function words() {
  document.documentElement.lang = language();
  document.documentElement.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = $('stage-title').textContent = t('stage.title');
  $('from').textContent = $('phone').title = t('stage.phone');
  $('to').textContent = $('cafe').title = t('stage.cafe');
  $('show-phone').textContent = t('stage.phone');
  $('show-cafe').textContent = t('stage.cafe');
  $('again').replaceChildren(icon('again'), t('stage.again'));
  $('qr').replaceChildren(icon('qr'), t('audience.show'));
  if ($('qr-box').open) showQr();
  const other = language() === 'en' ? 'ar' : 'en';
  drawBack(document.querySelector('.track'), 'try.html', true);
  $('lang').textContent = other === 'ar' ? 'عربي' : 'EN';
  $('lang').title = t('otherLanguage'); // its name is the word you see, for voice control
  $('lang').lang = other;
  drawGuide();
}

// Language is one choice for the whole stage. The two pages are iframes, so a small message
// carries the choice across without reloading them (a reload would lose the demo's state).
function tellLang(lang, except = null) {
  for (const frame of [$('phone'), $('cafe')]) {
    if (frame !== except) frame.contentWindow?.postMessage({ type: 'lang', lang }, '*');
  }
}

addEventListener('message', event => {
  const lang = event.data?.lang;
  if (event.data?.type !== 'lang' || !['en', 'ar'].includes(lang)) return;
  const from = [$('phone'), $('cafe')].find(frame => frame.contentWindow === event.source);
  if (!from) return;
  if (lang !== language()) { setLanguage(lang); keepLang(lang); words(); fit(); }
  tellLang(lang, from);
});

setLanguage(params.get('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
words();
showView(params.get('view') === 'cafe' ? 'cafe' : 'phone');
fit();
started();
$('phone').addEventListener('load', watchPhone);
$('cafe').src = page('board.html');
$('phone').src = page('index.html');
$('again').addEventListener('click', startAgain);
$('qr').addEventListener('click', showQr);
$('qr-box').addEventListener('close', () => $('qr').focus());
$('show-phone').addEventListener('click', () => showView('phone'));
$('show-cafe').addEventListener('click', () => showView('cafe'));
$('lang').addEventListener('click', () => {
  setLanguage(language() === 'en' ? 'ar' : 'en');
  keepLang(language());
  words();
  fit(); // the buttons' words changed width
  tellLang(language());
});
$('guide-look').addEventListener('click', () => {
  const next = document.body.dataset.view === 'cafe' ? 'phone' : 'cafe';
  showView(next);
  $(`show-${next}`).focus();
});
// Their train gets in and they walk in: the phone leads the pretend clock, and the board follows it.
$('guide-skip').addEventListener('click', () => {
  if (!landed) return;
  $('phone').contentWindow.postMessage({ type: 'skip', minute: landed.expected }, location.origin);
  showArrivals();
  $('cafe').contentDocument.querySelector('#lines .line:not(.blank) .mark')?.focus({ preventScroll: true }); // this button is about to go
});
setInterval(() => { if (boardStep() === 'done') drawGuide(); }, 1000); // the pretend clock also runs by itself
addEventListener('resize', fit);
new ResizeObserver(fit).observe($('guide')); // its words take one line or two
