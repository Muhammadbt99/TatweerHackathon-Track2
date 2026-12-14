// Food near the station (food.html): local businesses that listed themselves, with their menus, photos,
// directions, a call and WhatsApp; then the other places to eat from our data and the map. food.html#<id>
// opens one business's menu: the link an owner shares or prints as a QR code.
import { el, icon } from './dom.js';
import { t, pick, setLanguage, language } from './words.js';
import { load, save, started } from './store.js';
import { loadData } from './data.js';
import { whereToEat, km } from './eat.js';
import { eatList } from './eat-view.js';
import { listings, counted, photoUrl, listingLink, directionsLink, phoneLink, chatLink } from './listing.js';

const $ = id => document.getElementById(id);
const STATIONS = ['liwa', 'madinat-zayed']; // the Al Dhafra stops with food near them
let data = null, local = null, station = null;
const seen = new Set(); // counted once a page visit, per listing

const wanted = () => decodeURIComponent(location.hash.slice(1));

function stationName(id) {
  return pick(data?.stations.find(s => s.id === id)?.name ?? { en: id, ar: id });
}

function price(n) {
  return n === null || n === undefined ? null : t('food.price', { n: n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB') });
}

async function share(p) {
  counted(p.id, 'share');
  const url = listingLink(p.id), text = t('food.shareText', { name: p.name });
  if (navigator.share) {
    try { await navigator.share({ title: p.name, text, url }); return; } catch (error) { if (error.name === 'AbortError') return; }
  }
  location.href = chatLink('', `${text}\n${url}`); // no number: WhatsApp lets them pick who
}

function menuList(p) {
  if (!p.menu.length) return el('p', { class: 'quiet' }, t('food.noMenu'));
  return el('ul', { class: 'menu' }, p.menu.map(item => el('li', {},
    item.photo && el('img', { src: photoUrl(item.photo), alt: '', loading: 'lazy', width: 64, height: 64 }),
    el('span', { class: 'menu-name' }, item.name),
    item.price !== null && el('span', { class: 'menu-price' }, price(item.price)))));
}

function card(p) {
  const s = data.stations.find(x => x.id === station);
  const far = s ? distanceFrom(p, s) : null;
  const menu = el('div', { class: 'food-menu', id: `menu-${p.id}`, hidden: true }, menuList(p));
  const toggle = el('button', { class: 'food-btn', type: 'button', 'aria-expanded': 'false', 'aria-controls': menu.id, onclick: () => {
    menu.hidden = !menu.hidden;
    toggle.setAttribute('aria-expanded', String(!menu.hidden));
    toggle.lastChild.textContent = t(menu.hidden ? 'food.menu' : 'food.hideMenu');
    if (!menu.hidden) counted(p.id, 'menu');
  } }, icon('restaurant'), el('span', {}, t('food.menu')));
  const li = el('li', { class: 'food-card', id: p.id, 'data-id': p.id },
    p.cover ? el('img', { class: 'food-cover', src: photoUrl(p.cover), alt: '', loading: 'lazy' }) : el('div', { class: 'food-cover none', 'aria-hidden': 'true' }, icon(p.kind === 'cafe' ? 'cafe' : p.kind === 'farm' ? 'farm' : p.kind === 'shop' ? 'shop' : p.kind === 'stall' ? 'stall' : 'restaurant')),
    el('div', { class: 'food-body' },
      el('h2', {}, p.name),
      el('p', { class: 'food-kind' }, [t(`food.kind.${p.kind}`), far].filter(Boolean).join(' · ')),
      p.about && el('p', { class: 'food-about' }, p.about),
      el('div', { class: 'food-go' },
        toggle,
        el('a', { class: 'food-btn main', href: directionsLink(p), target: '_blank', rel: 'noopener', onclick: () => counted(p.id, 'directions') }, icon('go'), t('food.directions')),
        p.phone && el('a', { class: 'food-btn', href: phoneLink(p.phone), 'aria-label': `${t('food.call')}: ${p.name}` }, icon('phone'), el('span', {}, t('food.call'))),
        p.whatsapp && el('a', { class: 'food-btn', href: chatLink(p.whatsapp, t('food.hello', { name: p.name })), target: '_blank', rel: 'noopener' }, icon('chat'), el('span', {}, t('food.whatsapp'))),
        el('button', { class: 'food-btn', type: 'button', onclick: () => share(p) }, icon('share'), el('span', {}, t('food.share')))),
      menu));
  return li;
}

function distanceFrom(p, s) {
  const n = km(p, s);
  return n < 0.3 ? t('food.here', { station: pick(s.name) }) : t('food.km', { n: n < 10 ? n.toFixed(1) : Math.round(n), station: pick(s.name) });
}

const watcher = 'IntersectionObserver' in globalThis ? new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting && !seen.has(e.target.dataset.id)) { seen.add(e.target.dataset.id); counted(e.target.dataset.id, 'view'); }
}, { threshold: 0.5 }) : null;

function draw() {
  $('stations').replaceChildren(...STATIONS.map(id => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === station),
    onclick: () => { station = id; save('foodStation', id); draw(); } }, stationName(id))));
  $('stations').setAttribute('aria-label', t('food.near'));
  const here = (local ?? []).filter(p => p.station === station);
  watcher?.disconnect();
  $('list').replaceChildren(...here.map(card));
  for (const li of $('list').children) watcher?.observe(li);
  $('status').textContent = local === null ? t('food.offline') : here.length ? '' : t('food.none');
  const s = data.stations.find(x => x.id === station);
  const more = s ? whereToEat(data, s) : [];
  $('moreTitle').textContent = t('food.more');
  $('more').replaceWith(Object.assign(eatList(more), { id: 'more', className: 'eat food-osm' }));
  $('foot').replaceChildren(
    el('a', { class: 'link', href: 'mine.html' }, icon('plus'), t('food.add')),
    el('p', { class: 'eat-credit' }, t('eat.credit')));
  open();
}

// food.html#<id>: that business, scrolled to, menu open
function open() {
  const id = wanted(), p = local?.find(x => x.id === id);
  if (!p) return;
  if (p.station !== station) { station = p.station; return draw(); }
  if (new URLSearchParams(location.search).get('src') === 'qr' && !seen.has(`qr-${id}`)) { seen.add(`qr-${id}`); counted(id, 'scan'); }
  const li = $(id);
  const button = li.querySelector('[aria-controls]');
  if (button.getAttribute('aria-expanded') === 'false') button.click();
  li.scrollIntoView({ block: 'start' });
  li.classList.add('picked');
}

function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('food.pageTitle')} · ${t('appName')}`;
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  for (const key of ['kicker', 'title', 'lede']) $(key).textContent = t(`food.${key}`);
  if (data) draw();
}

async function start() {
  const params = new URLSearchParams(location.search);
  setLanguage(params.get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    save('lang', language());
    drawWords();
    $('lang').focus();
  });
  station = [params.get('station'), load('form')?.station, load('foodStation')].find(id => STATIONS.includes(id)) ?? 'liwa';
  drawWords();
  started();
  data = await loadData();
  local = await listings().catch(() => null);
  drawWords();
  addEventListener('hashchange', open);
  document.body.dataset.ready = 'true';
}

start();
