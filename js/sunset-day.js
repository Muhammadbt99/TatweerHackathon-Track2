// The one button on My day that ends it at the dune for the sunset (js/sunset.js works out if it truly fits), and the
// choice itself: { key: the trip it is for, date, minutes, was, made: the places before and after }.
import { el, icon } from './dom.js';
import { language, pick } from './words.js';
import { DAY, dubaiDate, dubaiMinutes, time } from './time.js';
import { now } from './clock.js';
import { save } from './store.js';
import { savedIds } from './saved.js';
import { EXAMPLE_ID } from './example.js';
import { DUNE, sunsetAt, sunsetPlan, withSunset } from './sunset.js';

export const SUNSET_WORDS = {
  en: { see: 'See the sunset at Tal Moreeb, {time}', at: 'Sunset at {time}', no: 'No time for the sunset with these times.', out: 'Taken out to fit the sunset: {places}' },
  ar: { see: 'شاهد الغروب في تل مرعب، {time}', at: 'الغروب الساعة {time}', no: 'لا وقت للغروب مع هذه المواعيد.', out: 'أزلناه ليتسع اليوم للغروب: {places}' },
};
const say = (key, vars = {}) => SUNSET_WORDS[language()][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// Is it chosen, for this very trip?
const chosen = app => {
  const { sunset } = app, trip = sunset && (app.trip() ?? app.day?.trip);
  return trip && app.keyOf(trip) === sunset.key && app.order.includes(DUNE) ? sunset : null;
};
const choose = (app, value) => { app.sunset = value; save('sunset', value); };

// The planner reads app.data.plan everywhere, so the choice goes in there. One object for each choice, because the
// planner remembers its answers for each set of data. `plain`: without it, for what owners say (js/owner-news.js).
export function bendPlan(app) {
  let plain = app.data.plan, bent = null, of = '';
  Object.defineProperty(app.data, 'plain', { get: () => plain });
  Object.defineProperty(app.data, 'plan', { set: value => { plain = value; bent = null; }, get: () => {
    const sunset = chosen(app);
    if (!sunset) return plain;
    const key = `${sunset.date} ${sunset.minutes}`;
    if (!bent || of !== key) { bent = withSunset(plain, sunset); of = key; }
    return bent;
  } });
}

const since = trip => (trip.date === dubaiDate(now()) ? dubaiMinutes(now(), trip.date) : null);
// a place they saved, came for, or told "I'm coming", and the demo's cafe, never gives way to it
const keepers = app => [...savedIds(), ...Object.keys(app.sent), app.goal?.id, EXAMPLE_ID];
const find = (app, trip, order) => sunsetPlan(trip, order, app.data.plain, since(trip), keepers(app));
function use(app, trip, got, was) {
  choose(app, { key: app.keyOf(trip), date: trip.date, minutes: got.minutes, was, made: got.order });
  app.setOrder(got.order);
}

// The trip changed and the day was planned again: still the sunset, or one line on why not.
export function keepSunset(app, trip) {
  if (!app.sunset || app.sunset.key === app.keyOf(trip)) return;
  const same = app.sunset.date >= dubaiDate(now()), got = same && find(app, trip, app.order);
  if (got) use(app, trip, got, app.order);
  else { choose(app, null); if (same) setTimeout(() => app.toast(say('no')), 0); }
}

// The button, or null where it does not fit. Pressed again, the day goes back to how it was.
export function sunsetButton(app, trip) {
  const on = chosen(app), got = on ? null : find(app, trip, app.order);
  if (!on && !got) return null;
  return el('button', { class: 'plain sunset-button', type: 'button', 'aria-pressed': String(!!on), onclick: () => {
    if (on) {
      const back = app.order.join() === on.made.join() ? on.was : app.order.filter(id => id !== DUNE || on.was.includes(DUNE));
      choose(app, null);
      app.setOrder(back);
    } else {
      use(app, trip, got, app.order);
      if (got.dropped.length) app.toast(say('out', { places: got.dropped.map(id => pick(app.data.places.find(p => p.id === id)?.name)).join(' + ') }));
    }
    app.redraw();
    document.querySelector('.sunset-button')?.focus({ preventScroll: true });
  } }, icon(on ? 'check' : 'sun'), say('see', { time: time(sunsetAt(trip.date) % DAY) }));
}

// Under the dune on My day, once it is chosen.
export const sunsetLine = (app, id) => (id === DUNE && chosen(app) ? say('at', { time: time(sunsetAt(chosen(app).date)) }) : null);
// For the link of a shared day: how long they stay at the dune for it, or nothing.
export const sunsetStay = app => chosen(app)?.minutes;
