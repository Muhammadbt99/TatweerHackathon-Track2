// Screen 3, "Now": one glance on the day. It asks js/live.js what is happening, and shows it.
import { el, svgEl, icon } from './dom.js';
import { t, tripWords, dateText, lengthText, nextDayText, language } from './words.js';
import { dubaiMinutes } from './time.js';
import { now } from './clock.js';
import { statusAt, itsShut, markLeft, runLate, shutPlace, nextTrain, lastCallWhy } from './live.js';
import { taxiOf } from './rides.js';
import { callLink } from './messages.js';
import { time, nextDay } from './screen-day.js';
import { board } from './flaps.js';
import { needsCheck } from './planner.js';
import { goesBack } from './rules.js';
import { dune, palm } from './scene.js';
import { demoBar } from './demo.js';
import { boardNews, reviewAt, toReview, visitCame } from './coming.js';
import { ownerSays } from './owner-news.js';
import { foodLink, askLink, essentialsLink } from './screen-home.js';
import { alarmsSheet } from './sheets.js';
import { fillPaper } from './print.js';
import { savedNote } from './offline.js';
import { backByCard } from './back-by.js';
import { comeBackCard } from './come-back.js';
import { feedbackCard } from './feedback.js';
import { isDemo, storage } from './store.js';
import { makeSound } from './sound.js';

// "Leave now": a calm call as well as the buzz, only after somebody has tapped this page (browsers ask that),
// never inside the demo's frames. The same stored choice as "I'm coming"'s sound (js/coming.js).
const sound = makeSound({ name: 'app', start: true, storage: isDemo ? null : storage(), framed: globalThis.top !== globalThis });
sound.listen();
import { batteryLink, driverLink, emergencyCard, missCard, phrasesLink, stuckCard } from './help.js';

let ticking = 0, wake = () => {};
let late = null; // the last "running late": { before, after }, so one tap undoes it

let shutNow = null; // the last "it's shut": { before, order, goal, after, got }, so one tap undoes it

export const nowSky = () => null;

export function nowScreen(app) {
  const root = el('div', { class: 'now' });
  const words = el('div', { class: 'now-words', role: 'status' });
  const count = board(), spoken = el('span', { class: 'sr', role: 'timer' });
  const rows = el('ol', { class: 'rows' }), buttons = el('div', { class: 'now-buttons' }), shutBox = el('div', { class: 'now-shut', role: 'status' });
  // Ways to keep the plan when the app is closed or the phone is flat. Not part of the redraw below.
  const alarms = el('button', { class: 'plain', type: 'button', onclick: () => alarmsSheet(app) }, icon('clock'), t('alarms'));
  const printIt = el('button', { class: 'plain', type: 'button', onclick: () => { fillPaper(app); window.print(); } }, icon('print'), t('printPlan'));
  const endIt = el('button', { class: 'plain', type: 'button', onclick: () => app.endTrip() }, icon('close'), t('tripEnd'));
  const keep = el('div', { class: 'now-keep' }, el('div', {}, alarms, printIt, endIt), savedNote());
  // "Did this plan help?", once you are on the train home or the day is over
  const ask = el('div', { class: 'now-ask' });
  const comeBack = el('div', { class: 'now-ask' }); // the day is over: the places they went to
  const howWasIt = el('div', { class: 'now-review' }); // a place that marked you as here asks how it was
  const asked = new Set();
  const { trip } = app.day, rail = !trip.by, word = (key, vars) => tripWords(trip, key, vars);
  const miss = rail && missCard(app), drive = trip.by !== 'car' && driverLink(app); // whoever drives needs neither
  const sand = app.day.stops.some(stop => app.data.places.find(p => p.id === stop.id)?.kind === 'dunes'), stuck = (trip.by === 'car' || sand) && stuckCard();
  root.append(...[words, el('div', { class: 'board' }, count.node, spoken, rows), backByCard(), buttons, shutBox, howWasIt, el('div', { class: 'now-links' }, [foodLink(`food.html?station=${app.form.station}&lang=${language()}`), essentialsLink(app), drive, phrasesLink(app), !['car', 'tour'].includes(trip.by) && batteryLink(app)].filter(Boolean)), askLink(), ask, comeBack, miss, stuck, emergencyCard(app), keep, landscape()].filter(Boolean));
  const demo = demoBar(app, () => update());
  if (demo) root.append(demo);

  let last = '';
  const minutesNow = () => dubaiMinutes(now(), app.day.trip.date);

  function update() {
    const s = statusAt(app.day, minutesNow());
    const { phase } = s;
    showCount(s);
    // calendar alarms only help before it is time to leave for the train; paper needs places to print
    alarms.hidden = !app.day.stops.length || minutesNow() >= app.day.leaveBy;
    keep.hidden = phase === 'gone';
    if (drive) drive.hidden = keep.hidden;
    if (miss && ['miss', 'gone'].includes(phase)) miss.open = true; // the train is at risk or gone: what to do now
    const after = phase === 'returning' || phase === 'gone'; // heading back to the train, or the day is over
    if (after && !ask.firstChild && !isDemo) ask.append(feedbackCard(app.day.trip) ?? '');
    if (!after) ask.replaceChildren();
    if (phase === 'gone' && !comeBack.firstChild) comeBack.append(comeBackCard(app) ?? '');
    if (phase !== 'gone') comeBack.replaceChildren();
    for (const id of toReview(app)) if (!asked.has(id)) { asked.add(id); howWasIt.append(reviewAt(app, id)); } // each asks once, and its thank you stays
    printIt.hidden = !app.day.stops.length;
    // the rest only needs redrawing when something really changed
    const said = app.day.stops.filter(stop => stop.leave > minutesNow()).map(stop => ({ id: stop.id, ...ownerSays(app, stop.id) })).filter(x => ['busy', 'closed'].includes(x.status));
    const key = JSON.stringify([bigWords(s), s.leg, s.riding, app.day, app.sent, said]);
    if (key === last) return;
    if (phase === 'leave' && last && navigator.userActivation?.hasBeenActive) { navigator.vibrate?.(200); sound.play('leave'); }
    last = key;
    document.body.dataset.phase = phase;
    words.replaceChildren(
      el('h1', {}, ['miss', 'gone'].includes(s.phase) ? word(`phase.${s.phase}`) : t(`phase.${bigWords(s)}`)),
      el('p', {}, underneath(s)));
    rows.replaceChildren(...rowsFor(s));
    buttons.replaceChildren(...boardNews(app), ...buttonsFor(s).filter(Boolean));
    shutBox.replaceChildren(...said.map(x => el('div', { class: 'shut-card cafe-says' }, el('strong', {}, t(x.status === 'closed' ? 'ownerSays.isClosed' : 'ownerSays.isBusy', { place: app.placeName(x.id) })),
      x.note && el('q', { dir: 'auto' }, x.note))), ...shutCard(s));
  }

  // At a locked door: one tap finds the next place that is open and still gets you to your train.
  function shutCard(s) {
    const shut = shutNow?.after === app.day && shutNow;
    const out = [];
    if (shut && s.phase !== 'gone') {
      const { got, before, order, goal } = shut, place = app.data.places.find(p => p.id === got.instead);
      const undo = () => { shutNow = null; app.setOrder(order); app.setGoal(goal); app.setDay(before); update(); focusShut(); };
      out.push(el('div', { class: 'shut-card' },
        el('strong', {}, place ? t('shut.go', { place: app.placeName(place.id) }) : app.day.stops.length > app.day.left - 1 ? t('shut.on') : word('shut.train')),
        el('span', {}, [place && t('drive', { n: got.drive }), word('shut.leave', { time: time(app.day.leaveBy) })].filter(Boolean).join(' · ')),
        got.dropped.length > 0 && el('span', {}, t('tookOut', { place: got.dropped.map(id => app.placeName(id)).join(' + ') })),
        el('div', {},
          place?.phone && el('a', { class: 'plain', href: callLink(place.phone) }, icon('phone'), t(needsCheck(place) ? 'checkOpen' : 'call')),
          el('button', { class: 'plain', type: 'button', onclick: undo }, t('shut.undo')))));
    }
    const at = shutPlace(app.day, minutesNow());
    const door = at && app.data.places.find(p => p.id === at)?.kind !== 'dunes'; // a dune is never shut
    if (door && s.phase === 'plenty' && !visitCame(app, at)) out.push(el('button', { class: 'plain shut-ask', type: 'button', onclick: findOther }, icon('swap'), t('shut.ask', { place: app.placeName(at) })));
    return out;
  }
  const focusShut = () => shutBox.querySelector('button')?.focus();
  function findOther() {
    const before = app.day, { order, goal } = app, got = itsShut(before, minutesNow(), app.data.plan);
    if (!got) return;
    app.setOrder(order.flatMap(id => (id !== got.shut ? [id] : got.instead ? [got.instead] : [])));
    if (goal?.id === got.shut) app.setGoal(null); // or the next plan would put it back
    app.setDay(got.day);
    shutNow = { before, order, goal, after: got.day, got };
    update();
    focusShut();
  }

  function bigWords(s) {
    if (s.phase === 'plenty' && s.riding) return 'returning';      // "On your way"
    if (s.phase === 'before' && s.target - minutesNow() > 60) return 'early'; // "All set"
    return s.phase;
  }

  function showCount({ phase, target, trainAt }) {
    const to = phase === 'miss' ? trainAt : target;
    const left = Math.max(0, Math.round((to - minutesNow()) * 60)); // seconds
    if (left >= 86400) count.set(Math.floor(left / 86400), Math.floor(left / 3600) % 24, [t('days'), t('hours')]);
    else if (left >= 3600) count.set(Math.floor(left / 3600), Math.floor(left / 60) % 60, [t('hours'), t('minutes')]);
    else count.set(Math.floor(left / 60), left % 60, [t('minutes'), t('seconds')]);
    const say = lengthText(left / 60);
    if (spoken.textContent !== say) spoken.textContent = say;
  }

  const gates = () => (rail && app.data.gatesClose ? ` ${t('gates', { time: time(app.day.trip.depart - app.data.gatesClose) })}` : '');

  // The line under the big words.
  function underneath(s) {
    if (s.phase === 'before') return dateText(app.day.trip.date); // the time is on the board just below
    if (['miss', 'returning', 'stay'].includes(s.phase)) {
      const after = nextDayText(s.trainAt); // a train after midnight is the next day's
      return word('trainAt', { time: time(s.trainAt) + (after && ` (${after})`) }) + '.' + gates();
    }
    if (s.phase === 'gone') return !rail || following() ? '' : t('noNextTrain');
    const why = s.to === null && s.target < app.day.leaveBy && lastCallWhy(app.day, app.data.plan);
    if (why) return t(why === 'dark' ? 'leaveDark' : 'leaveCloses', { place: app.placeName(s.from), time: time(s.target) });
    return s.from ? t('leavePlace', { place: app.placeName(s.from), time: time(s.target) }) : word('leaveStation', { time: time(s.target) });
  }

  function following() {
    const { trip } = app.day;
    return nextTrain(app.data.trains, trip.station, trip.date, Math.max(minutesNow(), trip.depart));
  }

  // Every place still ahead, the time to leave for the train, and the train itself. Or the next train, if this one is lost.
  function rowsFor(s) {
    const { day } = app;
    const row = (at, text, cls = '') => el('li', { class: cls }, el('span', { class: 'at' }, time(at)), el('span', {}, text, nextDay(at)));
    const another = rail && ['miss', 'gone'].includes(s.phase) && following();
    const anotherRow = another && row(another.at, t('nextTrain'), s.phase === 'gone' ? 'key' : '');
    if (s.phase === 'gone') return [anotherRow].filter(Boolean);
    if (s.phase === 'miss') return [row(day.trip.depart, word('trainHome'), 'key'), anotherRow].filter(Boolean);
    const before = s.phase === 'before';
    // The highlight follows the next real step: arrive, then each place, then the train.
    const nextKey = !before && s.leg < day.stops.length ? 'key' : '';
    const leaveKey = !before && s.leg >= day.stops.length ? 'key' : '';
    return [
      before && row(day.trip.arrive, word('arriveHere'), 'key'),
      ...day.stops.slice(s.leg).map((x, i) => row(x.begin, app.placeName(x.id), i ? '' : nextKey)),
      !['returning', 'stay'].includes(s.phase) && day.stops.length > 0 && row(day.leaveBy, word('leaveForTrain'), leaveKey),
      (goesBack(trip) || !day.stops.length) && row(day.trip.depart, word('trainHome')),
    ].filter(Boolean);
  }

  function buttonsFor(s) {
    const taxi = taxiOf(app.data.rides, app.day.trip.station);
    const press = (word, name, action, cls = 'second') => el('button', { class: cls, type: 'button', onclick: action }, name && icon(name), t(word));
    const call = cls => taxi?.phone && !['car', 'tour'].includes(trip.by) && el('a', { class: cls, href: callLink(taxi.phone) }, icon('phone'), t('callRide'));
    const callRail = cls => rail && app.data.railPhone && el('a', { class: cls, href: callLink(app.data.railPhone) }, icon('phone'), t('callRail'));
    const left = cls => press('weLeft', null, () => {
      const day = markLeft(app.day, minutesNow(), app.data.plan), out = day.skipped.slice(app.day.skipped.length);
      app.setDay(day);
      if (out.length) app.toast(t('tookOut', { place: out.map(id => app.placeName(id)).join(' + ') })); // left too late for these
      update();
    }, cls);
    const lateNow = press('runLate', null, () => {
      const got = runLate(app.day, minutesNow(), app.data.plan);
      late = got.moved ? { before: late?.after === app.day ? late.before : app.day, after: got.day } : late;
      app.setDay(got.day);
      app.toast(!got.moved ? word('cannotMove', { time: time(got.day.leaveBy) })
        : got.dropped.length ? t('tookOut', { place: got.dropped.map(id => app.placeName(id)).join(' + ') }) : t('moved'));
      update();
    });
    // pressed it by mistake, or caught up: the times from before
    const undo = late?.after === app.day && press('undoLate', null, () => { app.setDay(late.before); late = null; app.toast(t('undone')); update(); });
    const end = press('endDay', null, () => { app.setDay(null); app.go('train'); });
    if (s.phase === 'gone') return [callRail('big'), call('second'), end];
    if (s.phase === 'miss') return [call('big'), s.leg <= app.day.stops.length && left('second'), callRail('second')];
    // pressed "we've left" by mistake? "Not yet" brings the warnings back
    const notYet = press('notYet', null, () => { app.setDay({ ...app.day, left: app.day.stops.length }); update(); });
    if (s.phase === 'returning') return app.day.stops.length ? [notYet, callRail('second')] : [callRail('second')];
    if (s.phase === 'stay') return [callRail('second'), end];
    // once the cafe has marked them here, "running late" is no longer the right message
    const here = visitCame(app, s.from) || visitCame(app, s.to);
    const maybeLate = here ? null : lateNow;
    if (s.phase === 'before') return [lateNow, undo];
    if (s.phase === 'plenty') return s.riding ? [maybeLate, undo].filter(Boolean) : [left('big'), call('second'), maybeLate, undo].filter(Boolean); // no "we've left" before you get there
    return [left('big'), call('second'), maybeLate, undo].filter(Boolean);
  }

  clearInterval(ticking);
  ticking = setInterval(() => { if (root.isConnected) update(); else clearInterval(ticking); }, 1000);
  wake = () => { if (root.isConnected) update(); };
  // `last` is still empty, so this first call draws everything
  queueMicrotask(update);
  return root;
}

// The phone may have slept for hours. The moment you look again, the time must be right.
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

// Dark dunes and palms along the bottom, tinted by the colour of the moment.
function landscape() {
  return svgEl('svg', { class: 'landscape', viewBox: '0 0 400 130', preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' },
    svgEl('g', { class: 'far' }, dune(-120, 420, 30, 132, 'd'), dune(180, 380, 50, 132, 'd')),
    svgEl('g', { class: 'near' }, palm(318, 118, .46), palm(344, 122, .34, -1), dune(-60, 360, 88, 132, 'd'), dune(200, 340, 104, 132, 'd')));
}
