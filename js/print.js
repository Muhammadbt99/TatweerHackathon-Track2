// The plan on one sheet of paper, for "Print" or "Save as PDF". Paper still works when the
// phone is flat. css/print.css shows only this when printing.
import { el } from './dom.js';
import { t, pick, dateText, leaveByText, nextDayText } from './words.js';
import { clockText } from './time.js';
import { comfyPlan } from './planner.js';

// What goes on the paper, or null if there is no plan to print. On "Now" it is the day you
// started, with any changes since. Anywhere else it is the plan on "My day".
export function paperPlan(app) {
  let trip, stops, leaveBy;
  if (app.screen === 'now' && app.day) ({ trip, stops, leaveBy } = app.day);
  else {
    trip = app.trip();
    const plan = trip && comfyPlan(trip, app.order, app.data.plan);
    if (!plan?.ok) return null;
    ({ stops, leaveBy } = plan);
  }
  if (!stops.length) return null;
  const { data } = app;
  const byId = new Map(data.places.map(p => [p.id, p]));
  const rides = data.rides.filter(r => r.phone && r.stations.includes(trip.station));
  const flag = { planned: t('planned'), reported: t('reported') };
  return {
    title: t('appName'),
    small: t('small'),
    where: `${app.stationName(trip.station)} · ${dateText(trip.date)}`,
    lead: leaveByText(trip, clockText(trip.depart)),
    leaveBy,
    gates: data.gatesClose ? t('gates', { time: clockText(trip.depart - data.gatesClose) }) : null,
    rows: [
      { at: trip.arrive, text: t('arriveHere') },
      ...stops.map(s => ({
        at: s.begin, text: app.placeName(s.id), note: t('until', { time: clockText(s.leave) }),
        phone: byId.get(s.id)?.phone ?? byId.get(s.id)?.whatsapp ?? null,
      })),
      { at: leaveBy, text: t('leaveForTrain'), key: true },
      { at: trip.depart, text: t('trainHome') },
    ],
    phones: [
      // the taxi number is real, but we have not checked it sends cars to the station, so the paper says so too
      ...rides.map(r => ({ name: pick(r.name), phone: r.phone, flag: r.kind === 'taxi' ? t('taxiUnchecked') : flag[r.status] ?? null })),
      data.railPhone && { name: t('callRail'), phone: data.railPhone, flag: null },
    ].filter(Boolean),
    foot: [t('timesChecked', { date: dateText(data.checked.trains) }), t('paperTicket')],
  };
}

// Writes the paper into <section id="paper">. The browser calls this just before it prints.
export function fillPaper(app) {
  const paper = document.getElementById('paper');
  const p = app.data && paperPlan(app);
  document.body.classList.toggle('has-paper', !!p);
  if (!p) { paper.replaceChildren(); return; }
  const at = minutes => el('span', { class: 'at', dir: 'ltr' }, clockText(minutes));
  const phone = number => el('span', { class: 'phone', dir: 'ltr' }, number);
  paper.replaceChildren(
    el('header', {}, el('strong', {}, p.title), el('span', {}, p.small)),
    el('p', { class: 'paper-where' }, p.where),
    el('p', { class: 'paper-lead' }, p.lead),
    el('p', { class: 'paper-time', dir: 'ltr' }, clockText(p.leaveBy)),
    p.gates && el('p', { class: 'paper-gates' }, p.gates),
    el('ol', { class: 'paper-rows' }, p.rows.map(r => el('li', { class: r.key ? 'key' : null },
      at(r.at), el('span', {}, el('strong', {}, r.text), nextDayText(r.at) && el('small', {}, nextDayText(r.at)), r.note && el('small', {}, r.note)), r.phone ? phone(r.phone) : el('span')))),
    p.phones.length > 0 && el('section', { class: 'paper-phones' }, el('h2', {}, t('book')),
      el('ul', {}, p.phones.map(x => el('li', {}, el('span', {}, x.name, x.flag && el('small', {}, x.flag)), phone(x.phone))))),
    el('footer', {}, p.foot.map(line => el('p', {}, line))));
}
