// Screen 1, "My trip": how you come, where and which day, and the two times.
import { el, svgEl, icon } from './dom.js';
import { t, tripWords, pick, dateText, language, lengthText, leaveByText, peopleText } from './words.js';
import { tidyTime, toMinutes, addDays, dubaiDate, dubaiMinutes, departAfter, clockText } from './time.js';
import { homeArrives, homeRuns, runsOn, festivalNeeds, suggestPlan } from './planner.js';
import { TOWNS, WAYS, nextSize } from './rules.js';
import { now } from './clock.js';
import { withGoal } from './goal.js';
import { isDemo } from './store.js';
import { calendarSheet } from './calendar.js';
import { sameButton, sameNote } from './same-again.js';
import { time, festivalNote, fixFor } from './screen-day.js';
import { busAdvice, busChips, busFor, cityNote } from './from-city.js';

// The words in the sky: a question first, then your answer.
export function trainSky(app) {
  const trip = app.trip();
  if (!trip) return el('p', { class: 'sky-big in' }, tripWords(app.form, 'hero', { station: app.stationName() }));
  return [el('p', { class: 'sky-small' }, t('youHave')), el('p', { class: 'sky-big in' }, lengthText(trip.depart - trip.arrive))];
}

// How they come: the first question on Home and on this screen. `now`: the one that is picked.
export const waysRow = (choose, now = null) => el('div', { class: 'ways', role: 'group', 'aria-label': t('ways.title') }, WAYS.map(way =>
  el('button', { type: 'button', 'data-way': way, 'aria-pressed': now && String(way === now), onclick: () => choose(way) }, icon(way), el('span', {}, t(`ways.${way}`)))));

// Before the form, for a new visitor: how are you coming? Most people drive, so nothing is picked for them.
export const waySky = () => el('p', { class: 'sky-big in' }, t('ways.title'));
// Came from a cafe's own link: say which cafe, before asking anything.
const goingTo = app => {
  const place = app.goal && app.data.places.find(p => p.id === app.goal.id);
  return place && el('div', { class: 'goal' }, icon('pin'), el('p', {}, el('strong', {}, t('goal.going', { place: pick(place.name) }))));
};
export const wayScreen = app => el('div', { class: 'tray ask-way' }, ...[finjan(), goingTo(app),
  waysRow(way => { app.setWay(way); location.replace('#train'); }, null), sameButton(app, () => location.replace('#train'))].filter(Boolean)); // replace: Back goes to Home

export function trainScreen(app) {
  const { form } = app, road = !!form.by, words = (key, vars) => tripWords(form, key, vars);
  const root = el('form', { class: 'tray', onsubmit: e => { e.preventDefault(); submit(); } });
  root.noValidate = true;
  const changed = () => { app.saveForm(); app.sky(); app.redrawBar(); };

  // --- station and day ---
  // by road: where the day starts, a town or one of our places
  const starts = road && [...Object.keys(TOWNS).map(id => ({ id, station: TOWNS[id].station })), ...app.data.places
    .filter(p => p.status !== 'closed' && !p.example && app.data.stations.some(s => s.id === p.nearestStation)).map(p => ({ id: p.id, station: p.nearestStation }))];
  const station = road ? el('select', { class: 'poster', id: 'start-from', onchange: () => { form.start = station.value; form.station = starts.find(s => s.id === station.value).station; changed(); app.redraw(); } },
    starts.map(s => el('option', { value: s.id, selected: s.id === app.start() }, app.startName(s.id)))) : el('select', { class: 'poster', 'aria-label': t('station'), onchange: () => { form.station = station.value; app.fitTimes(); changed(); app.redraw(); } },
    app.data.stations.map(s => {
      const open = s.status === 'open';
      return el('option', { value: s.id, disabled: !open, selected: s.id === form.station }, pick(s.name) + (open ? '' : ` (${t('coming')})`));
    }));
  const today = dubaiDate(now());
  const [y, m, d] = form.date.split('-').map(Number);
  const weekday = new Intl.DateTimeFormat(language() === 'ar' ? 'ar-AE' : 'en-GB', { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(y, m - 1, d));
  // the chosen day on two lines ("Today" / "19 Dec"); a tap opens the calendar
  const dayPick = el('button', { type: 'button', class: 'day-pick', 'aria-haspopup': 'dialog',
    onclick: () => calendarSheet(app, date => { form.date = date; app.fitTimes(); changed(); app.redraw(); document.querySelector('.day-pick')?.focus(); }) },
    el('span', { class: 'sr' }, `${t('day')}: `), el('span', { class: 'day-shown' }, el('small', {}, form.date === today ? t('todayWord') : weekday), el('span', {}, dateText(form.date, language(), false))));

  // --- the two times ---
  const running = road ? [] : app.data.trains.filter(x => runsOn(x, form.date));
  const known = {
    arrive: running.filter(x => x.toStation === form.station).map(x => x.arrives).sort(),
    // a train home at 00:55 runs on the next date, so check that date's timetable instead
    depart: road ? [] : app.data.trains.filter(x => x.fromStation === form.station && runsOn(x, toMinutes(x.departs) < 240 ? addDays(form.date, 1) : form.date))
      .map(x => x.departs).sort(),
  };
  const boxes = {}, bus = form.by === 'bus' ? busFor(app.data.rides, app.start()) : null; // bus X60's times, from a town

  function timeBox(key, word) {
    const input = el('input', { id: `time-${key}`, type: 'text', inputMode: 'numeric', autocomplete: 'off', maxLength: 5,
      placeholder: '--:--', value: form[key], 'aria-describedby': `note-${key}` });
    const note = el('p', { class: 'note', id: `note-${key}` });
    const chips = el('div', { class: 'chips', role: 'group', 'aria-label': words(word) });
    boxes[key] = { input, note, chips };
    input.addEventListener('focus', () => input.select());
    // four digits are enough to understand the time, so no need to press anything else
    input.addEventListener('input', () => { if (/^\d{4}$|^\d\d:\d\d$/.test(input.value)) accept(key, input.value, false); });
    input.addEventListener('change', () => {
      // taken already, while it was typed: drawing the trains again now would lose the tap that left this box
      if (form[key] && tidyTime(input.value) === form[key]) input.value = form[key];
      else accept(key, input.value, true);
    });
    return el('div', { class: 'time' }, el('label', { class: 'label', htmlFor: input.id }, words(word)), input, note, chips);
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
      let times = bus ? busChips(bus, key, arrive, dubaiMinutes(now(), form.date)) : road && form.by !== 'bus' ? usual(key, arrive) : known[key];
      // Hide trains home that leave before you could get off. Tonight's after-midnight one comes last.
      if (key === 'depart' && arrive !== null && !road) {
        times = times.map(x => ({ x, wait: departAfter(arrive, toMinutes(x)) - arrive }))
          .filter(o => o.wait >= 60 && o.wait < 1080 && homeRuns(app.data.trains, form, arrive, o.x)).sort((a, b) => a.wait - b.wait).map(o => o.x);
      }
      // no train in picked yet: the 00:55 is still the end of the day, not its start
      else if (key === 'depart' && !road) times = [...times].sort((a, b) => (toMinutes(a) < 240) - (toMinutes(b) < 240) || toMinutes(a) - toMinutes(b));
      boxes[key].input.classList.toggle('typed', !times.length); // nothing to tap: look like a box to type in
      boxes[key].chips.replaceChildren(...times.map(x => el('button', {
        type: 'button', 'aria-pressed': String(form[key] === x), onclick: () => accept(key, x, true) }, x)));
    }
    const { note } = boxes.depart, going = app.trip(), minute = dubaiMinutes(now(), form.date);
    const gets = going ? homeArrives(going, app.data.trains) : null;
    if (!note.classList.contains('bad')) note.textContent = going && going.depart < minute ? words('goneOut')
      : [going?.depart >= 1440 && t('nextDay'), gets !== null && t('inCity', { time: time(gets) }), road && cityNote(form, 'depart', bus)].filter(Boolean).join(' · ');
    const inNote = boxes.arrive.note;
    const gone = arrive !== null && arrive < minute, isTrain = known.arrive.includes(form.arrive);
    if (!inNote.classList.contains('bad')) inNote.textContent = gone && isTrain ? t('goneIn') : road && !gone ? cityNote(form, 'arrive', bus) : '';
    // Today, and that train is in: a plan from it would start in the past. (Not for a day you have started.)
    const day = app.day?.trip, started = day && going && day.date === going.date && day.arrive === going.arrive && day.depart === going.depart;
    // "Plan from now" needs a train home that still gives you an hour.
    const soon = Math.ceil((minute + 1) / 5) * 5, wayHome = !known.depart.length || known.depart.some(x => {
      const wait = departAfter(soon, toMinutes(x)) - soon;
      return wait >= 60 && wait < 1080 && homeRuns(app.data.trains, form, soon, x);
    });
    const here = gone && minute < 1380 && !started && wayHome && (isTrain || minute - arrive > 10);
    hereSlot.replaceChildren(...(here ? [el('div', { class: 'notice here' }, icon('clock'),
      el('div', {}, el('p', {}, el('strong', {}, t('hereAsk', { station: app.stationName() }))),
        el('button', { class: 'plain', type: 'button', onclick: fromNow }, t('hereGo'))))] : []));
    // Say straight away when these trains leave no time for the festival, and which ones would.
    const trip = app.trip(), fix = trip && fixFor(app, trip);
    festival.replaceChildren(...(fix ? [festivalNote(trip, fix, useTrains, festivalNeeds(trip, app.data.plan))] : []));
    drawGoal();
    drawSum();
    requestAnimationFrame(place); // the chips may now take more rows
  }

  // Round hours to tap, for a car, a taxi or a tour: none that has passed, and home at least an hour after they come.
  function usual(key, arrive) {
    const minute = dubaiMinutes(now(), form.date);
    return key === 'arrive' ? ['09:00', '12:00', '15:00', '17:00'].filter(x => toMinutes(x) > minute)
      : ['13:00', '17:00', '20:00', '22:00'].filter(x => toMinutes(x) >= Math.max(arrive ?? 0, minute) + 60);
  }

  function fromNow() {
    const at = Math.ceil((dubaiMinutes(now(), form.date) + 1) / 5) * 5, trip = app.trip();
    if (trip && trip.depart - at < 60) form.depart = boxes.depart.input.value = ''; // that train home has gone, or is too close: pick again
    accept('arrive', clockText(at), true);
  }

  const useTrains = ({ arrive, depart }) => {
    if (arrive != null) accept('arrive', clockText(arrive), true);
    accept('depart', clockText(depart), true);
  };
  const festival = el('div', { class: 'fest-slot', 'aria-live': 'polite' }), hereSlot = el('div', { class: 'fest-slot', 'aria-live': 'polite' });

  // --- the place whose link you opened ---
  const goal = el('div', { class: 'goal-slot', 'aria-live': 'polite' });
  function drawGoal() {
    const place = app.goal && app.data.places.find(p => p.id === app.goal.id), trip = app.trip();
    const no = place && trip && !withGoal(trip, [], place.id, app.data.plan);
    const shut = no && app.data.plan.places.find(p => p.id === place.id)?.closedOn === trip.date; // the owner said "Closed today"
    goal.replaceChildren(...(place && place.nearestStation === form.station ? [el('div', { class: `goal${no ? ' no' : ''}` }, icon('pin'),
      el('p', {}, el('strong', {}, t('goal.going', { place: pick(place.name) })), el('small', {}, t(shut ? 'goal.shut' : no ? 'goal.otherTrains' : 'goal.why'))),
      el('button', { type: 'button', 'aria-label': t('goal.drop', { place: pick(place.name) }), onclick: () => { app.dropGoal(); drawGoal(); } }, icon('close')))] : []));
  }

  // --- people ---
  const count = el('output', {}, String(form.people));
  // the word under the number: person, people; and in Arabic شخص, شخصان, أشخاص, شخصًا
  const unit = () => (form.people === 1 ? t('person') : peopleText(form.people).replace(/\d+\s*/, ''));
  const counted = el('span', {}, unit());
  const step = by => {
    form.people = nextSize(form.people, by, form.by, isDemo);
    count.textContent = form.people;
    counted.textContent = unit();
    less.disabled = form.people === 1;
    changed();
  };
  // a tap is one step; holding it keeps counting, for a coach of 40
  let timer = null, ran = false;
  const stop = () => clearTimeout(timer);
  const held = by => ({
    onpointerdown: () => { ran = false; stop(); const again = () => { if (!less.isConnected) return; ran = true; step(by); timer = setTimeout(again, 130); }; timer = setTimeout(again, 450); },
    onpointerup: stop, onpointerleave: stop, onpointercancel: stop, oncontextmenu: e => e.preventDefault(),
    onclick: e => { stop(); if (!ran || e.detail === 0) step(by); ran = false; },
  });
  const less = el('button', { type: 'button', 'aria-label': t('fewer'), disabled: form.people === 1, ...held(-1) }, icon('minus'));
  const more = el('button', { type: 'button', 'aria-label': t('more'), ...held(1) }, icon('plus'));

  function submit() {
    accept('arrive', boxes.arrive.input.value, true);
    accept('depart', boxes.depart.input.value, true);
    if (app.trip()) { app.planDay(); return; }
    const empty = boxes[form.arrive ? 'depart' : 'arrive'];
    if (!empty.note.textContent) app.toast(t(bus || (form.by !== 'bus' && (road || trains)) ? 'needBoth' : 'typeBoth'));
    empty.input.focus();
  }

  // Say how much of the timetable we really know for this station and day.
  const trains = known.arrive.length + known.depart.length;
  const advice = bus ? busAdvice(bus) : form.by === 'bus' ? t('typeBoth') : road ? '' : trains === 0 ? t('noTimes') : known.arrive.length < 2 && form.station !== 'liwa' ? t('moreTrains') : '';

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
      : []).filter(Boolean)); // the window already says it
  }
  const bar = el('div', { class: 'stick' }, sum,
    el('div', { class: 'stepper', role: 'group', 'aria-label': t('people') }, less, el('div', {}, count, counted), more),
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

  // with how many you are, as it stands when they tap
  const oneCafe = () => `car.html?lang=${language()}${isDemo ? '&demo=1' : ''}#people=${form.people}`;
  root.append(...[
    finjan(),
    goal,
    waysRow(way => { app.setWay(way); app.redraw(); document.querySelector(`.ways [data-way=${way}]`)?.focus({ preventScroll: true }); }, form.by || 'train'),
    el('div', { class: `where${road ? ' by-road' : ''}` }, el('div', {}, road && el('label', { class: 'label', htmlFor: 'start-from' }, t('startFrom')), el('div', { class: 'station-pick' }, station)), dayPick),
    sameButton(app, () => { app.redraw(); document.getElementById('time-arrive').focus({ preventScroll: true }); }),
    times,
    sameNote(app),
    hereSlot,
    advice && el('p', { class: 'small' }, advice),
    festival,
    bar,
    road && el('a', { class: 'link one-cafe', href: oneCafe(), onclick: e => { e.currentTarget.href = oneCafe(); } }, t('car.home')),
  ].filter(Boolean));
  refresh();
  return root;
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
