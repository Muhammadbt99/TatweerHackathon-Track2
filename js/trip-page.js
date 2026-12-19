// A shared day (trip.html#<code>): someone's trains and places, read-only, for family or friends. The trip
// is inside the link after the #, so it is never sent to us; the times are worked out here from our data.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, pick, setLanguage, language, dateText, clockDay } from './words.js';
import { clockText } from './time.js';
import { load, started, keepLang } from './store.js';
import { loadData } from './data.js';
import { RULES } from './rules.js';
import { comfyPlan } from './planner.js';
import { readTripCode } from './trips.js';
import { weatherBox } from './forecast.js';

const $ = id => document.getElementById(id);
let data = null;

function draw() {
  const kept = readTripCode(location.hash.slice(1));
  const station = kept && data?.stations.find(s => s.id === kept.station);
  if (!data) return;
  if (!kept || !station) {
    $('title').textContent = t('tripPage.titleNone');
    $('lede').textContent = t('tripPage.none');
    $('line').replaceChildren();
    $('weather').replaceChildren();
    return;
  }
  const trip = { ...kept, people: 2, backBefore: RULES.backBefore };
  const plan = comfyPlan(trip, kept.order, data.plan);
  const name = id => pick(data.places.find(p => p.id === id)?.name) || id;
  const row = (time, what, cls = '') => el('li', { class: cls }, el('span', { class: 'trip-time' }, time), el('span', {}, what));
  $('title').textContent = t('shareTitle', { station: pick(station.name) });
  $('lede').textContent = dateText(kept.date);
  $('line').replaceChildren(
    row(clockText(kept.arrive), t('tripPage.arrive'), 'train'),
    ...plan.stops.map(s => row(clockDay(s.begin), name(s.id))),
    row(clockDay(plan.leaveBy), t('tripPage.leave'), 'leave'),
    row(clockDay(kept.depart), t('tripPage.home'), 'train'));
  $('weather').replaceChildren(weatherBox(kept.date));
}

function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('tripPage.pageTitle')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('kicker').textContent = t('tripPage.kicker');
  $('foot').replaceChildren(
    el('p', { class: 'trip-note' }, t('tripPage.note')),
    el('a', { class: 'link icon-link', href: `./?lang=${language()}` }, icon('train'), t('tripPage.own')));
  draw();
}

async function start() {
  const params = new URLSearchParams(location.search);
  setLanguage(params.get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    keepLang(language());
    drawWords();
    $('lang').focus();
  });
  addEventListener('hashchange', draw);
  drawWords();
  started();
  data = await loadData().catch(() => null);
  if (!data) { $('status').textContent = t('tripPage.offline'); return; }
  drawWords();
  document.body.dataset.ready = 'true';
}

start();
