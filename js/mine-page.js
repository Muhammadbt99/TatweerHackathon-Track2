// Your business (mine.html): an owner adds their business free, with no account. The server answers a
// secret key that this phone keeps (store 'listing'); the edit link (mine.html#key=<id>.<key>) opens it on
// another phone. Once listed: how many visitors saw it, opened the menu, asked for directions or shared it,
// a link to share, and a QR code to print for the counter or the door.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, pick, setLanguage, language } from './words.js';
import { load, save, started, keepLang } from './store.js';
import { loadData } from './data.js';
import { now } from './clock.js';
import { clockText, dubaiDate, dubaiMinutes } from './time.js';
import { expectDay } from './expect.js';
import { forecast } from './forecast.js';
import { km, mapLink } from './eat.js';
import { qrSvg, qrMatrix } from './qr.js';
import { KINDS, MOST, setToday, addListing, changeListing, ownListing, removeListing, addPhoto, shrinkPhoto, photoUrl,
  listingLink, scanLink, checkListing, placeFromLink, isMapsLink, askMapsLink, inDhafra, FACTS } from './listing.js';
import { leftBox } from './left.js';
import { markHeard, sayBox } from './say-it.js';
import { stopListening } from './speech.js';
import { answerBox } from './wish-answers.js';
import { getWishes } from './wishes.js';
import { cameFrom } from './came-from.js';

const $ = id => document.getElementById(id);
const STATIONS = ['liwa', 'madinat-zayed'];
let data = null, mine = null, own = null, editing = false, form = null, riders = null, calendar = null, weather = {}, wishes = null;
const number = n => n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');

const editLink = () => new URL(`mine.html#key=${mine.id}.${mine.key}`, location.href).href;

function blank() {
  return { name: '', kind: 'restaurant', about: '', lat: null, lon: null, station: 'liwa', phone: '', whatsapp: '',
    cover: null, coverFile: null, facts: [], screen: new URLSearchParams(location.search).get('for') === 'screen', menu: [{ name: '', price: '', photo: null, file: null }] };
}

function fromListing(l) {
  // +971501234567 back to 050 123 4567, as owners write it
  const local = n => (n ? n.replace(/^\+971(5\d)(\d{3})(\d{4})$/, '0$1 $2 $3').replace(/^\+971(\d)(\d{3})(\d{4})$/, '0$1 $2 $3') : '');
  return { ...l, about: l.about ?? '', phone: local(l.phone), whatsapp: local(l.whatsapp), coverFile: null, facts: [...(l.facts ?? [])],
    menu: l.menu.map(i => ({ name: i.name, nameAr: i.nameAr ?? '', price: i.price ?? '', photo: i.photo, file: null })) };
}

const hasMore = f => Boolean(f.about || f.facts.length || f.menu.some(i => i.name || i.price || i.photo || i.file));

function nearest(lat, lon) {
  return STATIONS.map(id => data.stations.find(s => s.id === id)).filter(Boolean)
    .map(s => ({ s, km: km({ lat, lon }, s) })).sort((a, b) => a.km - b.km)[0];
}

// ---------- the form ----------

function field(label, input, note) {
  return el('label', { class: 'own-field' }, el('span', {}, label), input, note && el('small', {}, note));
}

function photoPicker(current, file, onPick, label) {
  const shown = file ? URL.createObjectURL(file) : current ? photoUrl(current) : null;
  const input = el('input', { type: 'file', accept: 'image/*', class: 'own-file', onchange: async () => {
    const picked = input.files[0];
    if (!picked) return;
    try { onPick(await shrinkPhoto(picked)); } catch { say(t('own.wrong.photo'), true); }
  } });
  return el('label', { class: 'own-photo' + (shown ? ' has' : '') },
    shown ? el('img', { src: shown, alt: '' }) : icon('plus'), el('span', {}, label), input);
}

function whereNote() {
  if (form.lat === null) return null;
  const near = nearest(form.lat, form.lon);
  return el('p', { class: 'own-where' }, icon('check'),
    el('span', {}, near ? t('own.fromStation', { n: near.km < 10 ? near.km.toFixed(1) : Math.round(near.km), station: pick(near.s.name) }) : t('own.placeSet')),
    el('a', { href: mapLink(form), target: '_blank', rel: 'noopener' }, t('own.check')));
}

function setPlace(lat, lon) {
  Object.assign(form, { lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6 });
  const near = nearest(form.lat, form.lon);
  if (near) form.station = near.s.id;
  $('where-note').replaceChildren(whereNote() ?? '');
  $('here').classList.toggle('done', true);
}

function drawForm() {
  const text = (key, most, type = 'text') => {
    const input = el('input', { type, value: form[key], maxLength: most, autocomplete: 'off', oninput: () => { form[key] = input.value; if ($('status').classList.contains('wrong')) say(''); } });
    return input;
  };
  const kinds = el('div', { class: 'own-kinds', role: 'radiogroup', 'aria-label': t('own.kind') }, KINDS.map(k => el('button', {
    type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(form.kind === k),
    onclick: () => { form.kind = k; form.kindPicked = true; form.heard?.delete('kind'); kindSet.classList.remove('heard'); kindSet.querySelector('.heard-tag')?.remove(); for (const b of kinds.children) b.setAttribute('aria-checked', String(b.dataset.kind === k)); },
    'data-kind': k }, t(`food.kind.${k}`))));
  const paste = el('input', { type: 'text', dir: 'ltr', autocomplete: 'off', placeholder: 'maps.app.goo.gl/…', oninput: () => useLink(paste) });
  const openMaps = el('a', { class: 'link', target: '_blank', rel: 'noopener', onpointerdown: () => aim(), onfocus: () => aim(), onclick: () => aim() }, t('own.openMaps'));
  const aim = () => { openMaps.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${form.name.trim() || 'Liwa'} Al Dhafra`)}`; };
  aim();
  const phone = text('phone', 30, 'tel'), whatsapp = text('whatsapp', 30, 'tel');
  // most owners chat on the same number: one box, unless they untick it
  form.same ??= form.whatsapp === '' || form.whatsapp === form.phone;
  const same = form.same;
  phone.addEventListener('input', () => { if (box.checked) form.whatsapp = form.phone; });
  const box = el('input', { type: 'checkbox', checked: same, onchange: () => { form.same = box.checked; form.whatsapp = box.checked ? form.phone : ''; drawForm(); } });
  if (same) form.whatsapp = form.phone;
  const items = form.menu.map((item, i) => {
    const name = el('input', { type: 'text', value: item.name, maxLength: MOST.item, placeholder: t('own.item'), 'aria-label': `${t('own.item')} ${i + 1}`, oninput: () => { item.name = name.value; } });
    const nameAr = el('input', { type: 'text', value: item.nameAr ?? '', maxLength: MOST.item, dir: 'rtl', lang: 'ar', placeholder: t('own.nameArShort'), 'aria-label': `${t('own.nameAr')} ${i + 1}`, oninput: () => { item.nameAr = nameAr.value; } });
    const cost = el('input', { type: 'text', inputMode: 'decimal', value: item.price, placeholder: t('own.priceShort'), 'aria-label': `${t('own.price')} ${i + 1}`, oninput: () => { item.price = cost.value; } });
    return markHeard(el('li', { class: 'own-item' },
      photoPicker(item.photo, item.file, blob => { item.file = blob; drawForm(); }, t('own.itemPhoto')),
      el('div', { class: 'own-item-fields' }, name, nameAr, cost),
      el('button', { type: 'button', class: 'own-x', 'aria-label': `${t('own.remove')} ${i + 1}`, onclick: () => { form.menu.splice(i, 1); drawForm(); } }, icon('close'))), item.heard, () => { item.heard = false; });
  });
  const check = (key, node) => markHeard(node, form.heard?.has(key), () => form.heard.delete(key)); // filled in from what they said (js/say-it.js)
  const kindSet = check('kind', el('fieldset', {}, el('legend', {}, t('own.kind')), kinds));
  $('mine').replaceChildren(el('form', { class: 'own-form', novalidate: true, onsubmit: e => { e.preventDefault(); send(); } },
    !mine && sayBox(form, { say, drawn: drawForm }),
    check('name', field(t('own.name'), text('name', MOST.name))),
    kindSet,
    el('fieldset', {}, el('legend', {}, t('own.where')),
      el('button', { type: 'button', class: `own-here${form.lat === null ? '' : ' done'}`, id: 'here', onclick: here }, icon('go'),
        el('span', {}, el('strong', {}, t('own.here')), el('small', {}, t('own.hereWhy')))),
      el('div', { id: 'where-note' }, whereNote() ?? ''),
      field(t('own.paste'), paste, t('own.pasteHow')), openMaps),
    check('phone', field(t('own.phone'), phone)),
    el('label', { class: 'own-check' }, box, el('span', {}, t('own.samePhone'))),
    !same && field(t('own.whatsapp'), whatsapp),
    el('fieldset', {}, el('legend', {}, t('own.cover')),
      photoPicker(form.cover, form.coverFile, blob => { form.coverFile = blob; drawForm(); }, t(form.cover || form.coverFile ? 'own.coverChange' : 'own.coverAdd'))),
    // everything optional behind one tap, open if it already holds something
    el('details', { class: 'wish own-more', open: form.more ?? hasMore(form), ontoggle: e => { form.more = e.currentTarget.open; } },
      el('summary', {}, icon('plus'), el('span', {}, t('own.more'))),
      el('fieldset', {}, el('legend', { class: 'sr' }, t('own.menuTitle')),
        el('ol', { class: 'own-menu' }, items),
        form.menu.length < MOST.menu && el('button', { type: 'button', class: 'own-btn', onclick: () => { form.menu.push({ name: '', price: '', photo: null, file: null }); drawForm(); } }, icon('plus'), t('own.itemAdd'))),
      el('fieldset', { class: 'own-facts' }, el('legend', {}, t('own.facts')), el('p', { class: 'quiet' }, t('own.factsWhy')),
        el('div', { class: 'own-kinds' }, FACTS.map(f => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(form.facts.includes(f)), onclick: e => {
          form.facts = form.facts.includes(f) ? form.facts.filter(x => x !== f) : [...form.facts, f];
          e.currentTarget.setAttribute('aria-pressed', String(form.facts.includes(f)));
        } }, t(`food.facts.${f}`))))),
      check('about', field(t('own.about'), text('about', MOST.about)))),
    el('label', { class: 'own-check', id: 'want-screen' }, el('input', { type: 'checkbox', checked: Boolean(form.screen), onchange: e => { form.screen = e.currentTarget.checked; } }), el('span', {}, t('own.wantScreen'))),
    el('button', { type: 'submit', class: 'big own-save', id: 'save' }, t('own.save')),
    mine && el('button', { type: 'button', class: 'link', onclick: () => { editing = false; draw(); } }, t('own.cancel'))));
}

// A Google Maps link, or map numbers: the place is set as soon as it is pasted.
async function useLink(input) {
  const text = input.value.trim(), long = placeFromLink(text);
  const set = found => { if (inDhafra(found)) { say(''); setPlace(found.lat, found.lon); } else say(t('own.wrong.far'), true); };
  if (long) return set(long);
  if (!isMapsLink(text)) return;
  say(t('own.finding'));
  try {
    const found = await askMapsLink(text);
    if (input.value.trim() === text) set(found);
  } catch (error) {
    if (input.value.trim() === text) say(t(error.why === 'offline' ? 'own.noNet' : 'own.badLink'), true);
  }
}

function here() {
  if (!navigator.geolocation) { say(t('own.noLocation'), true); return; }
  // the owner's own place, asked for by the owner: it becomes the listing's address, nothing else is kept
  navigator.geolocation.getCurrentPosition(p => setPlace(p.coords.latitude, p.coords.longitude),
    () => say(t('own.noLocation'), true), { enableHighAccuracy: true, timeout: 15000 });
}

function say(text, wrong = false) {
  $('status').textContent = text;
  $('status').classList.toggle('wrong', wrong);
}

async function send() {
  stopListening();
  const checked = checkListing(form);
  if (['menu', 'price', 'about'].includes(checked.wrong)) document.querySelector('.own-more').open = true;
  if (checked.wrong) { say(t(`own.wrong.${checked.wrong}`), true); return; }
  const button = $('save');
  button.disabled = true;
  button.textContent = t('own.saving');
  let sending = false; // a photo is on its way, so a "no" is about the photo
  try {
    const body = checked.body;
    if (!mine) {
      mine = await addListing({ ...body, cover: null, menu: body.menu.map(i => ({ ...i, photo: null })) });
      save('listing', mine);
    }
    // photos go one by one with the key, then the whole listing with their names
    sending = true;
    if (form.coverFile) { form.cover = await addPhoto(mine.id, mine.key, form.coverFile); form.coverFile = null; }
    for (const item of form.menu) if (item.file) { item.photo = await addPhoto(mine.id, mine.key, item.file); item.file = null; }
    sending = false;
    await changeListing(mine.id, mine.key, checkListing(form).body);
    editing = false;
    await refresh();
    say(t('own.saved')); // the status under the name says the rest
  } catch (error) {
    say(t(`own.wrong.${['offline', 'key', 'busy', 'big', 'wrong'].includes(error.why) ? (error.why === 'big' || (error.why === 'wrong' && sending) ? 'photo' : error.why === 'wrong' ? 'refused' : error.why) : 'refused'}`), true);
    button.disabled = false;
    button.textContent = t('own.save');
  }
}

// ---------- once listed ----------

async function copy(text) {
  try { await navigator.clipboard.writeText(text); say(t('own.copied')); } catch { prompt('', text); }
}

async function shareIt() {
  const url = listingLink(mine.id), text = t('food.shareText', { name: own.listing.name });
  if (navigator.share) {
    try { await navigator.share({ title: own.listing.name, text, url }); return; } catch (error) { if (error.name === 'AbortError') return; }
  }
  copy(`${text}\n${url}`);
}

// The printed QR code: a card for the counter (A5), or a sheet of small stickers for bags and boxes.
// Its words are in both languages, whichever the owner is reading.
function drawPaper(kind = 'card') {
  const l = own.listing, url = scanLink(mine.id), wa = l.whatsapp ?? l.phone;
  const top = l.menu.filter(i => i.price !== null && i.price !== undefined).slice(0, 2);
  const both = key => el('span', { class: 'qr-both' }, el('span', { lang: 'en', dir: 'ltr' }, t(key, {}, 'en')), el('span', { lang: 'ar', dir: 'rtl' }, t(key, {}, 'ar')));
  const near = nearest(l.lat, l.lon);
  const card = () => el('div', { class: 'qr-card' },
    l.cover && el('img', { class: 'qr-cover', src: photoUrl(l.cover), alt: '' }),
    el('p', { class: 'qr-name' }, l.name),
    el('p', { class: 'qr-title' }, both('own.qrTitle')),
    el('div', { class: 'qr-code' }, qrSvg(url, t('own.qrTitle'))),
    top.length > 0 && el('ul', { class: 'qr-items' }, top.map(i => el('li', {}, el('span', {}, i.name), el('strong', {}, t('food.price', { n: i.price }, 'en'))))),
    wa && el('p', { class: 'qr-wa', dir: 'ltr' }, icon('chat'), wa.replace(/^\+971/, '0')),
    near && el('p', { class: 'qr-near' }, t('own.fromStation', { n: near.km < 10 ? near.km.toFixed(1) : Math.round(near.km), station: pick(near.s.name, 'en') }, 'en')),
    el('p', { class: 'qr-brand' }, t('appName', {}, 'en'), ' · ', t('appName', {}, 'ar')));
  const sticker = () => el('div', { class: 'qr-sticker' }, el('div', { class: 'qr-code' }, qrSvg(url, t('own.qrTitle'))), el('p', {}, l.name), el('p', {}, both('own.qrTitle')));
  $('paper').className = `qr-paper ${kind}`;
  $('paper').replaceChildren(...(kind === 'card' ? [card()] : Array.from({ length: 9 }, sticker)));
}

// The same card as a picture, to post to a WhatsApp status or send to customers.
async function picture() {
  const l = own.listing, url = scanLink(mine.id), dark = qrMatrix(url);
  const W = 1080, H = 1920, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
  await document.fonts.ready;
  g.fillStyle = '#13214a'; g.fillRect(0, 0, W, H);
  let y = 120;
  if (l.cover) {
    const img = await new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = photoUrl(l.cover); });
    if (img) { const h = 560, s = Math.max(W / img.width, h / img.height); g.save(); g.beginPath(); g.rect(0, 0, W, h); g.clip(); g.drawImage(img, (W - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s); g.restore(); y = 660; }
  }
  g.textAlign = 'center'; g.fillStyle = '#fbf0da';
  g.font = '400 88px Lalezar, sans-serif'; g.fillText(l.name, W / 2, y, W - 120); y += 90;
  g.fillStyle = '#e5b04c'; g.font = '400 60px Lalezar, sans-serif';
  g.fillText(t('own.qrTitle', {}, 'en'), W / 2, y, W - 120); y += 76;
  g.font = '600 52px Alexandria, sans-serif'; g.fillText(t('own.qrTitle', {}, 'ar'), W / 2, y, W - 120); y += 50;
  const size = 620, cell = size / (dark.length + 8), x0 = (W - size) / 2;
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0 - 20, y, size + 40, size + 40, 32); g.fill();
  g.fillStyle = '#000';
  dark.forEach((row, r) => row.forEach((on, k) => { if (on) g.fillRect(x0 + (k + 4) * cell, y + 20 + (r + 4) * cell, Math.ceil(cell), Math.ceil(cell)); }));
  y += size + 120;
  g.fillStyle = '#fbf0da'; g.font = '600 46px Alexandria, sans-serif';
  for (const i of l.menu.filter(i => i.price !== null && i.price !== undefined).slice(0, 3)) { g.fillText(`${i.name} · ${t('food.price', { n: i.price }, 'en')}`, W / 2, y, W - 120); y += 64; }
  const wa = l.whatsapp ?? l.phone;
  if (wa) { g.fillStyle = '#25d366'; g.font = '700 50px Alexandria, sans-serif'; g.fillText(`WhatsApp ${wa.replace(/^\+971/, '0')}`, W / 2, Math.max(y + 20, H - 200)); }
  g.fillStyle = '#e5b04c'; g.font = '400 50px Lalezar, sans-serif'; g.fillText(`${t('appName', {}, 'en')} · ${t('appName', {}, 'ar')}`, W / 2, H - 100);
  const blob = await new Promise(done => c.toBlob(done, 'image/png'));
  const file = new File([blob], 'qadimoon-qr.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (error) { if (error.name === 'AbortError') return; } }
  const a = el('a', { href: URL.createObjectURL(blob), download: 'qadimoon-qr.png' });
  document.body.append(a); a.click(); a.remove();
}

// Today: open, busy or closed, and what has sold out. Shown to visitors at once, and gone tomorrow.
function todayBox() {
  const today = { status: own.listing.today?.status ?? null, soldOut: [...(own.listing.today?.soldOut ?? [])] };
  const sendToday = async () => {
    try { await setToday(mine.id, mine.key, today); own.listing.today = { ...today }; say(t('own.todaySaved')); } catch { say(t('own.wrong.offline'), true); }
  };
  const chips = el('div', { class: 'own-kinds', role: 'group', 'aria-label': t('own.todayTitle') }, ['open', 'busy', 'closed'].map(st => el('button', {
    type: 'button', class: 'chip', 'aria-pressed': String(today.status === st),
    onclick: e => { today.status = today.status === st ? null : st; for (const b of chips.children) b.setAttribute('aria-pressed', String(b === e.currentTarget && today.status !== null)); sendToday(); } },
  t(`food.status.${st}`))));
  const sold = own.listing.menu.length > 0 && el('ul', { class: 'own-sold' }, own.listing.menu.map((item, i) => {
    const box = el('input', { type: 'checkbox', checked: today.soldOut.includes(i), onchange: () => {
      today.soldOut = box.checked ? [...today.soldOut, i] : today.soldOut.filter(x => x !== i); sendToday(); } });
    return el('li', {}, el('label', { class: 'own-check' }, box, el('span', {}, item.name)));
  }));
  return el('section', { class: 'own-today-box' }, el('h3', {}, t('own.todayTitle')), chips,
    sold && el('h4', {}, t('food.soldOut')), sold);
}

// Today at the business's station: each train still to come, with a ready post: "open for the 15:30 train", with the link.
function trainsBox() {
  if (!data || !riders || !calendar) return null;
  const l = own.listing, station = pick(data.stations.find(s => s.id === l.station)?.name ?? l.station);
  const today = dubaiDate(now()), minute = dubaiMinutes(now(), today);
  const v = expectDay({ data, riders, calendar, weather, date: today, station: l.station }).visitors;
  const coming = v.byTrain.filter(x => x.at >= minute - 15);
  const post = async at => {
    const link = listingLink(mine.id), closed = l.today?.status === 'closed';
    const text = t(closed ? 'ownTrains.textClosed' : 'ownTrains.text', { name: l.name, time: clockText(at), station, link });
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch (error) { if (error.name === 'AbortError') return; }
    }
    copy(text);
  };
  return el('section', { class: 'own-trains' }, el('h3', {}, t('ownTrains.title')),
    coming.length ? el('ul', {}, coming.map(x => el('li', {},
      el('span', { class: 'own-train-time' }, icon('train'), t('ownTrains.arrives', { time: clockText(x.at) })),
      own.shown && el('button', { type: 'button', class: 'own-btn', onclick: () => post(x.at) }, icon('share'), t('ownTrains.post')))))
      : el('p', { class: 'quiet' }, v.arrive.length ? t('ownTrains.none', { station }) : t('biz.noTimesDay')),
    el('a', { class: 'link', href: `business.html?lang=${language()}` }, t('ownTrains.more')));
}

function drawOwn() {
  const l = own.listing;
  const tiles = ['view', ...(own.counts.link ? [] : ['scan']), 'menu', 'directions', 'share', 'order'].map(what => el('li', { class: 'own-tile' },
    el('span', { class: 'own-what' }, t(`own.what.${what}`)),
    el('strong', {}, number(own.counts[what].days14)),
    el('span', { class: 'own-today' }, `${t('own.today')}: ${number(own.counts[what].today)}`)));
  const printAs = kind => { drawPaper(kind); print(); };
  $('mine').replaceChildren(...[
    el('div', { class: 'own-head' },
      l.cover && el('img', { class: 'own-cover', src: photoUrl(l.cover), alt: '' }),
      el('div', {}, el('h2', {}, l.name),
        el('p', { class: `own-status ${own.shown ? 'shown' : 'waiting'}` }, icon(own.shown ? 'check' : 'clock'), t(`own.status.${own.shown ? 'shown' : 'waiting'}`)))),
    el('div', { class: 'own-actions' },
      own.shown && el('button', { type: 'button', class: 'own-btn main', onclick: shareIt }, icon('share'), t('own.shareIt')),
      el('button', { type: 'button', class: 'own-btn', onclick: () => { editing = true; form = fromListing(l); draw(); } }, icon('dots'), t('own.edit'))),
    !own.shown && el('p', { class: 'quiet own-approved' }, t('whenApproved')),
    ...(own.shown ? [todayBox(), leftBox({ mine, own, say })] : []), // nobody sees these until we approve it
    own.shown && answerBox({ mine, own, wishes, station: pick(data.stations.find(s => s.id === l.station)?.name ?? l.station), say }),
    trainsBox(),
    ...(own.shown ? [el('h3', {}, t('own.counts'), el('small', {}, ` · ${t('own.days14')}`)), el('ul', { class: 'own-tiles' }, tiles), cameFrom(own.counts, number)] : []),
    el('h3', {}, t('own.qrGroup')),
    el('div', { class: 'own-actions three' },
      el('button', { type: 'button', class: 'own-btn', onclick: () => printAs('card') }, icon('print'), t('own.qrCard')),
      el('button', { type: 'button', class: 'own-btn', onclick: () => printAs('sticker') }, icon('print'), t('own.qrSticker')),
      el('button', { type: 'button', class: 'own-btn', onclick: () => picture().catch(() => say(t('own.wrong.refused'), true)) }, icon('share'), t('own.qrPicture'))),
    el('div', { class: 'own-keep' },
      own.shown && el('a', { class: 'link', href: `food.html?src=own&lang=${language()}#${mine.id}`, target: '_blank' }, t('own.open')),
      el('button', { type: 'button', class: 'link', onclick: () => copy(editLink()) }, t('own.keepLink')),
      el('p', {}, t('own.keepNote')),
      el('button', { type: 'button', class: 'link danger', onclick: async () => {
        if (!confirm(t('own.deleteSure'))) return;
        try { await removeListing(mine.id, mine.key); } catch (error) { if (error.why !== 'gone') { say(t('own.wrong.refused'), true); return; } }
        mine = null; own = null; save('listing', null); form = blank(); draw();
      } }, t('own.delete')))].filter(Boolean));
  drawPaper();
}

async function refresh() {
  const looked = wishes ?? getWishes().catch(() => null); // asked together: the page waits once
  try { own = await ownListing(mine.id, mine.key); } catch (error) {
    if (error.why === 'gone' || error.why === 'key') { mine = null; own = null; save('listing', null); form = blank(); }
    else say(t('own.wrong.offline'), true);
  }
  wishes = await looked;
  draw();
}

function draw() {
  const listed = mine && own && !editing;
  $('title').textContent = t(listed ? 'own.pageTitle' : mine ? 'own.editTitle' : 'own.addTitle');
  $('lede').textContent = mine ? '' : t('own.addLede'); // said once, when adding
  $('lede').hidden = Boolean(mine);
  if (listed) drawOwn(); else drawForm();
}

function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('own.pageTitle')} · ${t('appName')}`;
  drawBack($('brand').parentNode, 'business.html');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('kicker').textContent = t('own.kicker');
  if ($('for-screen')) $('for-screen').textContent = t('own.forScreen');
  $('foot').replaceChildren(el('a', { class: 'link', href: 'business.html' }, icon('clock'), t('own.back')),
    el('a', { class: 'link', href: 'food.html' }, icon('restaurant'), t('food.title')));
  if (data) draw();
}

async function start() {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    keepLang(language());
    drawWords();
    $('lang').focus();
  });
  // an edit link opened on this phone: keep its key, and take it out of the address bar
  const link = location.hash.match(/^#key=([0-9a-f]{16})\.([\w-]+)$/);
  if (link) { save('listing', { id: link[1], key: link[2] }); history.replaceState(history.state, '', location.pathname + location.search); }
  mine = load('listing');
  form = blank();
  if (!mine && new URLSearchParams(location.search).get('for') === 'screen') $('mine').before(el('p', { class: 'own-first', id: 'for-screen' }));
  drawWords();
  started();
  data = await loadData().catch(() => null);
  if (!data) { say(t('tripPage.offline'), true); return; }
  // for today's expected visitors (js/expect.js): nice to have, never a reason not to start
  const json = name => fetch(`data/${name}.json`).then(r => r.json());
  [riders, calendar] = await Promise.all([json('riders'), json('calendar')]).catch(() => [null, null]);
  if (mine) await refresh(); else draw();
  if (location.hash === '#wishes') $('wishes')?.scrollIntoView(); // from business.html
  // the weather only nudges today's number: it comes when it comes, and the form never waits for it
  forecast().then(days => { weather = days; if (own && !editing && document.activeElement === document.body) draw(); });
  document.body.dataset.ready = 'true';
}

start();
