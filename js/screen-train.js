// Screen 1, "My train": which station, which day, and the two times on your ticket.
import { el, svgEl, icon } from './dom.js';
import { t, pick, dateText, language, lengthText, clockDay, leaveByText } from './words.js';
import { tidyTime, toMinutes, addDays, dubaiDate, departAfter, clockText } from './time.js';
import { runsOn, snapTrains, trainChoices, bestForFestival, festivalFix, suggestPlan } from './planner.js';
import { taxiEstimate } from './rides.js';
import { now } from './clock.js';
import { factsSheet } from './sheets.js';
import { time, span, festivalNote } from './screen-day.js';

// The words in the sky: a question first, then your answer.
export function trainSky(app) {
  const trip = app.trip();
  if (!trip) return el('p', { class: 'sky-big in' }, t('hero', { station: app.stationName() }));
  return [el('p', { class: 'sky-small' }, t('youHave')), el('p', { class: 'sky-big in' }, lengthText(trip.depart - trip.arrive))];
}

export function trainScreen(app) {
  const { form } = app;
  const root = el('form', { class: 'tray', onsubmit: e => { e.preventDefault(); submit(); } });
  root.noValidate = true;
  const changed = () => { app.saveForm(); app.sky(); app.redrawBar(); };

  // --- station and day ---
  const station = el('select', { class: 'poster', 'aria-label': t('station'), onchange: () => { form.station = station.value; changed(); app.redraw(); } },
    app.data.stations.map(s => {
      const open = s.status === 'open';
      return el('option', { value: s.id, disabled: !open, selected: s.id === form.station }, pick(s.name) + (open ? '' : ` (${t('coming')})`));
    }));
  const today = dubaiDate(now());
  const dates = Array.from({ length: 30 }, (_, i) => addDays(today, i));
  if (!dates.includes(form.date)) dates.unshift(form.date);
  const dayName = d => (d === today ? t('today', { date: dateText(d, language(), false) }) : dateText(d));
  const day = el('select', { 'aria-label': t('day'), onchange: () => { form.date = day.value; Object.assign(form, snapTrains(form, app.data.trains)); changed(); app.redraw(); } },
    dates.map(d => el('option', { value: d, selected: d === form.date }, dayName(d))));
  // "Wednesday, 23 December" is too wide for one line on a small phone, so the chosen day is shown
  // on two lines over the select ("Today" / "19 Dec"). The select itself stays the real control.
  const [y, m, d] = form.date.split('-').map(Number);
  const weekday = new Intl.DateTimeFormat(language() === 'ar' ? 'ar-AE' : 'en-GB', { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d));
  const dayPick = el('div', { class: 'day-pick' }, day,
    el('span', { class: 'day-shown', 'aria-hidden': 'true' },
      el('small', {}, form.date === today ? t('todayWord') : weekday), el('span', {}, dateText(form.date, language(), false))));

  // --- the two times ---
  const running = app.data.trains.filter(x => runsOn(x, form.date));
  const known = {
    arrive: running.filter(x => x.toStation === form.station).map(x => x.arrives).sort(),
    // a train home at 00:55 runs on the next date, so check that date's timetable instead
    depart: app.data.trains.filter(x => x.fromStation === form.station && runsOn(x, toMinutes(x.departs) < 240 ? addDays(form.date, 1) : form.date))
      .map(x => x.departs).sort(),
  };
  const boxes = {};

  function timeBox(key, word) {
    const input = el('input', { id: `time-${key}`, type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 5,
      placeholder: '--:--', value: form[key], 'aria-describedby': `note-${key}` });
    const note = el('p', { class: 'note', id: `note-${key}` });
    const chips = el('div', { class: 'chips', role: 'group', 'aria-label': t(word) });
    boxes[key] = { input, note, chips };
    input.addEventListener('focus', () => input.select());
    // four digits are enough to understand the time, so no need to press anything else
    input.addEventListener('input', () => { if (/^\d{4}$|^\d\d:\d\d$/.test(input.value)) accept(key, input.value, false); });
    input.addEventListener('change', () => accept(key, input.value, true));
    return el('div', { class: 'time' }, el('label', { class: 'label', htmlFor: input.id }, t(word)), input, note, chips);
  }

  function accept(key, text, complain) {
    const { input, note } = boxes[key];
    const tidy = tidyTime(text), bad = !tidy && !!text && complain;
    if (tidy) input.value = tidy;
    if (tidy || !text || bad) form[key] = tidy ?? '';
    note.classList.toggle('bad', bad);
    note.textContent = bad ? t('badTime') : '';
    input.setAttribute('aria-invalid', String(bad));
    if (key === 'arrive' && tidy) app.sunTo(toMinutes(tidy));
    refresh();
    changed();
  }

  function refresh() {
    const arrive = toMinutes(form.arrive);
    for (const key of ['arrive', 'depart']) {
      let times = known[key];
      // Hide trains home that leave before you could get off. Tonight's after-midnight one comes last.
      if (key === 'depart' && arrive !== null) {
        times = times.map(x => ({ x, wait: departAfter(arrive, toMinutes(x)) - arrive }))
          .filter(o => o.wait >= 60 && o.wait < 1080).sort((a, b) => a.wait - b.wait).map(o => o.x);
      }
      boxes[key].chips.replaceChildren(...times.map(x => el('button', {
        type: 'button', 'aria-pressed': String(form[key] === x), onclick: () => accept(key, x, true) }, x)));
    }
    const { note } = boxes.depart;
    if (!note.classList.contains('bad')) note.textContent = app.trip()?.depart >= 1440 ? t('nextDay') : '';
    // Say straight away when these trains leave no time for the festival, and which ones would.
    const trip = app.trip(), fix = trip && festivalFix(trip, app.data.trains, app.data.plan);
    festival.replaceChildren(...(fix ? [festivalNote(fix, useTrains)] : []));
    pairs?.update();
    drawSum();
    requestAnimationFrame(place); // the chips may now take more rows
  }

  const useTrains = ({ arrive, depart }) => {
    if (arrive != null) accept('arrive', clockText(arrive), true);
    accept('depart', clockText(depart), true);
  };
  const festival = el('div', { class: 'fest-slot', 'aria-live': 'polite' });
  const pairs = whichTrain(app, useTrains);

  // --- people ---
  const count = el('output', {}, String(form.people));
  const step = by => {
    form.people = Math.min(12, Math.max(1, form.people + by));
    count.textContent = form.people;
    less.disabled = form.people === 1;
    changed();
    pairs?.update();
  };
  const less = el('button', { type: 'button', 'aria-label': t('fewer'), disabled: form.people === 1, onclick: () => step(-1) }, icon('minus'));
  const more = el('button', { type: 'button', 'aria-label': t('more'), onclick: () => step(1) }, icon('plus'));

  function submit() {
    accept('arrive', boxes.arrive.input.value, true);
    accept('depart', boxes.depart.input.value, true);
    if (app.trip()) { app.planDay(); return; }
    const empty = boxes[form.arrive ? 'depart' : 'arrive'];
    if (!empty.note.textContent) app.toast(t('needBoth'));
    empty.input.focus();
  }

  // Say how much of the timetable we really know for this station and day.
  const trains = known.arrive.length + known.depart.length;
  const advice = trains === 0 ? t('noTimes') : known.arrive.length < 2 ? t('moreTrains') : '';

  // The bar with "Plan my day" floats at the bottom of the screen, but never over the train times:
  // while it would cover them, it waits in its own place lower down (.waits) until they scroll clear.
  const times = el('div', { class: 'times' }, timeBox('arrive', 'arrives'), timeBox('depart', 'leaves'));
  // On a wide screen this bar is a card beside the form, and says what the trains give you: the hours in
  // Liwa and when to leave (css/desk.css). aria-hidden: the window's words say the same.
  const sum = el('div', { class: 'trip-sum', 'aria-hidden': 'true' });
  function drawSum() {
    const trip = app.trip(), plan = trip && suggestPlan(trip, app.data.plan);
    sum.replaceChildren(...(trip
      ? [el('p', { class: 'sum-small' }, t('youHave')), el('p', { class: 'sum-big' }, lengthText(trip.depart - trip.arrive)),
        plan?.leaveBy != null && el('p', { class: 'sum-leave' }, leaveByText(trip, time(trip.depart)), ' ', el('strong', {}, time(plan.leaveBy)))]
      : [el('p', { class: 'sum-big' }, t('hero', { station: app.stationName() }))]).filter(Boolean));
  }
  const bar = el('div', { class: 'stick' }, sum,
    el('div', { class: 'stepper', role: 'group', 'aria-label': t('people') }, less, el('div', {}, count, el('span', {}, t('people'))), more),
    el('button', { class: 'big', type: 'submit' }, t('planIt')));
  let shown = false;
  function place() {
    if (!root.isConnected) { // not drawn yet, or gone: once gone, stop listening
      if (shown) { removeEventListener('scroll', place, true); removeEventListener('resize', place); }
      return;
    }
    shown = true;
    const phone = document.getElementById('phone'); // on a wide screen the app scrolls inside a drawn phone (css/desk.css); on a phone it has no box
    const screen = phone?.clientHeight ? phone.getBoundingClientRect().top + phone.clientTop + phone.clientHeight : innerHeight;
    const bottom = Math.min(innerHeight, screen, root.closest('main')?.getBoundingClientRect().bottom ?? innerHeight);
    const covers = node => { const box = node.getBoundingClientRect(); return box.height > 0 && box.top < bottom && box.bottom > bottom - bar.offsetHeight; };
    bar.classList.toggle('waits', covers(times));
  }
  addEventListener('scroll', place, { capture: true, passive: true }); // capture: the desktop panel's own scrolling too
  addEventListener('resize', place);

  root.append(...[
    finjan(),
    el('div', { class: 'where' }, station, dayPick),
    times,
    advice && el('p', { class: 'small' }, advice),
    festival,
    pairs?.node,
    bar,
    el('div', { class: 'small' },
      el('button', { class: 'link', type: 'button', onclick: () => factsSheet(app) }, t('sources'))),
  ].filter(Boolean));
  refresh();
  return root;
}

// ---------- "Which train should I buy?" ----------

let pairsOpen = null; // null: open until both times are filled in, then as you left it
const plans = new Map(); // suggested days, so opening the list twice costs nothing

const shortLength = minutes => {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return h && m ? t('hmShort', { h, m }) : h ? t('hOnly', { h }) : t('mOnly', { m });
};

// A small timetable for the chosen day: trains in down the side, trains home across the top.
// Each square is one day out: how long you get, when to leave, the taxis, and the festival.
function whichTrain(app, useTrains) {
  const { form } = app;
  const base = { station: form.station, date: form.date, people: form.people, backBefore: form.backBefore };
  const choices = trainChoices(base, app.data.trains, app.data.plan, false);
  if (choices.length < 2) return null; // nothing to compare
  const best = bestForFestival(choices);
  const ins = [...new Set(choices.map(c => c.arrive))], homes = [...new Set(choices.map(c => c.depart))].sort((a, b) => a - b);
  const festivalOn = choices.some(c => c.festival !== null);
  const squares = new Map();

  const square = c => {
    if (!c) return el('span', { class: 'cell none' });
    const button = el('button', { type: 'button', class: `cell${c.festival ? ' fest' : ''}${c === best ? ' best' : ''}`, onclick: () => useTrains(c) },
      el('strong', {}, shortLength(c.depart - c.arrive)),
      // "leave by", in words: an arrow alone read like the time the train gets in
      el('span', { class: 'leave' }, el('small', {}, t('pairsLeave')), el('span', {}, '…')),
      el('span', { class: 'cost' }, '…'),
      c.festival && el('span', { class: 'mark' }, icon('festival')));
    squares.set(c, button);
    return button;
  };

  const grid = el('div', { class: 'grid', style: `--homes: ${homes.length}` },
    el('span', { class: 'corner', 'aria-hidden': 'true' }, icon('train')),
    homes.map(h => el('span', { class: 'head', 'aria-hidden': 'true' }, el('small', {}, t('pairsHome')), time(h),
      h >= 1440 && el('small', { class: 'nd' }, t('nextDay')))), // a train home after midnight
    ins.flatMap(a => [
      el('span', { class: 'head side', 'aria-hidden': 'true' }, el('small', {}, t('pairsIn')), time(a)),
      ...homes.map(h => square(choices.find(c => c.arrive === a && c.depart === h))),
    ]));

  // The squares say when to leave and what the taxis cost once the days are worked out:
  // one at a time, so the screen never freezes.
  const label = (c, plan, cost) => [
    t('pairLabel', { arrive: clockText(c.arrive), depart: clockDay(c.depart), length: lengthText(c.depart - c.arrive) }),
    plan && t('pairLeave', { time: clockText(plan.leaveBy) }),
    cost && t('pairTaxi', { cost: `${cost.low}–${cost.high}` }),
    c.festival === null ? '' : t(c.festival ? 'pairFest' : 'pairNoFest'),
    c === best && t('pairBest'),
  ].filter(Boolean).join(' ');
  const filled = new Map();
  const fill = c => {
    const key = JSON.stringify([c.trip.station, c.trip.date, c.arrive, c.depart, c.trip.backBefore]);
    if (!plans.has(key)) plans.set(key, suggestPlan(c.trip, app.data.plan));
    filled.set(c, plans.get(key));
    paint(c);
  };
  // the taxis follow the number of people, which can change without a redraw
  const paint = c => {
    const plan = filled.get(c), cost = plan && taxiEstimate({ ...c.trip, people: form.people }, plan, app.data.rides, app.data.drives.km);
    const button = squares.get(c);
    button.querySelector('.leave span').textContent = plan ? time(plan.leaveBy) : '–';
    button.querySelector('.cost').textContent = cost ? span(cost) : '–';
    button.setAttribute('aria-label', label(c, plan, cost));
  };
  let filling = false;
  const fillAll = () => {
    if (filling) return;
    filling = true;
    const queue = [...squares.keys()];
    const next = () => { if (queue.length && grid.isConnected) { fill(queue.shift()); setTimeout(next, 0); } };
    setTimeout(next, 0);
  };
  for (const c of squares.keys()) squares.get(c).setAttribute('aria-label', label(c, null, null));

  // the key comes first, so each square can be read on the way down
  const key = el('ul', { class: 'key' },
    el('li', {}, el('strong', { class: 'k' }, shortLength(600)), t('pairsKeyTime')),
    el('li', {}, el('span', { class: 'k' }, t('pairsLeave')), t('pairsKeyLeave')),
    el('li', {}, el('span', { class: 'dh' }, t('pairsDh')), t('pairsTaxi')),
    festivalOn && el('li', { class: 'fest' }, icon('festival'), t('pairsFest')),
    best && el('li', { class: 'best' }, el('span', { class: 'ring' }), t('pairsBest')));

  const node = el('details', { class: 'pairs', open: pairsOpen ?? !(form.arrive && form.depart),
    ontoggle: () => { pairsOpen = node.open; if (node.open) fillAll(); } },
    el('summary', {}, icon('train'), t('pairsTitle')),
    key, grid,
    !festivalOn && el('p', { class: 'quiet' }, t('pairsNoFest')));
  if (node.open) fillAll();

  return {
    node,
    // which square is the trip on the form
    update() {
      const arrive = toMinutes(form.arrive), depart = toMinutes(form.depart);
      const trip = arrive !== null && depart !== null ? { arrive, depart: departAfter(arrive, depart) } : null;
      for (const [c, button] of squares) button.setAttribute('aria-pressed', String(!!trip && c.arrive === trip.arrive && c.depart === trip.depart));
      for (const c of filled.keys()) paint(c);
    },
  };
}

// A little coffee cup standing on the tray. Home has one too.
export function finjan() {
  const p = (d, fill) => svgEl('path', { d, fill });
  return svgEl('svg', { class: 'finjan', viewBox: '0 0 64 84', 'aria-hidden': 'true' },
    svgEl('path', { class: 'steam', d: 'M26 34c-6-7 6-10 0-18' }), svgEl('path', { class: 'steam', d: 'M38 34c-6-7 6-10 0-18' }),
    p('M12 42H52C52 60 45 74 40 80H24C19 74 12 60 12 42Z', '#fff9ec'),
    p('M36 42H52C52 60 45 74 40 80H32C40 70 40 56 36 42Z', '#e8d7b4'),
    p('M13.5 52H50.5C50 55 49.5 57 48.6 60H15.4C14.5 57 14 55 13.5 52Z', '#a93a16'),
    p('M20 56l4-3 4 3-4 3ZM30 56l4-3 4 3-4 3ZM40 56l4-3 4 3-4 3Z', '#f0c873'),
    svgEl('ellipse', { cx: 32, cy: 42, rx: 20, ry: 4.5, fill: '#5d3212', stroke: '#fff9ec', 'stroke-width': 2.5 }),
    p('M18 80H46V83.5Q32 86 18 83.5Z', '#caa05a'));
}
