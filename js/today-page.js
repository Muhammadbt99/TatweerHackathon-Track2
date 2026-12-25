// Today at the front desk (today.html): one bilingual sheet to print each morning or leave open. It redraws itself.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language, dateText, pick } from './words.js';
import { keepLang, load, save, started } from './store.js';
import { now } from './clock.js';
import { clockText, DAY, dubaiDate, dubaiMinutes } from './time.js';
import { loadData } from './data.js';
import { RULES } from './rules.js';
import { qrSvg } from './qr.js';
import { buildScene, setHour } from './scene.js';
import { deskTrains, nearestFuel, openToday, sheetDay } from './today.js';

const $ = id => document.getElementById(id);
const STATION = 'liwa';
const typed = { name: '', drive: 15, ...load('desk') };
let data = null;

const both = (tag, key, vars = () => ({})) => ['en', 'ar'].map(lang => el(tag, { lang, dir: lang === 'ar' ? 'rtl' : 'ltr' }, t(`frontDesk.${key}`, vars(lang), lang)));
const clock = minutes => el('span', { dir: 'ltr' }, clockText(minutes));
const names = name => ['en', 'ar'].filter(lang => name[lang]).map(lang => el('span', { lang, dir: lang === 'ar' ? 'rtl' : 'ltr' }, name[lang]));
const phoneText = phone => phone.replace(/^\+971/, '0');

function drawPaper() {
  const today = dubaiDate(now()), { date, minutes } = sheetDay(data.trains, STATION, today, dubaiMinutes(now(), today), typed.drive);
  const { arrive, home } = deskTrains(data.trains, STATION, date, typed.drive, minutes), open = openToday(data.places, STATION, date, data.eat);
  const fuel = nearestFuel(data.essentials, data.stations.find(s => s.id === STATION));
  const taxi = data.rides.find(r => r.kind === 'taxi' && r.phone);
  const head = key => el('div', { class: 'today-head' }, both('h3', key));
  $('paper').replaceChildren(...[
    typed.name.trim() && el('p', { class: 'door-name', dir: 'auto' }, typed.name.trim()),
    el('div', { class: 'today-date' }, ['en', 'ar'].map(lang => el('h2', { lang, dir: lang === 'ar' ? 'rtl' : 'ltr' }, dateText(date, lang)))),
    open.length > 0 && [head('open'), el('ul', { class: 'today-open' }, open.map(p => el('li', {}, el('div', {}, names(p.name)),
      el('b', { dir: 'ltr' }, `${p.from}–${p.to}`), p.phone && el('span', { dir: 'ltr' }, phoneText(p.phone))))), el('div', { class: 'today-note' }, both('p', 'hours'))],
    (fuel || taxi) && el('div', { class: 'today-pair' }, [
      fuel && el('div', {}, head('fuel'), el('div', { class: 'today-fuel' }, both('p', 'fuelAt', lang => ({ name: fuel.name[lang] ?? fuel.name.en, km: Math.round(fuel.km) })))),
      taxi && el('div', {}, head('taxi'), el('p', { class: 'today-times', dir: 'ltr' }, taxi.phone.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')), el('div', { class: 'today-note' }, both('p', 'taxiNote')))]),
    head('home'),
    home.length ? el('table', {},
      el('thead', {}, el('tr', {}, ['leave', 'train'].map(k => el('th', { scope: 'col' }, both('span', k))))),
      el('tbody', {}, home.map(r => el('tr', { class: r.gone ? 'gone' : null }, el('td', { class: 'door-leave' }, clock(r.leave)),
        el('td', {}, clock(r.train), r.train >= DAY && el('small', {}, both('span', 'night'))))))) : el('div', { class: 'today-none' }, both('p', 'noTrains')),
    arrive.length > 0 && [head('arrive'), el('p', { class: 'today-times', dir: 'ltr' }, arrive.map(clockText).join('  ·  '))],
    el('div', { class: 'door-foot' }, el('div', { class: 'door-code' }, qrSvg(new URL('./', location.href).href, t('door.code'))), el('div', {}, both('p', 'code'))),
    el('div', { class: 'door-small' }, both('p', 'early', () => ({ min: RULES.backBefore, drive: typed.drive })), both('p', 'ticket', () => ({ phone: data.railPhone ?? '' }))),
  ].flat().filter(Boolean));
}

function draw() {
  const html = document.documentElement, other = language() === 'en' ? 'ar' : 'en';
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('frontDesk.title')} · ${t('appName')}`;
  drawBack($('brand').parentNode, 'business.html');
  $('brand').querySelector('span').textContent = t('appName');
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const key of ['title', 'lede']) $(key).textContent = t(`frontDesk.${key}`);
  $('name-label').textContent = t('door.name');
  $('drive-label').textContent = t('frontDesk.drive');
  $('name').value = typed.name;
  $('print').replaceChildren(icon('print'), t('frontDesk.print'));
  $('drive').replaceChildren(...Array.from({ length: 24 }, (_, i) => 5 * i + 5).map(n => el('option', { value: String(n), selected: n === typed.drive }, t('door.minutes', { n }))));
  if (data) drawPaper();
}

setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
$('lang').addEventListener('click', () => { setLanguage(language() === 'en' ? 'ar' : 'en'); keepLang(language()); draw(); });
$('form').addEventListener('input', () => { Object.assign(typed, { name: $('name').value, drive: Number($('drive').value) }); save('desk', { ...typed }); if (data) drawPaper(); });
$('form').addEventListener('submit', event => { event.preventDefault(); print(); });
buildScene($('view'));
setHour($('view'), 9);
$('print').disabled = true;
draw();
started();
loadData().then(d => { data = d; $('print').disabled = false; drawPaper(); document.body.dataset.ready = 'true'; setInterval(drawPaper, 60_000); }, () => { $('status').textContent = t('gaps.failed'); });
