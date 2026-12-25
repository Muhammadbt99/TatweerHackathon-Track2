// Food near the station (food.html): local businesses that listed themselves, with their menus, photos,
// directions, a call and WhatsApp; then the other places to eat from our data and the map. food.html#<id>
// opens one business's menu: the link an owner shares or prints as a QR code.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, pick, setLanguage, language, dateText } from './words.js';
import { now } from './clock.js';
import { clockText, DAY, dubaiDate, toMinutes } from './time.js';
import { RULES, startOf } from './rules.js';
import { runsOn } from './planner.js';
import { load, save, started, isDemo, keepLang } from './store.js';
import { loadData } from './data.js';
import { whereToEat, km } from './eat.js';
import { taxiOf } from './rides.js';
import { eatList } from './eat-view.js';
import { openText, sortOpen } from './open-at.js';
import { cafeNow } from './visits.js';
import { loadReviews } from './reviews.js';
import { basket, reportListing, listings, counted as count, photoUrl, listingLink, directionsLink, phoneLink, chatLink } from './listing.js';
import { heart } from './saved.js';
import { examplesFor as madeUp } from './example-food.js';
import { exampleUntil, leftSection } from './left.js';
import { getWishes, wishCard } from './wishes.js';
import { sourceOf } from './came-from.js';
import { findBox, shelf } from './find-again.js';
import { MEAT, stockUp, stockWord } from './stock-up.js';
import { infoOnlyFor, infoOnlySection } from './info-only.js';
import { ONLINE_SHOPS, onlineSection } from './online-shops.js';
import { joinedFor, joinedCard } from './joined.js';
import { canWrite } from './messages.js';

const $ = id => document.getElementById(id);
const STATIONS = ['liwa', 'madinat-zayed']; // the Al Dhafra stops with food near them
let data = null, local = null, station = null;
const seen = new Set(); // counted once a page visit, per listing
const wished = new Set(); // "Couldn't find…" taps sent this visit, as 'station|what': a redraw keeps them

// What is in each business's order and whether its menu is open: kept when the cards are drawn again (another language)
const orders = new Map();
const orderOf = id => { if (!orders.has(id)) orders.set(id, { counts: {}, takeHome: false, open: false }); return orders.get(id); };

// the demo, and the made-up examples, count nothing and send nothing
// and one phone adds one a day to each number, so a reload changes nothing. Only this phone knows it did.
const counted = (id, what) => {
  if (isDemo || String(id).startsWith('example-') || (src === 'own' && id === arrived)) return; // nor an owner looking at their own
  const date = dubaiDate(now()), kept = load('viewed'), seen = kept?.date === date ? kept.seen : [], key = `${what} ${id}`;
  if (seen.includes(key)) return;
  save('viewed', { date, seen: [...seen, key] });
  count(id, what);
};

const wanted = () => location.hash.slice(1);
const examplesFor = (...args) => (isDemo ? madeUp(...args) : []); // made-up businesses only in the demo
const src = new URLSearchParams(location.search).get('src'), arrived = wanted(); // the mark a QR code or a shared link carries, and the business it opened
const opened = id => { const from = sourceOf(src, arrived, id); if (from) counted(id, from); };
let have = []; // businesses that say they have what visitors couldn't find (js/wish-answers.js)
let finder = null; // "What did you buy?" (js/find-again.js)

function stationName(id) {
  return pick(data?.stations.find(s => s.id === id)?.name ?? { en: id, ar: id });
}

function price(n) {
  return n === null || n === undefined ? null : t('food.price', { n: n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', Number.isInteger(n) ? {} : { minimumFractionDigits: 2 }) });
}

async function share(p) {
  counted(p.id, 'share');
  const url = listingLink(p.id), text = t('food.shareText', { name: p.name });
  if (navigator.share) {
    try { await navigator.share({ title: p.name, text, url }); return; } catch (error) { if (error.name === 'AbortError') return; }
  }
  // no share sheet (most computers): copy the link, and stay on the page
  try { await navigator.clipboard.writeText(`${text}\n${url}`); $('status').textContent = t('food.copied'); } catch { prompt('', url); }
}

const itemName = item => (language() === 'ar' && item.nameAr ? item.nameAr : item.name);

// The visitor's saved trip, if it is to this business's station, today or later
function tripHere(p) {
  const form = load('form');
  return form?.station === p.station && form.date >= dubaiDate(now()) ? form : null;
}

// When they must be at the station for the train home. We leave the drive out: the shop knows it better than we do.
const backBy = form => clockText((toMinutes(form.depart) + DAY - Math.max(form.backBefore ?? 0, RULES.backBefore)) % DAY);

// The WhatsApp message for an order, in the visitor's language: what, how many, the total, and the train
// they are on, from their plan, if it is for this station and today or later. Paid at pickup.
function orderText(p, picked, takeHome) {
  const form = tripHere(p);
  const lines = picked.lines.map(l => (l.item.price === null || l.item.price === undefined
    ? t('food.orderLine', { n: l.n, item: itemName(l.item) })
    : t('food.orderLinePrice', { n: l.n, item: itemName(l.item), price: price(l.n * l.item.price) })));
  const coming = form?.arrive ? t(form.by ? 'food.orderRoad' : 'food.orderTrain', { time: form.arrive, date: dateText(form.date) }) : null;
  const home = !form?.depart || !takeHome ? null : form.by ? t('food.orderRoadHome', { time: form.depart }) : t('food.orderHome', { train: form.depart, back: backBy(form) });
  return [t('food.orderHello', { name: p.name }), '', ...lines, '',
    picked.total > 0 ? t('food.orderTotal', { total: price(picked.total) }) : null, coming, home, t('food.orderPay')].filter(l => l !== null).join('\n');
}

// What they asked for, on this phone only: "Come back" on Now can offer it again (js/come-back.js).
function keepOrder(p, picked) {
  const order = { id: p.id, name: p.name, item: itemName(picked.lines[0].item), whatsapp: p.whatsapp ?? null, date: tripHere(p)?.date ?? dubaiDate(now()) };
  save('orders', [order, ...(load('orders') ?? []).filter(o => o.id !== p.id || o.date !== order.date)].slice(0, 30));
}

function menuList(p) {
  if (!p.menu.length) return el('p', { class: 'quiet' }, t('food.noMenu'));
  const sold = new Set(p.today?.soldOut ?? []);
  const canOrder = (p.example || Boolean(p.whatsapp)) && p.today?.status !== 'closed' && !['hotel', 'tour'].includes(p.kind); // a room is not picked up
  const kept = orderOf(p.id), { counts } = kept;
  const when = (home, word) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(home === kept.takeHome), onclick: e => {
    kept.takeHome = home;
    for (const b of e.currentTarget.parentNode.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === e.currentTarget));
    drawBar();
  } }, t(word));
  const choice = el('div', { class: 'basket-when', role: 'group', 'aria-label': t('food.when'), hidden: true },
    el('span', { 'aria-hidden': 'true' }, t('food.when')), when(false, 'food.whenArrive'), when(true, 'food.whenHome'));
  const bar = el('div', { class: 'basket', hidden: true, 'aria-live': 'polite' });
  const drawBar = () => {
    const picked = basket(p.menu, counts);
    bar.hidden = picked.count === 0;
    choice.hidden = bar.hidden || !tripHere(p)?.depart; // asked each time: the trip may be planned in another tab
    const sum = el('span', { class: 'basket-sum' }, t(picked.count === 1 ? 'food.basketOne' : 'food.basket', { n: picked.count, total: price(picked.total) }));
    if (p.example) { // nothing to send to: show the message a real listing would send on WhatsApp
      bar.replaceChildren(sum, el('p', { class: 'example-order' }, t('sample.order')), el('pre', { class: 'example-message', dir: 'auto' }, orderText(p, picked, kept.takeHome)));
      return;
    }
    bar.replaceChildren(sum,
      el('a', { class: 'food-btn main', href: chatLink(p.whatsapp ?? '', orderText(p, picked, kept.takeHome)), target: '_blank', rel: 'noopener',
        onclick: () => { counted(p.id, 'order'); keepOrder(p, picked); } }, icon('chat'), t('food.order')));
  };
  const step = (i, by, shown, name) => el('button', { type: 'button', class: 'step', 'aria-label': t(by > 0 ? 'food.more1' : 'food.less1', { item: name }),
    onclick: () => { counts[i] = Math.max(0, Math.min(20, (counts[i] ?? 0) + by)); shown.textContent = String(counts[i]); drawBar(); } }, icon(by > 0 ? 'plus' : 'minus'));
  if (canOrder) drawBar();
  const pics = p.menu.some(item => item.photo || item.picture); // no photos at all: no empty boxes either
  return el('div', {}, el('ul', { class: pics ? 'menu' : 'menu no-pics' }, p.menu.map((item, i) => {
    const out = sold.has(i), name = itemName(item);
    const shown = el('span', { class: 'step-n', 'aria-hidden': 'true' }, String(counts[i] ?? 0));
    return el('li', { class: out ? 'sold' : '' },
      item.photo || item.picture ? el('img', { src: item.picture ?? photoUrl(item.photo), alt: '', loading: 'lazy', width: 64, height: 64 }) : pics && el('span', { class: 'menu-dot', 'aria-hidden': 'true' }),
      el('span', { class: 'menu-name' }, name,
        item.price !== null && item.price !== undefined && el('span', { class: 'menu-price' }, price(item.price)),
        out && el('small', {}, t('food.soldOut'))),
      canOrder && !out ? el('span', { class: 'stepper' }, step(i, -1, shown, name), shown, step(i, 1, shown, name)) : el('span', {}));
  })), canOrder && choice, canOrder && bar, canOrder && !p.example && el('p', { class: 'basket-note' }, t('food.payAtPickup')));
}

// An example's menu opens over the page: one big picture for each dish
function menuSheet(p, kept) {
  const id = `menu-title-${p.id}`;
  const sheet = el('dialog', { class: 'sheet menu-sheet', id: `menu-${p.id}`, 'aria-labelledby': id, onclose: () => { if (sheet.isConnected) kept.open = false; }, onclick: e => { if (e.target === sheet) sheet.close(); } },
    el('div', { class: 'sheet-head' }, el('h2', { id, dir: 'auto' }, p.name),
      el('button', { class: 'sheet-close', type: 'button', 'aria-label': t('close'), onclick: () => sheet.close() }, icon('close'))),
    el('div', { class: 'sheet-body' }, el('p', { class: 'menu-tag' }, t('sample.tag')), menuList(p)));
  return sheet;
}

function card(p) {
  const s = data.stations.find(x => x.id === station);
  const far = s && !p.example ? distanceFrom(p, s) : null;
  const kept = orderOf(p.id);
  const stay = p.kind === 'hotel' || p.kind === 'tour', open = stay ? 'food.prices' : 'food.menu', shut = stay ? 'food.hidePrices' : 'food.hideMenu'; // no food menu there
  const menu = p.example ? menuSheet(p, kept) : el('div', { class: 'food-menu', id: `menu-${p.id}`, hidden: !kept.open }, menuList(p));
  const toggle = p.example ? el('button', { class: 'food-btn main', type: 'button', 'aria-haspopup': 'dialog', onclick: () => { kept.open = true; menu.showModal(); } }, icon('restaurant'), el('span', {}, t('food.menu'))) : el('button', { class: 'food-btn', type: 'button', 'aria-expanded': String(kept.open), 'aria-controls': menu.id, onclick: () => {
    menu.hidden = !menu.hidden;
    kept.open = !menu.hidden;
    toggle.setAttribute('aria-expanded', String(!menu.hidden));
    toggle.lastChild.textContent = t(menu.hidden ? open : shut);
    if (!menu.hidden) { counted(p.id, 'menu'); opened(p.id); }
  } }, icon('restaurant'), el('span', {}, t(kept.open ? shut : open)));
  const li = el('li', { class: `food-card${p.example ? ' example' : ''}`, id: p.id, 'data-id': p.id },
    p.cover || p.picture ? el('img', { class: 'food-cover', src: p.picture ?? photoUrl(p.cover), alt: '', loading: 'lazy' }) : el('div', { class: 'food-cover none', 'aria-hidden': 'true' }, icon(p.kind === 'cafe' ? 'cafe' : p.kind === 'hotel' ? 'hotel' : p.kind === 'tour' ? 'car' : p.kind === 'farm' ? 'farm' : p.kind === 'shop' ? 'shop' : p.kind === 'stall' ? 'stall' : 'restaurant')),
    el('div', { class: 'food-body' },
      el('div', { class: 'food-head' }, el('h2', { dir: 'auto' }, p.name), !p.example && heart(p.id, p.name)),
      p.example && el('p', { class: 'demo-tag' }, t('sample.tag')),
      el('p', { class: 'food-kind' }, [t(`food.kind.${p.kind}`), far].filter(Boolean).join(' · '),
        p.today?.status && el('span', { class: `food-today ${p.today.status}` }, t(`food.status.${p.today.status}`))),
      p.checkFirst && el('p', { class: 'food-check' }, t('food.checkFirst')),
      p.about && el('p', { class: 'food-about', dir: 'auto' }, p.about),
      p.facts?.length > 0 && el('p', { class: 'food-facts' }, icon('check'), el('span', {}, p.facts.map(f => t(`food.facts.${f}`)).join(' · '))),
      el('div', { class: 'food-go' },
        (p.menu.length > 0 || !stay) && toggle,
        ...(p.example ? [] : [
        el('a', { class: 'food-btn main', href: directionsLink(p), target: '_blank', rel: 'noopener', onclick: () => counted(p.id, 'directions') }, icon('go'), t('food.directions')),
        p.phone && el('a', { class: 'food-btn', href: phoneLink(p.phone), 'aria-label': `${t('food.call')}: ${p.name}` }, icon('phone'), el('span', {}, t('food.call'))),
        p.whatsapp && el('a', { class: 'food-btn', href: chatLink(p.whatsapp, t('food.hello', { name: p.name })), target: '_blank', rel: 'noopener' }, icon('chat'), el('span', {}, t('food.whatsapp'))),
        el('button', { class: 'food-btn', type: 'button', onclick: () => share(p) }, icon('share'), el('span', {}, t('food.share')))])),
      (p.menu.length > 0 || !stay) && menu,
      !p.example && el('button', { type: 'button', class: 'link food-report', onclick: () => report(p) }, t('food.report'))));
  return li;
}

// What we can give at once for something they couldn't find: a real number or a real shop. Nothing we don't know.
function helpNow(what) {
  const go = (name, links) => el('p', {}, el('strong', { dir: 'auto' }, name), ...links.filter(Boolean));
  const call = phone => phone && el('a', { class: 'food-btn', href: phoneLink(phone) }, icon('phone'), el('span', { dir: 'ltr' }, phone));
  if (what === 'taxi') { const taxi = taxiOf(data.rides, station); return taxi && go(pick(taxi.name), [call(taxi.phone)]); }
  if (what === 'meat' && station === 'liwa') {
    return go(stockWord('meat'), MEAT.filter(m => m.station !== station).map(m => el('a', { class: 'food-btn', href: phoneLink(m.phone) }, icon('phone'), el('span', {}, pick(m.name)))));
  }
  const shop = what === 'dates' && data.places.find(p => p.id === 'liwa-dates-store' && p.nearestStation === station);
  return shop ? go(pick(shop.name), [call(shop.phone), el('a', { class: 'food-btn', href: directionsLink(shop), target: '_blank', rel: 'noopener' }, icon('go'), t('food.directions'))]) : null;
}

async function report(p) {
  const told = load('reported') ?? [];
  if (told.includes(p.id)) { $('status').textContent = t('food.reported'); return; } // once from each phone
  if (!confirm(t('food.reportSure'))) return;
  try { await reportListing(p.id); save('reported', [...told, p.id]); $('status').textContent = t('food.reported'); } catch { $('status').textContent = t('food.offline'); }
}

function distanceFrom(p, s) {
  const n = km(p, s);
  return n < 0.3 ? t('food.here', { station: pick(s.name) }) : t('food.km', { n: n < 10 ? n.toFixed(1) : Math.round(n), station: pick(s.name) });
}

const watcher = 'IntersectionObserver' in globalThis ? new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting && !seen.has(e.target.dataset.id)) { seen.add(e.target.dataset.id); counted(e.target.dataset.id, 'view'); }
}, { threshold: 0.5 }) : null;

// Food left today, above the list. Drawn again only when something changed, so a link in it keeps its focus.
const exampleEnds = isDemo ? { date: dubaiDate(now()), until: exampleUntil(now()) } : null;
let leftDrawn = null;
function drawLeft() {
  const here = (local ?? []).filter(p => p.station === station);
  const nodes = leftSection([...here, ...examplesFor(station, language(), here.length, exampleEnds)], counted);
  const looks = nodes.map(n => n.outerHTML).join('');
  if (looks === leftDrawn) return;
  leftDrawn = looks;
  $('left')?.replaceChildren(...nodes);
}

// Gone at its time, even on a page left open; and coming back to the page asks what is left now.
function keepLeft() {
  setInterval(drawLeft, 20000);
  if (isDemo) return;
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) return;
    drawLeft();
    const fresh = await listings().catch(() => null);
    if (!fresh || !local) return;
    const left = new Map(fresh.map(p => [p.id, p.left]));
    for (const p of local) p.left = left.get(p.id) ?? null;
    drawLeft();
  });
}

function draw() {
  $('stations').replaceChildren(...STATIONS.map(id => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(id === station),
    onclick: () => {
      if (wanted()) history.replaceState(history.state, '', location.pathname + location.search); // or open() goes back to the linked place's station
      station = id; measured = null; save('foodStation', id); draw(); $('stations').querySelector('[aria-pressed="true"]')?.focus(); } }, stationName(id))));
  $('stations').setAttribute('aria-label', t('food.near'));
  const here = (local ?? []).filter(p => p.station === station), s = data.stations.find(x => x.id === station);
  drawLeft();
  watcher?.disconnect();
  $('list').replaceChildren(...here.map(card));
  for (const li of $('list').children) watcher?.observe(li);
  $('online')?.replaceChildren(...onlineSection(ONLINE_SHOPS, price, joinedFor(data.places, station).map(p => joinedCard(p, isDemo || !canWrite(p) ? null : `car.html?lang=${language()}#place=${p.id}`)))); // shops that deliver, then local places near this station
  const info = infoOnlyFor(station); // owners who agreed, but whom visitors cannot go to now
  $('infoOnly')?.replaceChildren(...infoOnlySection(info));
  const examples = examplesFor(station, language(), here.length);
  $('examples').replaceChildren(...(examples.length ? [
    // folded, below the real places; open in the demo, and kept open when the page is drawn again
    el('details', { class: 'gap-more', open: isDemo || Boolean($('examples').querySelector('details')?.open) }, el('summary', {}, t('sample.title')),
      el('p', { class: 'quiet' }, t(here.length || info.length ? 'sample.whyFew' : 'sample.why')),
      el('ul', { class: 'food-list' }, examples.map(card)))] : []));
  for (const p of examples) if (orderOf(p.id).open) $(`menu-${p.id}`).showModal(); // drawn again in another language: still open
  if (s) $('stock').replaceChildren(stockUp(s, data.essentials, { open: $('stock').firstChild ? $('stock').firstChild.open : wanted() === 'stock' }));
  $('wishes').replaceChildren(wishCard(station, { sent: wished, help: helpNow, open: Boolean($('wishes').querySelector('details')?.open), have: have.filter(h => h.station === station), example: isDemo }));
  finder?.draw();
  $('status').textContent = local === null ? t('food.offline') : '';
  $('moreTitle').textContent = t('food.more');
  drawPlaces();
  $('foot').replaceChildren(
    el('a', { class: 'link', href: 'mine.html' }, icon('plus'), t('food.add')));
  open();
}

// Where distances are measured from. Chosen here, or your trip's own start; with no trip the town, as most people drive.
let measured = null;
function drawPlaces() {
  const s = data.stations.find(x => x.id === station), today = dubaiDate(now()), town = `town-${station}`, trip = tripHere({ station });
  const place = id => data.places.find(p => p.id === startOf({ station, by: 'car', start: id }) && typeof p.lat === 'number');
  const festival = data.places.find(p => p.kind === 'festival' && p.nearestStation === station && runsOn(p, today)); // half an hour's drive from town
  const own = trip?.by && trip.start && place(trip.start) ? trip.start : null;
  const from = measured ?? (trip && !trip.by ? station : own ?? town);
  const names = new Map([[town, t(`towns.${town}`)], [station, t('trainCal.place', { station: stationName(station) })], ...[festival, own && own !== town && place(own)].filter(Boolean).map(p => [p.id, p === festival ? pick(p.name).replace(/.*\((.+)\)/, '$1') : pick(p.name)])]); // "Liwa Festival", short enough for the menu
  begins = from === station ? null : place(from) ?? null;
  const choose = el('select', { id: 'start-from', onchange: () => { measured = choose.value; drawPlaces(); $('start-from').focus(); } }, [...names].map(([id, name]) => el('option', { value: id, selected: id === from }, name)));
  startRow = el('label', { class: 'open-when' }, el('span', {}, t('startFrom')), choose);
  drawOpen(s ? whereToEat(data, s, begins ?? s, today) : []);
}

// The places to eat, with the ones open when you get there first. "When" starts at your saved trip, or now.
let startRow = null;
let begins = null; // where a trip by road starts, to measure from; by train it is the station
let when = null; // 'now', 'trip' or minutes of today, once chosen
function drawOpen(places) {
  const today = dubaiDate(now()), minute = Math.floor((now() - Date.parse(`${today}T00:00:00+04:00`)) / 60000);
  const trip = tripHere({ station }), arrive = trip ? toMinutes(trip.arrive) : null;
  const ahead = arrive !== null && (trip.date > today || arrive > minute);
  if (when === null || (when === 'trip' && !ahead) || (typeof when === 'number' && when <= minute)) when = ahead ? 'trip' : 'now';
  const at = when === 'trip' ? { date: trip.date, minutes: arrive } : { date: today, minutes: when === 'now' ? minute : when };
  const times = Array.from({ length: 52 }, (_, i) => i * 30).filter(m => m > minute); // until 01:30 tonight
  const choose = el('select', { id: 'open-when', onchange: () => { when = ['now', 'trip'].includes(choose.value) ? choose.value : Number(choose.value); drawOpen(places); $('open-when').focus(); } },
    el('option', { value: 'now', selected: when === 'now' }, t('food.openNow')),
    ahead && el('option', { value: 'trip', selected: when === 'trip' }, t('food.openTrip', { date: dateText(trip.date), time: trip.arrive })),
    times.map(m => el('option', { value: String(m), selected: when === m }, clockText(m))));
  const full = p => data.places.find(x => x.id === p.id) ?? { ...p, hours: p.week };
  const rows = sortOpen(places.map(p => ({ ...full(p), row: p })), at.date, at.minutes, { today: cafeNow(now()).date });
  const said = new Map(rows.map(r => [r.place.row.id, { group: r.group, text: openText(r, r.place) }]));
  // the words that say you're coming, for the time chosen here: car.html writes them, then calls or opens WhatsApp or Instagram
  const tell = p => !isDemo && canWrite(full(p)) ? `car.html?lang=${language()}#place=${p.id}${when === 'now' ? '' : `&date=${at.date}&at=${at.minutes}`}${trip ? `&people=${trip.people}` : ''}` : null;
  const list = groups => eatList(rows.filter(r => groups.includes(r.group) === true).map(r => r.place.row), Boolean(begins), p => said.get(p.id), tell);
  const shut = rows.filter(r => r.group === 'closed').length;
  $('more').replaceChildren(el('div', { class: 'open-picks' }, el('label', { class: 'open-when' }, el('span', {}, t('food.openWhen')), choose), startRow),
    list(['left', 'open', 'unknown']),
    ...(shut ? [el('details', { class: 'gap-more' }, el('summary', {}, t('food.openShut', { n: shut })), list(['closed']))] : []));
}

// food.html#<id>: that business, scrolled to, menu open
function open() {
  const id = wanted(), p = [...(local ?? []), ...examplesFor(station, language())].find(x => x.id === id);
  // a shared link or QR code of a business visitors cannot see (yet): say so, instead of just showing the others
  // a place that joined (js/joined.js): food.html#sables-cafe-liwa, the link we send its owner
  const joined = !p && data.places.find(x => x.id === id && joinedFor(data.places, x.nearestStation).includes(x));
  if (joined) {
    if (joined.nearestStation !== station && STATIONS.includes(joined.nearestStation)) { station = joined.nearestStation; return draw(); }
    $(id)?.scrollIntoView({ block: 'start' });
    $(id)?.classList.add('picked');
    return;
  }
  if (id === 'stock') { $('stock').scrollIntoView({ block: 'start' }); return; } // from "Before the sand"
  // a shop that delivers: food.html#al-dhafra-honey. #online is the link its owner was sent
  const shop = ONLINE_SHOPS.find(x => x.id === id) ?? (id === 'online' && ONLINE_SHOPS[0]);
  if (shop) { $(shop.id)?.scrollIntoView({ block: 'start' }); $(shop.id)?.classList.add('picked'); return; }
  if (!p) { if (/^[0-9a-f]{16}$/.test(id) && local !== null) $('status').textContent = t('notListed'); return; }
  if (p.station !== station) { station = p.station; return draw(); }
  opened(id);
  const li = $(id);
  const button = li.querySelector('[aria-controls]');
  if (button?.getAttribute('aria-expanded') === 'false') button.click();
  li.scrollIntoView({ block: 'start' });
  li.classList.add('picked');
}

function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('food.pageTitle')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('title').textContent = t('food.title');
  if (data) draw();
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
  station = [params.get('station'), load('form')?.station, load('foodStation')].find(id => STATIONS.includes(id)) ?? 'liwa';
  drawWords();
  started();
  data = await loadData().catch(() => null);
  if (!data) { $('status').textContent = t('tripPage.offline'); return; }
  local = isDemo ? [] : await listings().catch(() => null); // the demo talks to no server
  finder = findBox({ stations: data.stations.filter(s => STATIONS.includes(s.id)), places: () => shelf({ local: local ?? [], online: ONLINE_SHOPS, places: data.places, eat: data.eat,
    examples: isDemo ? STATIONS.flatMap(id => examplesFor(id, language())) : [] }) });
  $('find')?.append(finder.node);
  drawWords();
  getWishes().then(answer => { have = answer.have ?? []; if (have.length) draw(); }).catch(() => {}); // no answer: the buttons still work
  loadReviews().then(fresh => { if (fresh) draw(); });
  keepLeft();
  addEventListener('hashchange', open);
  // the demo changes language with a message, not a reload (demo/demo.js)
  if (isDemo) addEventListener('message', e => { if (e.data?.type === 'lang' && ['en', 'ar'].includes(e.data.lang)) { setLanguage(e.data.lang); drawWords(); } });
  document.body.dataset.ready = 'true';
}

start();
