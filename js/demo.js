// "?demo=1" shows a whole day in 20 seconds, for judges. It uses a pretend clock and
// keeps nothing, so it can never touch a real trip (js/store.js makes sure of that).
// "?demo=1&day=long" shows a long day instead of a short one.
import { el, icon } from './dom.js';
import { t } from './words.js';
import { toMinutes } from './time.js';
import { now, usePretendClock } from './clock.js';
import { isDemo } from './store.js';
import { post } from './post.js';
import { time } from './screen-day.js';

const DATE = '2026-12-19'; // a Saturday in the festival timetable
const LONG = new URLSearchParams(location.search).get('day') === 'long';
export const demoTrip = isDemo && { station: 'liwa', date: DATE, arrive: LONG ? '09:20' : '15:30', depart: '19:20', people: 4, backBefore: 30 };

const SECONDS = 20;
const midnight = Date.UTC(2026, 11, 19) - 4 * 3600000; // midnight in the UAE
let minute = 0, since = 0, playing = 0;

function setMinute(value) {
  minute = value;
  since = Date.now();
  post.tick(); // the cafe's board follows the same pretend clock
}

export function startDemo() {
  if (!isDemo) return;
  setMinute(toMinutes(demoTrip.arrive) - 4);
  usePretendClock(() => midnight + minute * 60000 + (Date.now() - since));
  document.body.classList.add('is-demo');
  document.body.prepend(el('p', { class: 'example', id: 'example' }, t('example')));
}

// On the phone: keep any board at the same pretend time.
export function leadDemo() {
  if (!isDemo) return;
  post.keepTime(now);
  post.tick();
}

// The slider at the bottom of "Now". Nothing at all when this is not the demo.
export function demoBar(app, update) {
  if (!isDemo) return null;
  const { trip } = app.day, first = trip.arrive - 4, end = trip.depart + 4;
  const label = el('output', { class: 'demo-time' });
  const slider = el('input', { type: 'range', min: first, max: end, step: 1, 'aria-label': t('clock') });
  const play = el('button', { type: 'button', class: 'demo-play' });
  const show = () => {
    slider.value = minute;
    label.textContent = time(minute);
    play.replaceChildren(icon(playing ? 'pause' : 'play'));
    play.setAttribute('aria-label', t(playing ? 'pause' : 'play'));
  };
  const stop = () => { clearInterval(playing); playing = 0; show(); };
  slider.addEventListener('input', () => { const to = Number(slider.value); stop(); setMinute(to); show(); update(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (minute >= end - 1) setMinute(first);
    playing = setInterval(() => {
      if (!play.isConnected) { stop(); return; }
      setMinute(minute + (end - first) / (SECONDS * 5)); // five steps a second
      if (minute >= end) { setMinute(end); stop(); }
      show();
      update();
    }, 200);
    show();
  });
  clearInterval(playing);
  playing = 0;
  show();
  return el('div', { class: 'demo' }, play, slider, label);
}
