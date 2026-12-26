// "?demo=1" shows a whole day in 20 seconds, for judges. It uses a pretend clock and
// keeps nothing, so it can never touch a real trip (js/store.js makes sure of that).
// "?demo=1&day=long" shows a long day instead of a short one. "&at=16:05" opens the pretend day at that time.
import { el, icon } from './dom.js';
import { t } from './words.js';
import { time, toMinutes } from './time.js';
import { now, usePretendClock } from './clock.js';
import { isDemo } from './store.js';
import { post } from './post.js';
import { startDay, statusAt, markLeft } from './live.js';

const DATE = '2026-12-26'; // a Saturday in the festival timetable
const LONG = new URLSearchParams(location.search).get('day') === 'long';
export const demoTrip = isDemo && { station: 'liwa', date: DATE, arrive: LONG ? '09:20' : '15:30', depart: LONG ? '21:20' : '19:20', people: 4, backBefore: 30 };

const SECONDS = 15; // plus a moment on each "Leave now", so about 20 seconds in all
const HOLD = 8; // steps (1.6 seconds) to show "Leave now" before the pretend family leaves
const midnight = Date.UTC(2026, 11, 26) - 4 * 3600000; // midnight in the UAE
const startClock = () => usePretendClock(() => midnight + minute * 60000 + (Date.now() - since));
let minute = 0, since = 0, playing = 0;

function setMinute(value) {
  minute = value;
  since = Date.now();
  startClock();
  post.tick(); // the cafe's board follows the same pretend clock
}

export function startDemo() {
  if (!isDemo) return;
  const first = toMinutes(demoTrip.arrive) - 4, at = toMinutes(new URLSearchParams(location.search).get('at') ?? '');
  setMinute(at > first && at < toMinutes(demoTrip.depart) ? at : first);
  startClock();
  document.body.classList.add('is-demo');
}

// On the phone: keep any board at the same pretend time.
export function leadDemo() {
  if (!isDemo) return;
  post.keepTime(now);
  post.tick();
  // The stage can skip ahead to the visit (js/stage.js). Only forward, and only from the page around this one.
  addEventListener('message', ({ data, source }) => {
    if (window === parent || source !== parent || data?.type !== 'skip') return;
    if (Number.isInteger(data.minute) && data.minute > minute && data.minute <= toMinutes(demoTrip.depart)) setMinute(data.minute);
  });
}

// The slider at the bottom of "Now". Nothing at all when this is not the demo.
export function demoBar(app, update) {
  if (!isDemo) return null;
  const { trip } = app.day, first = trip.arrive - 4, end = trip.depart + 4;
  const last = trip.depart - 1; // playing stops on the platform, not after the train has gone
  let held = 0;
  // Going back in time undoes the "We've left" presses, so the day can be played again.
  const rewind = to => { if (to < minute) app.setDay(startDay(trip, app.order, app.data.plan)); setMinute(to); };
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
  slider.addEventListener('input', () => { const to = Number(slider.value); stop(); rewind(to); show(); update(); });
  play.addEventListener('click', () => {
    if (playing) { stop(); return; }
    if (minute >= last) { rewind(first); update(); }
    held = 0;
    playing = setInterval(() => {
      if (!play.isConnected) { stop(); return; }
      // Nobody presses "We've left" in a demo, so we press it for them, after a moment on "Leave now".
      const s = statusAt(app.day, minute);
      if (s.phase === 'leave' && !s.riding && held < HOLD) { held++; return; }
      if (s.phase === 'leave' && !s.riding) { app.setDay(markLeft(app.day, minute, app.data.plan)); held = 0; }
      setMinute(Math.min(last, minute + (end - first) / (SECONDS * 5))); // five steps a second
      if (minute >= last) stop();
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
