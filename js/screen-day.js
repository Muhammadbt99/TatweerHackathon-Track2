// Screen 2, "My day": the plan, drawn as a train line on a ticket.
import { el, icon } from './dom.js';
import { language, t, tripWords, pick, dateText, lengthText, leaveByText, nextDayText, peopleText } from './words.js';
import { clockText, closing, dubaiDate, dubaiMinutes, time } from './time.js';
import { now } from './clock.js';
import { RULES, backEarly, byRoad, goesBack, leastEarly, startOf } from './rules.js';
import { bestSubset, busierDay, comfyPlan, festivalFix, lastTrainNote, mustBeBack, needsCheck, tripWarnings, whyStop, homeArrives } from './planner.js';
import { driveEstimate, taxiEstimate } from './rides.js';
import { dayCost } from './cost.js';
import { isDayOf, lastCallWhy, startDay } from './live.js';
import { callLink, canWrite, sharePlan } from './messages.js';
import { remember } from './trips.js';
import { weatherBox } from './forecast.js';
import { heart } from './saved.js';
import { sunsetButton, sunsetLine, sunsetStay } from './sunset-day.js';
import { sandCard } from './before-sand.js';
import { eatSheet, placeRows, placesSheet, ridesSheet, tellSheet } from './sheets.js';
import { canTell, comingRow, lostVisits } from './coming.js';
import { reviewLine } from './reviews.js';
import { newsAge, ownerSays } from './owner-news.js';
import { fillPaper } from './print.js';
import { isDemo } from './store.js';

let open = null; // which stop has its buttons showing

// Times read left to right even inside Arabic, so we wrap them in invisible "keep this order" marks.
export { time };
// A small "next day" tag beside a time after midnight (outside the time, so it reads in its own language), or nothing.
export const nextDay = minutes => (nextDayText(minutes) ? el('small', { class: 'next-day' }, nextDayText(minutes)) : null);
export const span = ({ low, high }) => `\u2066${low}\u2060–\u2060${high}\u2069`; // and a price never splits over two lines

// After a redraw, put the keyboard back where it was.
const focusOpener = id => document.querySelector(`[data-opener="${id}"]`)?.focus({ preventScroll: true });

// Once the day has started, its own times are the true ones: "running late" moved them.
const onNow = app => isDayOf(app.day, app.trip(), app.order);
function planOf(app) {
  const plan = comfyPlan(app.trip(), app.order, app.data.plan);
  if (!plan.ok || !onNow(app)) return plan;
  const { day } = app, drive = new Map(plan.stops.map(s => [s.id, s.drive]));
  return { ...plan, stops: day.stops.map(s => ({ ...s, drive: drive.get(s.id) })), leaveBy: day.leaveBy, back: day.back,
    spare: Math.max(0, mustBeBack(day.trip) - day.back) };
}

// When an owner said something, as a time of day in the UAE.
const saidAt = ms => time(Math.floor(dubaiMinutes(ms, dubaiDate(ms))));

// An owner's short line: their own words, always as text, in whichever language they wrote it.
const ownerNote = note => note && el('p', { class: 'owner-note' }, el('q', { dir: 'auto' }, note));

// Under a stop: what its owner said about today on their board, if anything. "Closed today" is never
// here, because a closed place is not in the plan: the stub says it, with a way to take it out.
function ownerLine(app, place) {
  const said = ownerSays(app, place.id);
  if (!said || said.status === 'closed') return null;
  const open = said.status === 'open';
  return el('div', { class: `owner-says ${said.status}` },
    el('p', {}, icon(open ? 'check' : 'clock'), el('span', {}, t(open ? 'ownerSays.isOpen' : 'ownerSays.isBusy', { place: pick(place.name) }),
      el('small', {}, t('ownerSays.saidAt', { time: saidAt(said.at) })))),
    ownerNote(said.note));
}

// Only where our data says so, and never the made-up demo cafe. Unknown (null) is never "local".
// a business whose owner asked to be listed counts in the day's local businesses too
const isLocalBusiness = place => isLocal(place) || (place?.ownerAgreed === true && !place.example);
export const isLocal = place => place?.localOwned === true && !place.example;

// festivalFix(), knowing what time it is when the trip is today.
export function fixFor(app, trip) {
  const minute = dubaiMinutes(now(), trip.date);
  return festivalFix(trip, app.data.trains, app.data.plan, minute >= 0 && minute < 1440 ? minute : null);
}

// "No time for the festival with these trains", and the trains that would leave time for it.
// `fix` comes from festivalFix(); `use` changes the trains.
export function festivalNote(trip, fix, use, needs = null) {
  const say = fix.depart == null ? tripWords(trip, 'festNoTrain')
    : fix.arrive == null ? t('festTakeHome', { time: time(fix.depart) })
      : t('festTakePair', { arrive: time(fix.arrive), depart: time(fix.depart) });
  return el('div', { class: 'notice fest' }, icon('festival'),
    el('div', {}, el('p', {}, el('strong', {}, t('festNoFit')), ' ', needs && `${t('festNeeds', { need: lengthText(needs.need) })} `, say),
      fix.depart != null && el('button', { class: 'plain', type: 'button', onclick: () => use(fix) },
        fix.arrive == null ? t('festUseHome', { time: time(fix.depart) }) : t('festUsePair'))));
}

// A taxi range minus another: "about Dh 70–90 more". null if either is unknown.
const costGap = (more, less) => more && less && { low: Math.max(0, more.low - less.low), high: Math.max(0, more.high - less.high) };

// Why a stop is here, in a few words: "Lunch here · Local business".
const why = ({ key, time: at }) => ({
  lunch: () => t('whyLunch'), dinner: () => t('whyDinner'), local: () => t('whyLocal'), daylight: () => t('whyDaylight'),
  openUntil: () => t('whyOpen', { time: closing(at, language()) }),
})[key]();

// The poster: the one time that matters, as big as it goes.
export function daySky(app) {
  const plan = planOf(app), trip = app.trip();
  if (!app.order.length) return el('p', { class: 'sky-big in' }, t('nothing'));
  if (!plan.ok) return el('p', { class: 'sky-big in' }, problemText(app, plan.problems[0]));
  return [
    el('p', { class: 'sky-small' }, leaveByText(trip, time(trip.depart))),
    el('p', { class: 'sky-huge in' }, time(plan.leaveBy)),
  ];
}

function problemText(app, problem) {
  if (problem.type === 'closed') return t('closedInPlan', { place: app.placeName(problem.id) });
  if (problem.type === 'unknownDrive') return t('unknownInPlan', { place: app.placeName(problem.id) });
  return t('tooLong');
}

// Festival events on the trip's date: names only, as no times are published (data/places.json, events).
export const eventNames = (app, station, date) => [...new Set((app.data.events ?? [])
  .filter(e => (!e.station || e.station === station) && date >= e.from && date <= e.to)
  .map(e => pick(e.name)))];

// Nothing when these trains leave no time for the festival: the events are all there.
export function eventsOn(app, trip) {
  if (fixFor(app, trip)) return null;
  const names = eventNames(app, trip.station, trip.date);
  return names.length ? el('section', { class: 'events' }, el('h2', {}, t('eventsTitle')), el('ul', {}, names.map(n => el('li', {}, n)))) : null;
}

export function dayScreen(app) {
  const trip = app.trip(), plan = planOf(app);
  const byId = new Map(app.data.places.map(p => [p.id, p]));
  const change = order => { open = null; app.setOrder(order); app.redraw(); document.getElementById('main').focus({ preventScroll: true }); };

  // --- the stub at the top of the ticket ---
  function stub() {
    const line = el('p', { class: 'stub-line' }, icon(trip.by ?? 'train'), app.stationName(), ' · ', dateText(trip.date));
    const warnings = [...tripWarnings(trip, app.data.trains).map(key => el('p', { class: 'late' }, icon('clock'), key === 'overnight' ? tripWords(trip, key) : t(key))), ...ownerNews()];
    if (!app.order.length) {
      return el('section', { class: 'stub' }, line, ...warnings, el('p', {}, tripWords(trip, 'nothingMore')),
        el('button', { class: 'plain', type: 'button', onclick: () => app.go('train') }, t('changeTrain')));
    }
    if (!plan.ok) {
      const best = bestSubset(trip, app.order, app.data.plan);
      const dropped = best?.dropped ?? app.order;
      const names = dropped.map(id => app.placeName(id)).join(' + ');
      // a place that said "Closed today" already has its own line and button above
      const saidClosed = dropped.every(id => ownerSays(app, id)?.status === 'closed');
      return el('section', { class: 'stub' }, line, ...warnings,
        !saidClosed && el('button', { class: 'plain', type: 'button', onclick: () => change(best?.order ?? []) }, icon('close'), t('dropIt', { place: names })));
    }
    const cost = taxiEstimate(trip, plan, app.data.rides, app.data.drives);
    const whole = dayCost(trip, plan, app.data); // it counts the taxis too, so their price is said once
    return el('section', { class: 'stub' }, line, ...warnings,
      onNow(app) && el('p', { class: 'day-on' }, icon('check'), dubaiDate(now()) < trip.date ? tripWords(trip, 'dayReady', { date: dateText(trip.date), time: time(trip.arrive) }) : t('dayOn')),
      helps(),
      tollNote(),
      (goesBack(trip) || (cost && !whole)) && el('div', { class: 'stub-facts' },
        goesBack(trip) && el('p', {}, plan.spare > 0 ? t('spare', { time: lengthText(plan.spare) }) : t('noSpare')),
        cost && !whole && el('p', {}, t(cost.cars > 1 ? 'taxisMany' : 'taxis', { cars: cost.cars, cost: span(cost) }), el('small', {}, t('estimate')))),
      costBox(whole),
      choice(cost));
  }

  // The cost of the day: train there and back, taxis, entry. Only what we can back up; food is left out.
  function costBox(c) {
    if (!c) return null;
    const dh = n => `\u2066${n}\u2069`;
    return el('details', { class: 'cost' },
      el('summary', {}, t('cost.title', { people: peopleText(c.people) }), ' ',
        el('strong', {}, t('cost.total', { cost: dh(c.low) }))),
      el('ul', {},
        el('li', {}, t('cost.train', { fare: dh(c.fare), cost: dh(c.train) })),
        c.taxi && el('li', {}, t('cost.taxi', { cost: span(c.taxi) })),
        c.entry > 0 && el('li', {}, t('cost.entry', { cost: dh(c.entry) }))),
      el('p', { class: 'quiet' }, t('cost.note')));
  }

  function tollNote() {
    const toll = app.data.fares?.toll;
    if (!toll || !byRoad(trip)) return null;
    const cost = toll.perCrossing * toll.bridgeCrossings * 2;
    return el('p', { class: 'toll-note' }, icon('car'), t('toll.note', { cost: toll.perCrossing }));
  }

  function ownerNews() {
    const closed = app.order.filter(id => ownerSays(app, id)?.status === 'closed').map(id => {
      const name = app.placeName(id);
      const remove = () => { change(app.order.filter(x => x !== id)); app.toast(t('ownerSays.removed', { place: name })); };
      return el('div', { class: 'notice owner-says closed' }, icon('close'),
        el('div', {}, el('p', {}, el('strong', {}, t('ownerSays.isClosed', { place: name }))),
          ownerNote(ownerSays(app, id).note),
          el('button', { class: 'plain', type: 'button', onclick: remove }, t('ownerSays.remove'))));
    });
    const age = newsAge();
    const old = age !== null && app.order.some(id => ownerSays(app, id))
      && el('p', { class: 'owner-age' }, icon('clock'), t('ownerSays.old', { time: lengthText(age) }));
    return [...closed, old].filter(Boolean);
  }

  function helps() {
    const places = plan.stops.map(s => byId.get(s.id));
    const local = places.filter(isLocalBusiness);
    if (!local.length) return null;
    const stories = local.filter(p => p.localStory).map(p => el('p', { class: 'local-story' }, pick(p.localStory)));
    return el('div', { class: 'helps' },
      el('p', {}, icon('shop'), el('span', {}, local.length === 1 ? t('localCountOne') : t('localCount', { n: local.length }))),
      ...stories);
  }

  // New trains from the festival note: plan the day again for them.
  function useTrains({ arrive, depart }) {
    if (arrive != null) { app.form.arrive = clockText(arrive); app.sunTo(arrive); }
    app.form.depart = clockText(depart);
    app.saveForm();
    open = null;
    app.keepPlan();
    app.redraw();
    document.getElementById('main').focus({ preventScroll: true });
  }

  // When we chose a day with less driving, offer the busier one, and the other way round.
  function choice(cost) {
    const b = busierDay(trip, app.data.plan), now = app.order.join();
    if (!b || (now !== b.plan.order.join() && now !== b.other.order.join())) return null;
    const busy = now === b.plan.order.join();
    const otherCost = taxiEstimate(trip, busy ? b.other : b.plan, app.data.rides, app.data.drives);
    const gap = busy ? costGap(otherCost, cost) : costGap(cost, otherCost);
    const extra = lengthText(b.extra);
    const say = !busy ? t('leanerDay', { time: extra })
      : b.meal ? t(b.meal === 'lunch' ? 'busierLunch' : 'busierDinner', { place: app.placeName(b.at), time: extra })
        : b.adds.length ? t('busierPlaces', { places: b.adds.map(id => app.placeName(id)).join(' + '), time: extra })
          : t('busierOrder', { time: extra });
    return el('div', { class: 'notice choice' }, icon('car'),
      el('div', {}, el('p', {}, say, gap && el('small', {}, t(busy ? 'taxiMore' : 'taxiLess', { cost: span(gap) }))),
        el('button', { class: 'plain', type: 'button', onclick: () => change(busy ? b.other.order : b.plan.order) }, t(busy ? 'useBusier' : 'useLeaner'))));
  }

  // --- the stops on the line ---
  let count = 0;
  const row = (kind, { at = '', node, body, more }) => el('li', { class: `stop ${kind}`, style: `--i:${count++}` },
    el('span', { class: 'at' }, at === '' ? '' : time(at)),
    el('span', { class: 'node' }, node && icon(node)),
    el('div', { class: 'what' }, ...[body].flat().slice(0, 1), at !== '' && nextDay(at), ...[body].flat().slice(1)), // the tag sits under the heading
    more);

  const ride = minutes => minutes > 0 && row('ride', { node: 'car', body: t(trip.by === 'bus' ? 'byTaxi' : 'drive', { n: minutes }) });

  // The round "..." button that opens the buttons for one stop.
  const opener = (id, label) => el('button', { class: 'opener', type: 'button', 'aria-expanded': String(open === id), 'aria-label': label,
    onclick: () => { open = open === id ? null : id; app.redraw(); focusOpener(id); }, 'data-opener': id }, icon('dots'));

  const tool = (name, word, action, off = false) =>
    el('button', { class: 'tool', type: 'button', disabled: off, onclick: action }, icon(name), t(word));

  // When "Now" will say to leave the last place, if that is before the train needs it and later than the plan.
  function startDayCall(stop) {
    const day = onNow(app) ? app.day : startDay(trip, app.order, app.data.plan), why = lastCallWhy(day, app.data.plan);
    return why && day.lastCall > stop.leave ? { why, at: day.lastCall } : null;
  }

  // No place in this day has a live board: "I'm coming" can still be tried with the example cafe. Below the day, not
  // inside a stop, so nobody thinks they are telling that place.

  function placeRow(stop, i) {
    const place = byId.get(stop.id), at = app.order.indexOf(stop.id);
    const swapWith = j => { const order = [...app.order]; [order[at], order[j]] = [order[j], order[at]]; app.setOrder(order); app.redraw(); focusOpener(stop.id); };
    const from = i ? plan.stops[i - 1].id : startOf(trip);
    const taxi = !['car', 'tour'].includes(trip.by) && driveEstimate(trip, app.data.rides, app.data.drives, from, stop.id, stop.arrive);
    const late = lastTrainNote(trip, plan, i, app.data.trains, app.data.plan);
    // the note about the last train already says when it closes
    // ...and "local" only from the "Locally owned" flag, which never marks the made-up demo cafe
    // the last place of the day: you may stay on, until it closes or gets dark
    const sunset = sunsetLine(app, stop.id);
    const called = plan.ok && !sunset && i === plan.stops.length - 1 ? startDayCall(stop) : null;
    const reasons = plan.ok ? whyStop(trip, plan, i, app.data.plan)
      .filter(r => ((late === null && !sunset) || r.key !== 'openUntil') && r.key !== 'local'
        && (r.key !== 'dinner' || [0, 1440].some(d => stop.begin < 1260 + d && stop.leave > 1110 + d))) : []; // the last stop can run on to dinner, but not beside "until 17:08"
    const tell = canWrite(place) && !canTell(app, place) // its own screen is better than a call
      && el('button', { class: 'tell', type: 'button', onclick: () => tellSheet(app, place, stop.begin) }, icon(place.whatsapp || !place.phone ? 'chat' : 'phone'), t('tell'));
    return row('place', {
      at: stop.begin, node: place.kind,
      body: [
        el('h2', {}, pick(place.name)),
        el('p', { class: 'sub' }, t('until', { time: time(stop.leave) }),
          isLocal(place) && el('span', { class: 'flag good local' }, t('localOwned')),
          stop.begin - stop.arrive > RULES.maxWait && el('span', { class: 'flag' }, t('opensAt', { time: time(stop.arrive) })),
          needsCheck(place) && el('span', { class: 'flag' }, t('checkOpen'))),
        ownerLine(app, place),
        reviewLine(stop.id),
        sunset && el('p', { class: 'why' }, sunset),
        reasons.length > 0 && el('p', { class: 'why' }, reasons.map(r => (r.key === 'lunch' || r.key === 'dinner') && place.kind === 'cafe' ? t(r.key === 'lunch' ? 'askLunch' : 'askDinner') : why(r)).join(' · ')),
        place.kind === 'dunes' && stop.leave - stop.begin >= 120 && el('p', { class: 'why' }, t('longOutdoors')),
        called && el('p', { class: 'why' }, t(called.why === 'dark' ? 'untilDark' : 'untilClose', { time: closing(called.at, language()) })),
        late !== null && el('p', { class: 'late' }, icon('clock'), t('lastTrainNote', { close: closing(late, language()), time: time(trip.depart) })),
        comingRow(app, place), // first: the tap that tells the place's own screen
        tell,
      ].filter(Boolean),
      more: [
        !place.example && heart(stop.id, place.name),
        opener(stop.id, t('edit', { place: pick(place.name) })),
        open === stop.id && el('div', { class: 'more' },
          el('p', {}, pick(place.what)),
          place.history && el('p', { class: 'history' }, el('strong', {}, t('historyLabel')), ' ', pick(place.history)),
          !place.hours && place.hoursNote && el('p', {}, pick(place.hoursNote)),
          el('p', { class: 'steps' }, t('steps'), place.phone && [' ', el('a', { class: 'link', href: callLink(place.phone) }, t('stepsAsk'))]),
          taxi && el('p', {}, t('taxiThere', { cost: span(taxi) })),
          el('div', { class: 'tools' },
            tool('up', 'earlier', () => swapWith(at - 1), at === 0),
            tool('down', 'later', () => swapWith(at + 1), at === app.order.length - 1),
            tool('swap', 'swap', () => placesSheet(app, change, at)),
            tool('close', 'remove', () => { if (app.goal?.id === stop.id) app.setGoal(null); change(app.order.filter(x => x !== stop.id)); }))),
      ],
    });
  }

  function backRow() {
    const before = backEarly(trip);
    const move = by => { app.form[trip.by ? 'busBefore' : 'backBefore'] = before + by; app.saveForm(); app.redraw(); focusOpener('back'); };
    return row('back', {
      at: trip.depart - before, node: 'clock',
      body: [
        el('h2', {}, tripWords(trip, 'backAt')),
        el('p', { class: 'sub' }, tripWords(trip, 'before', { n: before })),
      ],
      more: [
        opener('back', t('edit', { place: tripWords(trip, 'backAt') })),
        open === 'back' && el('div', { class: 'more tools' },
          tool('up', 'sooner', () => move(10), before + 10 > RULES.backBeforeMax),
          tool('down', 'later10', () => move(-10), before - 10 < leastEarly(trip))),
      ],
    });
  }

  const sunsetOne = plan.ok && !onNow(app) && sunsetButton(app, trip);
  const addRow = () => row('add', {
    node: 'plus',
    body: [
      plan.ok && plan.spare >= RULES.stillTime && plan.stops.length > 0 && el('p', { class: 'sub' }, t('stillTime', { time: lengthText(plan.spare) })),
      fits.length > 0 && el('button', { class: 'plain', type: 'button', onclick: () => placesSheet(app, change) }, t('add')),
      sunsetOne,
    ].filter(Boolean),
  });

  // Only offer "Add a place" while at least one more place fits in the day.
  const fits = plan.ok ? placeRows(app, change, { fitting: 6 }) : [];

  const gets = homeArrives(trip, app.data.trains);
  const stops = el('ol', { class: `route${app.entering ? ' arriving' : ''}` },
    row('train', { at: trip.arrive, node: trip.by ?? 'train', body: [el('h2', {}, tripWords(trip, 'trainArrives')), trip.by && el('p', { class: 'sub' }, app.startName(trip.start))].filter(Boolean) }),
    plan.stops.flatMap((stop, i) => [ride(stop.drive), placeRow(stop, i)]),
    (fits.length > 0 || sunsetOne) && addRow(),
    plan.stops.length > 0 && plan.ok && row('leave', { at: plan.leaveBy, node: 'go', body: [el('h2', {}, tripWords(trip, 'leaveForTrain')),
      tripWarnings(trip, app.data.trains).includes('overnight') && goesBack(trip) && el('p', { class: 'sub' }, tripWords(trip, 'fromLast', { place: app.placeName(plan.stops.at(-1).id), time: time(mustBeBack(trip)) }))].filter(Boolean) }),
    plan.stops.length > 0 && ride(plan.driveBack),
    ...(!goesBack(trip) ? [] : [backRow(),
    row('train', { at: trip.depart, node: trip.by ?? 'train', body: [el('h2', {}, tripWords(trip, 'trainHome')), gets !== null && el('p', { class: 'sub' }, t('inCity', { time: time(gets) }))].filter(Boolean) })]));

  const ready = plan.ok && plan.stops.length > 0;
  const dunes = plan.stops.map(s => byId.get(s.id)).find(p => p.kind === 'dunes');
  const fix = ready && fixFor(app, trip);
  const top = stub();
  top.append(...lostVisits(app));
  // On a wide screen, the places that would fit are listed beside the day, to add with one press
  // (css/desk.css; on a phone the "Add a place" sheet does the same).
  const addList = fits.length > 0 && el('section', { class: 'add-list', 'aria-labelledby': 'add-list-title' },
    el('h2', { id: 'add-list-title' }, t('desk.addTitle')), el('ul', { class: 'picks' }, fits));
  return el('div', { class: 'day' },
    top,
    el('section', { class: 'ticket' }, stops,
      !isDemo && plan.stops.some(s => byId.get(s.id).ownerAgreed !== true) && el('p', { class: 'not-joined' }, t('notJoined'))),
    fix && festivalNote(trip, fix, useTrains), // the reason is on My train, where the trains are picked
    addList,
    eventsOn(app, trip),
    weatherBox(trip.date),
    (trip.by === 'car' || dunes) && sandCard({ place: dunes?.name, id: dunes?.id, drives: trip.by === 'car', day: trip.date, home: trip.depart }),
    el('div', { class: 'actions' },
      !['car', 'tour'].includes(trip.by) && el('button', { class: 'side', type: 'button', onclick: () => ridesSheet(app) }, icon('car'), t('book')),
      el('button', { class: 'side', type: 'button', onclick: () => eatSheet(app) }, icon('restaurant'), t('eat.button')),
      el('button', { class: 'side', type: 'button', disabled: !ready, onclick: () => sharePlan(app, plan) }, icon('share'), t('share')),
      // on a wide screen only (css/desk.css): a computer is where people print
      el('button', { class: 'side print-it', type: 'button', disabled: !ready, onclick: () => { fillPaper(app); window.print(); } },
        icon('print'), t('printPlan')),
      el('button', { class: 'big', type: 'button', disabled: !ready,
        onclick: () => {
          if (performance.now() - app.cameAt < 400) return; // the second half of a double tap on "Plan my day", which was in the same spot
          if (!onNow(app)) { if (!isDemo) remember(trip, app.order, sunsetStay(app)); app.setDay(startDay(trip, app.order, app.data.plan)); } // started already: keep its times
          app.go('now');
        } }, t(onNow(app) ? 'backToNow' : 'start'))));
}
