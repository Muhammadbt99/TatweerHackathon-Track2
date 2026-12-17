// One screen for the judges: a visitor's phone on the left, the cafe's board on the right.
// Both are the real pages in demo mode, talking to each other inside this browser.
// "Audience QR" shows the link to join.html for this stage's room. A BroadcastChannel never leaves
// this browser, so the QR code is for show; "Try it on the phone" puts join.html in the handset instead.
import { el, icon } from './dom.js';
import { t, setLanguage, language } from './words.js';
import { qrSvg } from './qr.js';
import { started } from './store.js';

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
  if (data?.type === 'visit' || data?.type === 'cancel') travel();
  if (data?.type === 'got' && !data.why) { $('wall').classList.remove('lit'); void $('wall').offsetWidth; $('wall').classList.add('lit'); }
};

function travel() {
  if (still.matches) return;
  $('engine').animate([{ insetInlineStart: '0px', opacity: 1 }, { insetInlineStart: 'calc(100% - 34px)', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'forwards' });
}

function showQr() {
  const href = new URL(page('join.html'), location.href).href;
  $('qr-box').replaceChildren(
    el('h2', { id: 'qr-title' }, t('audience.title')),
    el('div', { class: 'qr-code' }, qrSvg(href, t('audience.code', { link: href }))),
    el('p', {}, t('audience.intro')),
    el('p', { class: 'qr-warn' }, t('audience.demoOnly')),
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
  $('phone').contentWindow.location.replace(page('index.html', `&again=${++times}`));
  $('engine').getAnimations().forEach(a => a.cancel());
  showView('phone');
}

// One panel at a time on a phone, so the board is not a long scroll away from the handset.
function showView(next) {
  document.body.dataset.view = next;
  $('show-phone').setAttribute('aria-pressed', String(next === 'phone'));
  $('show-cafe').setAttribute('aria-pressed', String(next === 'cafe'));
}

// The phone is drawn at its real size, then made smaller or bigger to fit this screen.
function fit() {
  const narrow = innerWidth < 900;
  // on a phone, leave room for the tabs above and the buttons below (they wrap, so measure them)
  const space = narrow ? innerHeight - $('tabs').offsetHeight - document.querySelector('.track').offsetHeight - 30 : innerHeight - 28;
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
  $('lang').textContent = other === 'ar' ? 'عربي' : 'EN';
  $('lang').title = t('otherLanguage'); // its name is the word you see, for voice control
  $('lang').lang = other;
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
  if (lang !== language()) { setLanguage(lang); words(); fit(); }
  tellLang(lang, from);
});

setLanguage(params.get('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
words();
showView(params.get('view') === 'cafe' ? 'cafe' : 'phone');
fit();
started();
$('cafe').src = page('board.html');
$('phone').src = page('index.html');
$('again').addEventListener('click', startAgain);
$('qr').addEventListener('click', showQr);
$('qr-box').addEventListener('close', () => $('qr').focus());
$('show-phone').addEventListener('click', () => showView('phone'));
$('show-cafe').addEventListener('click', () => showView('cafe'));
$('lang').addEventListener('click', () => {
  setLanguage(language() === 'en' ? 'ar' : 'en');
  words();
  fit(); // the buttons' words changed width
  tellLang(language());
});
addEventListener('resize', fit);
