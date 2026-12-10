// One screen for the judges: a visitor's phone on the left, the cafe's board on the right.
// Both are the real pages in demo mode, talking to each other inside this browser.
import { icon } from './dom.js';
import { t, setLanguage, language } from './words.js';

const $ = id => document.getElementById(id);
const PHONE = { width: 390, height: 844, edge: 12 };

// Two stages open at once must not hear each other, so each one gets its own room.
const room = Math.random().toString(36).slice(2);
const day = new URLSearchParams(location.search).get('day');
const page = (name, extra = '') => `${name}?demo=1&room=${room}${day ? `&day=${encodeURIComponent(day)}` : ''}${extra}`;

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
  $('engine').animate([{ left: '0%', opacity: 1 }, { left: '100%', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'forwards' });
}

function startAgain() {
  channel.postMessage({ type: 'reset' });
  $('phone').contentWindow.location.replace(page('index.html', `&again=${++times}`));
  $('engine').getAnimations().forEach(a => a.cancel());
}

// The phone is drawn at its real size, then made smaller or bigger to fit this screen.
function fit() {
  const space = innerWidth < 900 ? innerHeight * 0.9 : innerHeight - 28;
  const size = Math.min(1.35, space / (PHONE.height + 2 * PHONE.edge));
  $('handset').style.setProperty('--size', size.toFixed(4));
}

function words() {
  document.documentElement.lang = language();
  document.title = t('stage.title');
  $('from').textContent = $('phone').title = t('stage.phone');
  $('to').textContent = $('cafe').title = t('stage.cafe');
  $('again').replaceChildren(icon('again'), t('stage.again'));
  const other = language() === 'en' ? 'ar' : 'en';
  $('lang').textContent = other === 'ar' ? 'عربي' : 'EN';
  $('lang').setAttribute('aria-label', t('otherLanguage'));
  $('lang').lang = other;
}

setLanguage(navigator.language?.startsWith('ar') ? 'ar' : 'en');
words();
fit();
$('cafe').src = page('board.html');
$('phone').src = page('index.html');
$('again').addEventListener('click', startAgain);
$('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); words(); });
addEventListener('resize', fit);
