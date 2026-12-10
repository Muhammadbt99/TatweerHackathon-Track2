// Screen 1, "My train": which station, which day, and the two times on your ticket.
import { el, svgEl, icon } from './dom.js';
import { t, pick, dateText, language, lengthText } from './words.js';
import { tidyTime, toMinutes, addDays, dubaiDate, departAfter } from './time.js';
import { runsOn } from './planner.js';
import { now } from './clock.js';
import { factsSheet } from './sheets.js';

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
  const day = el('select', { 'aria-label': t('day'), onchange: () => { form.date = day.value; changed(); app.redraw(); } },
    dates.map(d => el('option', { value: d, selected: d === form.date }, dayName(d))));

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
  }

  // --- people ---
  const count = el('output', {}, String(form.people));
  const step = by => {
    form.people = Math.min(12, Math.max(1, form.people + by));
    count.textContent = form.people;
    less.disabled = form.people === 1;
    changed();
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

  root.append(...[
    finjan(),
    el('div', { class: 'where' }, station, day),
    el('div', { class: 'times' }, timeBox('arrive', 'arrives'), timeBox('depart', 'leaves')),
    advice && el('p', { class: 'small' }, advice),
    el('div', { class: 'stick' },
      el('div', { class: 'stepper', role: 'group', 'aria-label': t('people') }, less, el('div', {}, count, el('span', {}, t('people'))), more),
      el('button', { class: 'big', type: 'submit' }, t('planIt'))),
    el('div', { class: 'small' },
      trains > 0 && el('p', {}, t('timesChecked', { date: dateText(app.data.checked.trains) })),
      el('p', {}, t('small')),
      el('button', { class: 'link', type: 'button', onclick: () => factsSheet(app) }, t('sources'))),
  ].filter(Boolean));
  refresh();
  return root;
}

// A little coffee cup standing on the tray.
function finjan() {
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
