// Your business (mine.html): an owner adds their business free, with no account. The server answers a
// secret key that this phone keeps (store 'listing'); the edit link (mine.html#key=<id>.<key>) opens it on
// another phone. Once listed: how many visitors saw it, opened the menu, asked for directions or shared it,
// a link to share, and a QR code to print for the counter or the door.
import { el, icon } from './dom.js';
import { t, pick, setLanguage, language } from './words.js';
import { load, save, started } from './store.js';
import { loadData } from './data.js';
import { km, mapLink } from './eat.js';
import { qrSvg } from './qr.js';
import { KINDS, MOST, addListing, changeListing, ownListing, removeListing, addPhoto, shrinkPhoto, photoUrl,
  listingLink, scanLink, checkListing, placeFromLink } from './listing.js';

const $ = id => document.getElementById(id);
const STATIONS = ['liwa', 'madinat-zayed'];
let data = null, mine = null, own = null, editing = false, form = null;

const number = n => n.toLocaleString(language() === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');
const editLink = () => new URL(`mine.html#key=${mine.id}.${mine.key}`, location.href).href;

function blank() {
  return { name: '', kind: 'restaurant', about: '', lat: null, lon: null, station: 'liwa', phone: '', whatsapp: '',
    cover: null, coverFile: null, menu: [{ name: '', price: '', photo: null, file: null }] };
}

function fromListing(l) {
  return { ...l, about: l.about ?? '', phone: l.phone ?? '', whatsapp: l.whatsapp ?? '', coverFile: null,
    menu: l.menu.map(i => ({ name: i.name, price: i.price ?? '', photo: i.photo, file: null })) };
}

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
    const input = el('input', { type, value: form[key], maxLength: most, autocomplete: 'off', oninput: () => { form[key] = input.value; } });
    return input;
  };
  const kinds = el('div', { class: 'own-kinds', role: 'radiogroup', 'aria-label': t('own.kind') }, KINDS.map(k => el('button', {
    type: 'button', class: 'chip', role: 'radio', 'aria-checked': String(form.kind === k),
    onclick: () => { form.kind = k; for (const b of kinds.children) b.setAttribute('aria-checked', String(b.dataset.kind === k)); },
    'data-kind': k }, t(`food.kind.${k}`))));
  const paste = el('input', { type: 'text', inputMode: 'decimal', dir: 'ltr', placeholder: '23.14321, 53.78654', oninput: () => {
    const found = placeFromLink(paste.value);
    if (found) setPlace(found.lat, found.lon);
  } });
  const phone = text('phone', 30, 'tel'), whatsapp = text('whatsapp', 30, 'tel');
  // most owners chat on the same number: one box, unless they untick it
  const same = form.whatsapp === '' || form.whatsapp === form.phone;
  phone.addEventListener('input', () => { if (box.checked) form.whatsapp = form.phone; });
  const box = el('input', { type: 'checkbox', checked: same, onchange: () => { form.whatsapp = box.checked ? form.phone : ''; drawForm(); } });
  if (same) form.whatsapp = form.phone;
  const items = form.menu.map((item, i) => {
    const name = el('input', { type: 'text', value: item.name, maxLength: MOST.item, placeholder: t('own.item'), 'aria-label': `${t('own.item')} ${i + 1}`, oninput: () => { item.name = name.value; } });
    const cost = el('input', { type: 'text', inputMode: 'decimal', value: item.price, placeholder: t('own.priceShort'), 'aria-label': `${t('own.price')} ${i + 1}`, oninput: () => { item.price = cost.value; } });
    return el('li', { class: 'own-item' },
      photoPicker(item.photo, item.file, blob => { item.file = blob; drawForm(); }, t('own.itemPhoto')),
      el('div', { class: 'own-item-fields' }, name, cost),
      el('button', { type: 'button', class: 'own-x', 'aria-label': `${t('own.remove')} ${i + 1}`, onclick: () => { form.menu.splice(i, 1); drawForm(); } }, icon('close')));
  });
  $('mine').replaceChildren(el('form', { class: 'own-form', novalidate: true, onsubmit: e => { e.preventDefault(); send(); } },
    field(t('own.name'), text('name', MOST.name)),
    el('fieldset', {}, el('legend', {}, t('own.kind')), kinds),
    el('fieldset', {}, el('legend', {}, t('own.where')),
      el('button', { type: 'button', class: `own-here${form.lat === null ? '' : ' done'}`, id: 'here', onclick: here }, icon('go'),
        el('span', {}, el('strong', {}, t('own.here')), el('small', {}, t('own.hereWhy')))),
      el('div', { id: 'where-note' }, whereNote() ?? ''),
      el('details', { class: 'own-notthere' }, el('summary', {}, t('own.notThere')), field(t('own.paste'), paste, t('own.pasteHow')))),
    field(t('own.phone'), phone),
    el('label', { class: 'own-check' }, box, el('span', {}, t('own.samePhone'))),
    !same && field(t('own.whatsapp'), whatsapp),
    el('fieldset', {}, el('legend', {}, t('own.cover')),
      photoPicker(form.cover, form.coverFile, blob => { form.coverFile = blob; drawForm(); }, t('own.coverAdd'))),
    el('fieldset', {}, el('legend', {}, t('own.menuTitle')),
      el('ol', { class: 'own-menu' }, items),
      form.menu.length < MOST.menu && el('button', { type: 'button', class: 'own-btn', onclick: () => { form.menu.push({ name: '', price: '', photo: null, file: null }); drawForm(); } }, icon('plus'), t('own.itemAdd'))),
    field(t('own.about'), text('about', MOST.about)),
    el('button', { type: 'submit', class: 'big own-save', id: 'save' }, t('own.save')),
    mine && el('button', { type: 'button', class: 'link', onclick: () => { editing = false; draw(); } }, t('own.cancel'))));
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
  const checked = checkListing(form);
  if (checked.wrong) { say(t(`own.wrong.${checked.wrong}`), true); return; }
  const button = $('save');
  button.disabled = true;
  button.textContent = t('own.saving');
  try {
    const body = checked.body;
    if (!mine) {
      mine = await addListing({ ...body, cover: null, menu: body.menu.map(i => ({ ...i, photo: null })) });
      save('listing', mine);
    }
    // photos go one by one with the key, then the whole listing with their names
    if (form.coverFile) { form.cover = await addPhoto(mine.id, mine.key, form.coverFile); form.coverFile = null; }
    for (const item of form.menu) if (item.file) { item.photo = await addPhoto(mine.id, mine.key, item.file); item.file = null; }
    await changeListing(mine.id, mine.key, checkListing(form).body);
    editing = false;
    await refresh();
    say(t('own.saved'));
  } catch (error) {
    say(t(`own.wrong.${['offline', 'key', 'busy', 'big', 'wrong'].includes(error.why) ? (error.why === 'big' || error.why === 'wrong' ? 'photo' : error.why) : 'refused'}`), true);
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

function drawPaper() {
  const l = own.listing, url = scanLink(mine.id);
  $('paper').replaceChildren(el('div', { class: 'qr-card', dir: language() === 'ar' ? 'rtl' : 'ltr' },
    el('p', { class: 'qr-name' }, l.name),
    el('p', { class: 'qr-title' }, t('own.qrTitle')),
    el('div', { class: 'qr-code' }, qrSvg(url, t('own.qrTitle'))),
    el('p', { class: 'qr-note' }, t('own.qrNote')),
    el('p', { class: 'qr-link', dir: 'ltr' }, url.replace(/^https?:\/\//, '')),
    el('p', { class: 'qr-brand' }, t('appName'))));
}

function drawOwn() {
  const l = own.listing;
  const tiles = ['view', 'scan', 'menu', 'directions', 'share'].map(what => el('li', { class: 'own-tile' },
    el('span', { class: 'own-what' }, t(`own.what.${what}`)),
    el('strong', {}, number(own.counts[what].days14)),
    el('span', { class: 'own-today' }, `${t('own.today')}: ${number(own.counts[what].today)}`)));
  $('mine').replaceChildren(
    el('div', { class: 'own-head' },
      l.cover && el('img', { class: 'own-cover', src: photoUrl(l.cover), alt: '' }),
      el('div', {}, el('h2', {}, l.name),
        el('p', { class: `own-status ${own.shown ? 'shown' : 'waiting'}` }, icon(own.shown ? 'check' : 'clock'), t(`own.status.${own.shown ? 'shown' : 'waiting'}`)))),
    el('h3', {}, t('own.counts'), el('small', {}, ` · ${t('own.days14')}`)),
    el('ul', { class: 'own-tiles' }, tiles),
    el('div', { class: 'own-actions' },
      el('button', { type: 'button', class: 'own-btn main', onclick: shareIt }, icon('share'), t('own.shareIt')),
      el('button', { type: 'button', class: 'own-btn', onclick: () => { drawPaper(); print(); } }, icon('print'), t('own.qr')),
      el('a', { class: 'own-btn', href: listingLink(mine.id), target: '_blank' }, icon('restaurant'), t('own.open')),
      el('button', { type: 'button', class: 'own-btn', onclick: () => { editing = true; form = fromListing(l); draw(); } }, icon('dots'), t('own.edit'))),
    el('div', { class: 'own-keep' },
      el('button', { type: 'button', class: 'link', onclick: () => copy(editLink()) }, t('own.keepLink')),
      el('p', {}, t('own.keepNote')),
      el('button', { type: 'button', class: 'link danger', onclick: async () => {
        if (!confirm(t('own.deleteSure'))) return;
        try { await removeListing(mine.id, mine.key); } catch (error) { if (error.why !== 'gone') { say(t('own.wrong.refused'), true); return; } }
        mine = null; own = null; save('listing', null); form = blank(); draw();
      } }, t('own.delete'))));
  drawPaper();
}

async function refresh() {
  try { own = await ownListing(mine.id, mine.key); } catch (error) {
    if (error.why === 'gone' || error.why === 'key') { mine = null; own = null; save('listing', null); form = blank(); }
    else say(t('own.wrong.offline'), true);
  }
  draw();
}

function draw() {
  const listed = mine && own && !editing;
  $('title').textContent = t(listed ? 'own.pageTitle' : mine ? 'own.editTitle' : 'own.addTitle');
  $('lede').textContent = listed ? '' : t('own.addLede');
  $('lede').hidden = Boolean(listed);
  if (listed) drawOwn(); else drawForm();
}

function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${t('own.pageTitle')} · ${t('appName')}`;
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('kicker').textContent = t('own.kicker');
  $('foot').replaceChildren(el('a', { class: 'link', href: 'business.html' }, icon('clock'), t('own.back')),
    el('a', { class: 'link', href: 'food.html' }, icon('restaurant'), t('food.title')));
  if (data) draw();
}

async function start() {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    save('lang', language());
    drawWords();
    $('lang').focus();
  });
  // an edit link opened on this phone: keep its key, and take it out of the address bar
  const link = location.hash.match(/^#key=([0-9a-f]{16})\.([\w-]+)$/);
  if (link) { save('listing', { id: link[1], key: link[2] }); history.replaceState(null, '', location.pathname + location.search); }
  mine = load('listing');
  form = blank();
  drawWords();
  started();
  data = await loadData();
  if (mine) await refresh(); else draw();
  document.body.dataset.ready = 'true';
}

start();
