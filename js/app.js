// The conductor: loads the data, remembers the trip, and shows one of the four screens.
import { el, icon } from './dom.js';
import './back.js'; // so a page opened from here knows the way back
import { t, setLanguage, language, pick } from './words.js';
import { forget, isDemo, load, save, started, keepLang } from './store.js';
import { now } from './clock.js';
import { toMinutes, departAfter, dubaiDate, dubaiMinutes, addDays } from './time.js';
import { RULES, TOWNS, WAYS, sizesFor } from './rules.js';
import { snapTrains, runsOn, suggestPlan } from './planner.js';
import { loadData } from './data.js';
import { buildScene, setHour } from './scene.js';
import { homeScreen, homeSky } from './screen-home.js';
import { trainScreen, trainSky, wayScreen, waySky } from './screen-train.js';
import { dayScreen, daySky } from './screen-day.js';
import { nowScreen, nowSky } from './screen-now.js';
import { demoTrip, leadDemo, startDemo } from './demo.js';
import { EXAMPLE_ID, withExample } from './example.js';
import { cancelAhead, findBoards, finishCancels, finishSends, forgetOldVisits, followVisits } from './coming.js';
import { followBackBy } from './back-by.js';
import { followOwners } from './owner-news.js';
import { startDay } from './live.js';
import { fillPaper } from './print.js';
import { savedNote } from './offline.js';
import { withGoal } from './goal.js';
import { withSaved } from './saved-plan.js';
import { savedIds } from './saved.js';
import { bendPlan, keepSunset } from './sunset-day.js';

const $ = id => document.getElementById(id);

// Each screen is two functions: one draws the page, one draws the words in the sky.
const SCREENS = { home: [homeScreen, homeSky], way: [wayScreen, waySky], train: [trainScreen, trainSky], day: [dayScreen, daySky], now: [nowScreen, nowSky] };

// Nothing picked yet, and today's last train in has come: a new plan starts from tomorrow, as Home already says.
// By road: after nine in the evening.
const tooLateToday = ({ by, station, date, arrive, depart }) => !arrive && !depart && date === dubaiDate(now())
  && (by ? dubaiMinutes(now(), date) >= 1260 : lastIn(station, date) !== null && lastIn(station, date) <= dubaiMinutes(now(), date)); // a day with no timetable stays today
const lastIn = (station, date) => app.data.trains.filter(x => x.toStation === station && runsOn(x, date))
  .reduce((last, x) => Math.max(last ?? 0, toMinutes(x.arrives)), null);

export const app = {
  data: null,
  screen: 'home',
  // a saved form keeps only its well-formed fields (js/store.js); the rest come from here
  form: demoTrip || { station: 'liwa', date: dubaiDate(now()), arrive: '', depart: '', people: 2, backBefore: RULES.backBefore, ...load('form') },
  order: load('order') ?? [],   // the places in your day, in order
  planFor: load('planFor'),     // which trip that order was made for
  day: load('day'),             // set once you press "Start my day"
  goal: load('goal'),           // the place whose link you opened (js/goal.js): { id, key: the trip it was fitted into }
  sunset: load('sunset'),       // staying at the dune for the sunset (js/sunset-day.js)
  sent: load('sent') ?? {},     // the cafes you told "I'm coming": { place: { id, visit } }

  saveForm() { save('form', app.form); },
  // End the trip early: forget it in this browser, and start again from Home.
  async endTrip() {
    if (!confirm(t('endConfirm'))) return;
    const left = await cancelAhead(app); // the cafes that still expect them
    forget();
    if (Object.keys(left).length) save('sent', left); // no signal: the next visit finishes it
    location.replace(location.pathname + location.search);
  },
  setOrder(order) { app.order = order; save('order', order); },
  setDay(day) { app.day = day; save('day', day); },
  setSent(place, value) {
    if (value) app.sent[place] = value; else delete app.sent[place];
    save('sent', app.sent);
  },

  // The form as numbers the planner understands, or null if the times are not filled in yet.
  trip() {
    const { station, date, people, backBefore, by } = app.form;
    const arrive = toMinutes(app.form.arrive), depart = toMinutes(app.form.depart);
    if (arrive === null || depart === null) return null;
    const trip = { station, date, people, backBefore, arrive, depart: departAfter(arrive, depart) };
    if (!by) return trip; // by train
    return { ...trip, by, start: app.start(), backBefore: by === 'bus' ? app.form.busBefore ?? RULES.busEarly : 0 };
  },
  // By road: the place the day starts from. The town, unless they picked somewhere else near it.
  start() {
    const { start, station } = app.form, place = app.data.places.find(p => p.id === start);
    return (TOWNS[start]?.station ?? place?.nearestStation) === station ? start : Object.keys(TOWNS).find(id => TOWNS[id].station === station);
  },
  startName(id) { return TOWNS[id] ? t(`towns.${id}`) : app.placeName(id); },
  // Train, car, bus, taxi or tour. The times stay; for a train they move to one that runs.
  setWay(way) {
    app.form.by = way === 'train' ? '' : way;
    app.form.people = Math.min(app.form.people, sizesFor(app.form.by, isDemo).at(-1)); // 40 on a coach is not 40 in a taxi
    if (tooLateToday(app.form)) app.form.date = addDays(app.form.date, 1);
    app.fitTimes();
    app.saveForm();
  },
  // A train time must be one that runs that day. By road any time will do.
  fitTimes() { if (!app.form.by) Object.assign(app.form, snapTrains(app.form, app.data.trains)); },

  // Suggest a fresh plan, but keep your own changes if the trip is still the same.
  planDay() {
    app.keepPlan();
    app.go('day');
  },
  // which trip an order was made for
  keyOf: trip => JSON.stringify([trip.station, trip.date, trip.arrive, trip.depart, ...(trip.by ? [trip.by, trip.start] : [])]),
  keepPlan() {
    const trip = app.trip();
    if (!trip) return;
    const key = app.keyOf(trip);
    const fresh = key !== app.planFor; // a new plan: nobody has seen what was in it before
    if (fresh) {
      const order = suggestPlan(trip, app.data.plan)?.order ?? [];
      // the example always has its made-up cafe, whichever way you come, so "I'm coming" can be tried
      const example = isDemo && trip.station === 'liwa' && withGoal(trip, order, EXAMPLE_ID, app.data.plan);
      app.setOrder(example ? example.order : withSaved(trip, order, savedIds(), app.data.plan));
      app.planFor = key;
      save('planFor', key);
    }
    app.fitGoal(trip, key, fresh);
    if (fresh) keepSunset(app, trip);
  },
  // You came by a cafe's own link: put it in the day once for these trains. Take it out, and it stays out.
  fitGoal(trip, key, fresh) {
    const { goal } = app, place = goal && app.data.places.find(p => p.id === goal.id);
    if (!place || goal.key === key || (place.nearestStation && place.nearestStation !== trip.station)) return;
    const fitted = withGoal(trip, app.order, goal.id, app.data.plan);
    if (fitted) {
      app.setGoal({ id: goal.id, key }); // not when there was no time: with less spare time asked for, it may fit
      app.setOrder(fitted.order);
      if (!fresh && fitted.dropped.length) setTimeout(() => app.toast(t('goal.tookOut', { place: app.placeName(goal.id), others: fitted.dropped.map(app.placeName).join(' + ') })), 0);
    } else setTimeout(() => app.toast(t('goal.noTime', { place: app.placeName(goal.id) })), 0);
  },
  setGoal(goal) { app.goal = goal; save('goal', goal); },
  // Taken out of the day by the visitor: they are no longer going there.
  dropGoal() {
    const { goal } = app;
    app.setGoal(null);
    if (goal && app.order.includes(goal.id)) app.setOrder(app.order.filter(x => x !== goal.id));
  },

  go(screen) {
    if (location.hash === `#${screen}`) show(); else location.hash = screen;
  },

  // Redraw the words in the sky of the window.
  sky() {
    const words = [SCREENS[app.screen][1](app)].flat().filter(Boolean), box = $('skyline');
    // the same words stay as they are: index.html already shows the first ones, and new ones fade in from nothing
    const said = nodes => nodes.map(n => n.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean).join('|');
    if (said([...box.children]) !== said(words)) box.replaceChildren(...words);
    rest();
  },

  sunTo(minutes) { setHour($('view'), (minutes % 1440) / 60); },
  redraw() { draw(); },
  redrawBar() { drawBar(); },

  toast(text) {
    const box = $('toast');
    box.textContent = text;
    box.classList.add('on');
    clearTimeout(app.toastTimer);
    app.toastTimer = setTimeout(() => box.classList.remove('on'), 4500);
  },

  // A short list that slides up over the screen.
  sheet(title, ...body) {
    const box = $('sheet');
    const close = el('button', { class: 'sheet-close', type: 'button', 'aria-label': t('close'), onclick: () => box.close() }, icon('close'));
    box.replaceChildren(
      el('div', { class: 'sheet-head' }, el('h2', { id: 'sheet-title' }, title), close),
      el('div', { class: 'sheet-body' }, ...body));
    box.setAttribute('aria-labelledby', 'sheet-title');
    if (!box.open) box.showModal();
    return box;
  },

  placeName(id) { return pick(app.data.places.find(p => p.id === id)?.name) || id; },
  stationName(id = app.form.station) { return pick(app.data.stations.find(s => s.id === id)?.name) || id; },
};

// Stop the moving view when nobody can see it, to save the battery.
function rest() {
  const hidden = document.hidden || getComputedStyle($('window')).display === 'none';
  $('view').classList.toggle('resting', hidden);
}

function canOpen(screen) {
  if (screen === 'day') return !!app.trip();
  if (screen === 'now') return !!app.day;
  if (screen === 'way') return !app.trip() && !app.form.by; // "How are you coming?" is asked once
  return true;
}

// Why a step is not open yet.
const LATER = { day: 'dayLater', now: 'nowLater' };

function drawBar() {
  const names = { train: 'myTrain', day: 'myDay', now: 'now' };
  // Only rebuilt when something in it changes: leaving a time box redraws the screen, and a button
  // replaced between finger down and finger up would never get the tap.
  const key = JSON.stringify([app.screen, language(), Object.keys(names).map(canOpen)]);
  if ($('nav').dataset.key === key) return;
  $('nav').dataset.key = key;
  // Home is not a step of the trip, so it stands before the line, as a small mark with its name for screen readers.
  const home = el('button', { class: 'home-mark', type: 'button', 'aria-label': t('home'), title: t('home'),
    'aria-current': app.screen === 'home' ? 'page' : null, onclick: () => app.go('home') }, icon('home'));
  $('nav').replaceChildren(home, el('ol', {}, Object.entries(names).map(([screen, word]) =>
    // a step you cannot open yet still answers a tap, with a word on why (a disabled button would say nothing)
    el('li', {}, el('button', {
      type: 'button', 'aria-current': screen === (app.screen === 'way' ? 'train' : app.screen) ? 'step' : null, 'aria-disabled': canOpen(screen) ? null : 'true',
      onclick: () => (!canOpen(screen) ? app.toast(t(LATER[screen])) : screen === 'day' ? app.planDay() : app.go(screen)),
    }, t(word))))));
  const other = language() === 'en' ? 'ar' : 'en';
  $('lang').textContent = other === 'ar' ? 'عربي' : 'EN';
  $('lang').lang = other; // read out in its own language; the name is the word you see, for voice control
  $('lang').title = t('otherLanguage');
}

function draw() {
  document.body.dataset.screen = app.screen === 'way' ? 'train' : app.screen; // the same look: it is the first half of that step
  if ($('example')) $('example').textContent = t('example');
  document.documentElement.lang = language();
  document.documentElement.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('appName')} · ${t('appName', {}, language() === 'en' ? 'ar' : 'en')}`; // Qadimoon · قادمون
  $('blind-name').textContent = t('appName');
  $('app-brand').textContent = t('appName'); // the name in the desktop app's top bar
  drawBar();
  app.sky();
  const title = { way: 'ways.title', train: 'myTrain', day: 'myDay' }[app.screen]; // a heading for people using a screen reader
  $('main').replaceChildren(...[title && el('h1', { class: 'sr' }, t(title)), SCREENS[app.screen][0](app)].filter(Boolean));
  if (app.screen === 'day') $('main').querySelector('.ticket')?.after(savedNote()); // "Ready offline", under the ticket
}

function show() {
  const wanted = location.hash.slice(1);
  // Opened straight on "My day" (a reload, a saved link): make sure there is a plan to show.
  if (wanted === 'day' || wanted === 'now') app.keepPlan();
  // The demo remembers nothing, so a reload on "Now" starts the pretend day again.
  if (wanted === 'now' && isDemo && !app.day && app.trip()) app.setDay(startDay(app.trip(), app.order, app.data.plan));
  // Nothing asked for: Home. "My day" or "Now" with no trip yet: My train, where a trip starts.
  const screen = Object.hasOwn(SCREENS, wanted) ? (canOpen(wanted) ? wanted : 'train') : 'home';
  if (wanted === 'way' && screen === 'train') history.replaceState(history.state, '', '#train');
  if (Object.hasOwn(LATER, wanted) && screen !== wanted) setTimeout(() => app.toast(t(LATER[wanted])), 0); // say why we are not there
  const moved = screen !== app.screen;
  app.screen = screen;
  app.entering = moved; // the line only lights up when you arrive on the screen
  if ($('sheet').open) $('sheet').close();
  draw();
  if (moved) app.cameAt = performance.now(); // so the second half of a double tap does nothing on the new screen
  app.entering = false;
  if (screen !== 'now') save('screen', screen); // where to come back to next time
  if (moved) { scrollTo(0, 0); $('phone').scrollTop = 0; $('main').scrollTop = 0; $('main').focus({ preventScroll: true }); }
}

// Where a visit with no #screen in the link begins. First time: Home, which says what this is.
// Back with a trip: where you were. The judges' stage shows a visitor's phone, so it starts on My train.
function firstScreen() {
  if (new URLSearchParams(location.search).has('room')) return 'train';
  const last = load('screen');
  if (['home', 'train'].includes(last) || (last === 'day' && app.trip())) return last;
  return app.trip() && !isDemo ? 'train' : 'home';
}

// Opened from a place's own link. The place leaves the address again, so a reload or "End my trip" does not bring it back.
function openGoal() {
  const url = new URL(location.href), id = url.searchParams.get('go');
  if (app.goal?.key && JSON.parse(app.goal.key)[1] < dubaiDate(now())) app.setGoal(null); // that trip is over
  if (id === null) return;
  url.searchParams.delete('go');
  history.replaceState(history.state, '', url);
  const place = app.data.places.find(p => p.id === id);
  const over = app.day && dubaiMinutes(now(), app.day.trip.date) > app.day.trip.depart + 240;
  if (over) app.setDay(null);
  if (!place || place.status === 'closed' || app.day) return; // a day already under way is not touched
  app.setGoal({ id, key: null });
  if (place.nearestStation && place.nearestStation !== app.form.station) { app.form.station = place.nearestStation; app.saveForm(); }
  if (!location.hash || location.hash === '#home') history.replaceState(history.state, '', '#way'); // not everybody comes by train
}

async function start() {
  if (!WAYS.includes(app.form.by) || app.form.by === 'train') app.form.by = '';
  const way = new URLSearchParams(location.search).get('by'); // car.html sends people here as drivers
  const was = load('form'); // the trip as you left it
  const wantedLang = new URLSearchParams(location.search).get('lang');
  setLanguage(wantedLang ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  buildScene($('view'));
  startDemo();
  addEventListener('online', () => { finishCancels(app); finishSends(app); }); // what could not be taken back, or sent, with no signal
  addEventListener('storage', event => { if (event.key === 'liwa.sent' && !isDemo) { app.sent = load('sent') ?? {}; app.redraw(); } }); // sent, or taken back, in another tab
  setInterval(() => { finishCancels(app); finishSends(app); }, 20000); // a phone on a train often says it is online when it is not
  leadDemo();
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    keepLang(language());
    draw();
    // the stage and the cafe board follow the phone, not just the other way round
    parent.postMessage({ type: 'lang', lang: language() }, '*');
  });
  addEventListener('message', event => {
    const lang = event.data?.lang;
    if (event.source === window || event.data?.type !== 'lang' || !['en', 'ar'].includes(lang)) return;
    setLanguage(lang);
    keepLang(lang);
    if (app.data) draw();
    if ($('sheet').open) app.redoSheet?.(); // an open sheet is written again in the new language
  });
  document.addEventListener('visibilitychange', rest);
  addEventListener('beforeprint', () => fillPaper(app)); // "Print" or "Save as PDF" gets the plan on one page
  addEventListener('hashchange', show);
  // clicking the dark area around a sheet closes it
  $('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close(); });
  $('sheet').addEventListener('close', () => { app.redoSheet = null; });

  try {
    app.data = await loadData();
    if (isDemo) app.data = withExample(app.data);
    bendPlan(app);
  } catch (error) {
    console.error(error);
    $('main').replaceChildren(el('section', { class: 'tray' }, el('p', {}, t('loadError')),
      el('button', { class: 'big', type: 'button', onclick: () => location.reload() }, t('retry'))));
    started(); // our own message is on screen
    return;
  }
  forgetOldVisits(app);
  followVisits(app);
  finishCancels(app); // cancelled with no signal last time
  finishSends(app);
  followOwners(app); // owners' Open, Busy or Closed today, before any plan is suggested
  followBackBy(app); // "I'll be back by": the countdown, and its call when the time is up
  findBoards(app); // who can be told "I'm coming": asked early, so the button is there when the plan is
  if (WAYS.includes(way) && !app.day) app.setWay(way);
  openGoal();
  if (app.day && !location.hash && dubaiMinutes(now(), app.day.trip.date) > app.day.trip.depart + 240) app.setDay(null); // long over: before the dates below look at it
  if (app.form.date < dubaiDate(now()) && !app.day) app.form.date = dubaiDate(now()); // an old trip
  if (!demoTrip && !app.day && tooLateToday(app.form)) app.form.date = addDays(app.form.date, 1);
  // only trains that run that day; but the same trip opened again keeps its times ("Plan from now", or typed)
  if (!app.day && (app.form.date !== was?.date || app.form.station !== was?.station)) app.fitTimes();
  if (app.day && !location.hash && dubaiMinutes(now(), app.day.trip.date) > app.day.trip.arrive - 60) location.replace('#now'); // you closed the app during your day: straight back to "Now"
  if (!location.hash) location.replace(`#${firstScreen()}`);
  if (app.form.arrive) app.sunTo(toMinutes(app.form.arrive));
  show();
  started();
}

// Once the first screen is up, save the app on the phone, so it works in the desert with no signal.
start().finally(() => navigator.serviceWorker?.register('sw.js').catch(() => {}));
