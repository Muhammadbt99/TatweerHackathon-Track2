// Local businesses on Qadimoon: what the food page and the owner's page share. The server keeps them
// (listings.py); this file talks to it, makes photos small on the phone, and builds the links.
import { km } from './eat.js';
import { callLink, whatsappLink } from './messages.js';
import { readPrice } from './worth.js';

export const KINDS = ['restaurant', 'cafe', 'stall', 'shop', 'farm', 'hotel', 'tour', 'other'];
export const MOST = { name: 60, about: 140, item: 40, menu: 20, price: 10000 }; // listings.py checks the same
export const PHOTO_MOST = 300_000; // bytes; listings.py PHOTO_MOST
const PATIENCE = 8000;

const problem = why => Object.assign(new Error(why), { why });

async function ask(method, path, { body, key, photo } = {}) {
  let response;
  try {
    response = await fetch(`api/${path}`, {
      method, cache: 'no-store', signal: AbortSignal.timeout(photo ? 30000 : PATIENCE),
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(photo && { 'Content-Type': 'image/jpeg' }), ...(key && { 'X-Listing-Key': key }) },
      body: photo ?? (body && JSON.stringify(body)),
    });
  } catch { throw problem('offline'); }
  if (!response.ok) throw problem({ 400: 'wrong', 403: 'key', 404: 'gone', 413: 'big', 429: 'busy' }[response.status] ?? 'refused');
  const answer = await response.json().catch(() => null);
  if (answer?.ok !== true) throw problem('refused');
  return answer;
}

export const listings = () => ask('GET', 'listings').then(a => a.listings);
export const ownListing = (id, key) => ask('GET', `listings/${id}`, { key });
export const addListing = body => ask('POST', 'listings', { body });
export const changeListing = (id, key, body) => ask('PUT', `listings/${id}`, { key, body });
export const removeListing = (id, key) => ask('DELETE', `listings/${id}`, { key });
export const setToday = (id, key, today) => ask('PUT', `listings/${id}/today`, { key, body: today });
// food left before closing (js/left.js): { what, n, price, until }, price 0 for free. Answers it with its date.
export const setLeft = (id, key, left) => ask('PUT', `listings/${id}/left`, { key, body: left }).then(a => a.left);
// an answer to what visitors could not find (js/wish-answers.js): 'have', 'could', or null to take it back
export const answerWish = (id, key, what, answer) => ask('PUT', `listings/${id}/wish`, { key, body: { what, answer } });
export const clearLeft = (id, key) => ask('DELETE', `listings/${id}/left`, { key });
// A phone's Google Maps link says nothing about where it is: the server asks Google (maps.py).
export const isMapsLink = text => /https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.|maps\.)?google\.com\/maps)\/\S+/.test(text);
export const askMapsLink = link => ask('POST', 'maps-link', { body: { link } });
export const inDhafra = ({ lat, lon }) => lat >= 22.5 && lat <= 24.5 && lon >= 51.5 && lon <= 55;
export const reportListing = id => ask('POST', `listings/${id}/report`, { body: {} });
export const addPhoto = (id, key, blob) => ask('POST', `listings/${id}/photos`, { key, photo: blob }).then(a => a.photo);
// a visitor saw it, opened the menu, asked for directions or shared it: one more on the day's total, nothing about who
export const counted = (id, what) => ask('POST', `listings/${id}/seen`, { body: { what } }).catch(() => {});

export const photoUrl = name => `api/photos/${name}`;

// The link that opens one business's menu, to share or put in a QR code.
// /l/<id> (serve.py): apps like WhatsApp show its name and photo, then it opens food.html#<id>. The plain mark at its end says
// only "a shared link", so the owner can see where visitors came from (js/came-from.js); nothing about who shared or opened it.
export const listingLink = (id, base = location.href) => new URL(`l/${id}?src=share`, base).href;
// the same, from a printed QR code: food.html counts it as a scan
export const scanLink = (id, base = location.href) => new URL(`l/${id}?src=qr`, base).href;

// Directions from wherever the visitor is, in the phone's own maps app.
export const directionsLink = p => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
export const phoneLink = callLink;
export const chatLink = (phone, text) => whatsappLink(phone, text);

// Nearest station first: what a visitor by train needs to know about how far it is.
export function fromStation(place, stations) {
  const near = stations.filter(s => typeof s.lat === 'number').map(s => ({ station: s, km: km(place, s) })).sort((a, b) => a.km - b.km)[0];
  return near ?? null;
}

// A phone photo made small enough to send on a weak signal: at most 1280 px on the long side, as JPEG,
// stepping the quality down until it fits. Drawing it again also drops the photo's hidden details
// (where and when it was taken), so nothing about the owner's phone leaves with it.
export async function shrinkPhoto(file, most = PHOTO_MOST) {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
  let side = 1280;
  for (let tries = 0; tries < 8; tries++) {
    const scale = Math.min(1, side / Math.max(image.width, image.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.7, 0.58]) {
      const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', quality));
      if (blob && blob.size <= most) return blob;
    }
    side = Math.round(side * 0.75);
  }
  throw problem('big');
}

// "12,5", "٢٥" or "Dh 10" as dirhams and fils; null when empty, NaN when it is not a price.
const menuPrice = typed => {
  const price = readPrice(typed, 0, MOST.price);
  return price === null ? null : Math.round(price * 100) / 100;
};

// What an owner typed, made ready to send, or the first thing that is wrong.
// What a visitor may need to know first. The owner ticks what is true; what is not ticked is never shown as a "no".
// listings.py FACTS has the same list.
export const FACTS = ['no-steps', 'family-seating', 'toilet', 'prayer-room', 'takes-cards', 'big-groups', 'lang-ar', 'lang-en', 'lang-hi', 'lang-ur'];

export function checkListing(form) {
  const name = form.name.trim(), about = form.about.trim();
  if (!name) return { wrong: 'name' };
  if (name.length > MOST.name) return { wrong: 'name' };
  if (about.length > MOST.about) return { wrong: 'about' };
  if (!KINDS.includes(form.kind)) return { wrong: 'kind' };
  if (typeof form.lat !== 'number' || typeof form.lon !== 'number') return { wrong: 'where' };
  if (!inDhafra(form)) return { wrong: 'far' };
  const menu = form.menu.filter(i => i.name.trim()).map(i => ({
    name: i.name.trim().slice(0, MOST.item),
    nameAr: (i.nameAr ?? '').trim().slice(0, MOST.item) || null,
    price: menuPrice(i.price),
    photo: i.photo ?? null,
  }));
  if (menu.some(i => Number.isNaN(i.price))) return { wrong: 'price' };
  if (menu.length > MOST.menu) return { wrong: 'menu' };
  for (const field of ['phone', 'whatsapp']) if (form[field].trim() && !uaeNumber(form[field])) return { wrong: field };
  if (form.screen && !form.phone.trim() && !form.whatsapp.trim()) return { wrong: 'reach' };
  return { body: { name, kind: form.kind, about, lat: form.lat, lon: form.lon, station: form.station, cover: form.cover ?? null,
    menu, phone: form.phone.trim(), whatsapp: form.whatsapp.trim(), facts: FACTS.filter(f => form.facts?.includes(f)), screen: Boolean(form.screen) } };
}

// Arabic-Indic and Persian digits (٠٥٠, ۰۵۰), and the Arabic decimal and comma, as 0-9 . ,
export const latinDigits = text => String(text).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0)
  .replace(/٫/g, '.').replace(/[،٬]/g, ',');

// 050 123 4567 → +971501234567 (listings.py uae_number does the same); null if it is not a UAE number.
export function uaeNumber(text) {
  let digits = latinDigits(text).replace(/[\s()-]/g, '');
  if (!/^\+?\d{7,15}$/.test(digits)) return null;
  digits = digits.replace(/^\+/, '').replace(/^00971/, '971').replace(/^0/, '971');
  return /^971\d{7,9}$/.test(digits) ? `+${digits}` : null;
}

// A place's coordinates from a maps link an owner pastes: Google Maps (@lat,lon or ?q=lat,lon), Apple Maps
// (ll= or q=), or just "23.14, 53.79". null if none is found.
export function placeFromLink(text) {
  text = latinDigits(text);
  // the place's own pin (!3d…!4d…) before the middle of the map (@), which moves when you drag it
  const found = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ?? text.match(/[?&](?:q|ll|query|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/)
    ?? text.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ?? text.trim().match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (!found) return null;
  const lat = Number(found[1]), lon = Number(found[2]);
  return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
}

// What a visitor picked from a menu: [{ item, n }], and its total in dirhams (items with no price count as 0).
export function basket(menu, counts) {
  const lines = menu.map((item, i) => ({ item, n: counts[i] ?? 0 })).filter(l => l.n > 0);
  return { lines, total: lines.reduce((sum, l) => sum + l.n * (l.item.price ?? 0), 0), count: lines.reduce((sum, l) => sum + l.n, 0) };
}
