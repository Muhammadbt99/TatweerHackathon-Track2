// A poster for a door (door.html): when to leave this place for each train home, so a visitor who never saw the app
// gets back in time too. Both languages are on the sheet. The name typed here stays on this page.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language, dateText, pick } from './words.js';
import { keepLang, load, started } from './store.js';
import { now } from './clock.js';
import { addDays, clockText, DAY, dubaiDate } from './time.js';
import { loadData } from './data.js';
import { timetable } from './planner.js';
import { RULES } from './rules.js';
import { qrSvg } from './qr.js';
import { buildScene, setHour } from './scene.js';

const $ = id => document.getElementById(id);
const AHEAD = 60; // days we look ahead for a change of timetable
const BOTH = ['en', 'ar'];
const typed = { name: '', station: 'liwa', drive: 20, welcome: true };
let data = null;

// The next trains home that stay the same from day to day: { from, to, rows: [{ leave, train }] }, or null when no
// timetable is known. `drive`: minutes from the door to the station. Leaving on time gets you there 30 minutes early.
export function doorTimes(trains, station, date, drive) {
  const homeOn = d => timetable(trains, station, d).home;
  let from = date;
  while (!homeOn(from).length) { from = addDays(from, 1); if (from > addDays(date, AHEAD)) return null; }
  const home = homeOn(from);
  let to = from;
  while (to < addDays(date, AHEAD) && homeOn(addDays(to, 1)).join() === home.join()) to = addDays(to, 1);
  return { from, to, rows: home.map(train => ({ leave: train - RULES.backBefore - drive, train })) };
}

// The same words in English and in Arabic, each marked with its own language
const both = (tag, key, vars = () => ({})) => BOTH.map(lang => el(tag, { lang, dir: lang === 'ar' ? 'rtl' : 'ltr' }, t(`door.${key}`, vars(lang), lang)));
const clock = minutes => el('span', { dir: 'ltr' }, clockText(minutes));

function drawPoster() {
  const station = data.stations.find(s => s.id === typed.station);
  const times = doorTimes(data.trains, typed.station, dubaiDate(now()), typed.drive);
  $('print').disabled = !times;
  $('status').textContent = times ? '' : t('door.none');
  if (!times) { $('paper').replaceChildren(); return; }
  const dates = lang => ({ from: dateText(times.from, lang, false), to: dateText(times.to, lang, false) });
  $('paper').replaceChildren(
    typed.name.trim() && el('p', { class: `door-name${typed.name.trim().length > 30 ? ' long' : ''}`, dir: 'auto' }, typed.name.trim()),
    typed.welcome && el('div', { class: 'door-welcome' }, both('p', 'welcome')),
    el('div', { class: 'door-title' }, both('h2', 'posterTitle', lang => ({ station: pick(station.name, lang) }))),
    el('table', {},
      el('thead', {}, el('tr', {}, ['leave', 'train'].map(k => el('th', { scope: 'col' }, both('span', k))))),
      el('tbody', {}, times.rows.map(r => el('tr', {},
        el('td', { class: 'door-leave' }, clock(r.leave)),
        el('td', {}, clock(r.train), r.train >= DAY && el('small', {}, both('span', 'night'))))))),
    el('div', { class: 'door-foot' },
      el('div', { class: 'door-code' }, qrSvg(new URL('./', location.href).href, t('door.code'))),
      el('div', {}, both('p', 'code'))),
    el('div', { class: 'door-small' },
      both('p', 'early', () => ({ min: RULES.backBefore, drive: typed.drive })),
      both('p', times.from === times.to ? 'oneDay' : 'valid', dates),
      both('p', 'ticket', () => ({ phone: data.railPhone ?? '' }))));
}

function draw() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('door.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, 'business.html');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const key of ['title', 'lede']) $(key).textContent = t(`door.${key}`);
  for (const key of ['name', 'station', 'drive']) $(`${key}-label`).textContent = t(`door.${key}`);
  $('welcome-label').textContent = t('door.addWelcome');
  $('print').replaceChildren(icon('print'), t('door.print'));
  $('drive').replaceChildren(...Array.from({ length: 24 }, (_, i) => el('option', { value: String(5 * i + 5) }, t('door.minutes', { n: 5 * i + 5 }))));
  $('drive').value = String(typed.drive);
  Object.assign($('hotel'), { textContent: t('frontDesk.link'), href: `today.html?lang=${language()}` });
  if (!data) return;
  $('station').replaceChildren(...data.stations.filter(s => data.trains.some(x => x.fromStation === s.id) && s.id !== 'abu-dhabi').map(s => el('option', { value: s.id }, pick(s.name))));
  $('station').value = typed.station;
  drawPoster();
}

if (globalThis.document) {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); });
  $('form').addEventListener('input', () => {
    Object.assign(typed, { name: $('name').value, station: $('station').value || typed.station, drive: Number($('drive').value), welcome: $('welcome').checked });
    if (data) drawPoster();
  });
  $('form').addEventListener('submit', event => { event.preventDefault(); print(); });
  buildScene($('view'));
  setHour($('view'), 16.5);
  $('print').disabled = true;
  draw();
  started();
  loadData().then(d => { data = d; draw(); }, () => { $('status').textContent = t('gaps.failed'); });
}
