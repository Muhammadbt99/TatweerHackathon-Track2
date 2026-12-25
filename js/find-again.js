// "What did you buy?" on food.html: a visitor remembers what they bought but not where. Their words are matched on the phone
// against the places we know: real listings with their menus, the shops that deliver, our own places and the map's. Nothing is
// sent. Each result says why it is there, and none is called certain. With a key on the server, a photo of the label can help
// too (reader.py): Claude may only answer with places from this same list.
import { el, icon } from './dom.js';
import { language, pick, t } from './words.js';
import { FOODS, KIND_WORDS, plain } from './food-words.js';
import { chatLink, directionsLink, phoneLink, shrinkPhoto } from './listing.js';
import { askAvailable } from './ask.js';
import { km } from './eat.js';

export const FIND_WORDS = {
  en: { title: 'What did you buy?', lede: 'We help you find the shop again.', label: 'What you bought, or words from the label', example: 'Sidr honey in a small jar', find: 'Find', photo: 'Use a photo of the label',
    photoNote: 'The photo goes to Claude, an AI service. We don’t keep it.', looking: 'Looking…', photoFailed: 'The photo didn’t work. Try a few words.', maybe: 'It might be one of these', maybeOne: 'It might be',
    where: 'Which station were you near?', more: 'What else do you remember? A word on the bag, or what else they sold.', none: 'Nothing we know fits. Try another word, or the shop’s name.',
    sells: 'On their menu: {what}', named: 'Matches their name', about: 'About them: {what}', kind: 'Only the kind of place matches', pictured: 'Fits your photo',
    message: 'Hello {name}! I bought this in Liwa and I think it was from you: {what}. Was it yours?', messagePhoto: 'Hello {name}! I bought something in Liwa and I think it was from you. May I send you a photo?', ask: 'Ask them', site: 'Their website', menu: 'See their menu' },
  ar: { title: 'ماذا اشتريت؟', lede: 'نساعدك في العثور على المحل مرة أخرى.', label: 'ما اشتريته، أو كلمات من الملصق', example: 'عسل سدر في برطمان صغير', find: 'ابحث', photo: 'استخدم صورة الملصق',
    photoNote: 'تُرسل الصورة إلى Claude، وهو خدمة ذكاء اصطناعي. لا نحتفظ بها.', looking: 'نبحث…', photoFailed: 'لم تنجح الصورة. جرّب بضع كلمات.', maybe: 'قد يكون أحد هذه', maybeOne: 'قد يكون',
    where: 'قرب أي محطة كنت؟', more: 'ماذا تتذكر أيضًا؟ كلمة على الكيس، أو شيء آخر يبيعونه.', none: 'لا شيء مما نعرفه يطابق. جرّب كلمة أخرى أو اسم المحل.',
    sells: 'في قائمتهم: {what}', named: 'يطابق اسمهم', about: 'عنهم: {what}', kind: 'يطابق نوع المكان فقط', pictured: 'يناسب صورتك',
    message: 'مرحبًا {name}! اشتريت هذا في ليوا وأظن أنه من عندكم: {what}. هل هو لكم؟', messagePhoto: 'مرحبًا {name}! اشتريت شيئًا في ليوا وأظن أنه من عندكم. هل يمكنني إرسال صورة؟', ask: 'اسألهم', site: 'موقعهم', menu: 'شاهد قائمتهم' },
};
const word = (key, vars = {}) => String(FIND_WORDS[language()][key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const TEXT_MOST = 80;

// ---------- the places ----------

const both = (en, ar) => ({ en: en ?? ar ?? '', ar: ar ?? en ?? '' });
const SOLD_AT = ['shop', 'farm', 'cafe', 'restaurant']; // of data/places.json; reader.py has the same

// Everything we can search, in one shape: { id, name, kind, station, items, about, phone, whatsapp, site, lat, lon, listed, example }
export function shelf({ local = [], examples = [], online = [], places = [], eat = [] }) {
  const listed = [...local, ...examples].map(p => ({ id: p.id, name: both(p.name, p.nameAr), kind: p.kind, station: p.station, items: (p.menu ?? []).map(i => both(i.name, i.nameAr)),
    about: p.about ? both(p.about) : null, phone: p.phone, whatsapp: p.whatsapp, lat: p.lat, lon: p.lon, listed: true, example: Boolean(p.example) }));
  const shops = online.map(p => ({ id: p.id, name: p.name, kind: p.kind, station: null, items: p.menu.map(i => i.name), about: p.about, site: p.website }));
  const ours = places.filter(p => SOLD_AT.includes(p.kind) && p.status !== 'closed').map(p => ({ id: p.id, name: p.name, kind: p.kind, station: p.nearestStation, items: [], about: p.what,
    phone: p.phone, whatsapp: p.whatsapp, lat: p.lat, lon: p.lon }));
  const map = eat.filter(p => !ours.some(o => typeof o.lat === 'number' && km(o, p) < 0.2)).map(p => ({ id: p.id, name: both(p.name.en, p.name.ar), kind: p.kind === 'fast_food' ? 'restaurant' : p.kind,
    station: p.station, items: [], about: null, phone: p.phone, whatsapp: p.whatsapp, lat: p.lat, lon: p.lon }));
  const seen = new Set();
  return [...listed, ...shops, ...ours, ...map].filter(p => !seen.has(p.id) && seen.add(p.id));
}

// ---------- the matching ----------

const STOP = new Set(('i we me my a an the of in at on to for from with and or it its was were is are that this some one had have got bought buy ate drank eat near by small big little nice good very there they them their you your uae dh aed '
  + 'في من على الى عن مع او و هذا هذه كان كانت اشتريت اشترينا اكلت اكلنا شربت كنت قرب عند شيء محل صغير صغيره كبير كبيره جدا').split(' '));
const TOWN = new Set('liwa zayed madinat dhafra station ليوا الظفره ظفره مدينه زايد محطه'.split(' ')); // in half the names: says nothing alone

const stem = w => {
  let s = w.replace(/^(?:وال|بال|فال|كال|لل|ال)(?=.{3})/, '');
  if (/^[a-z]/.test(s) && s.length > 3) s = s.replace(/ies$/, 'y').replace(/([^s])s$/, '$1');
  return s;
};
export const wordsOf = text => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(stem);

// How many letters two words may differ by, for spelling: none in short words.
export function near(a, b) {
  if (a === b) return true;
  const short = Math.min(a.length, b.length), most = short >= 8 ? 2 : short >= 5 ? 1 : 0;
  if (short >= 4 && (a.startsWith(b) || b.startsWith(a)) && Math.abs(a.length - b.length) <= 3) return true;
  if (!most || Math.abs(a.length - b.length) > most) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= most;
}

// Words that mean the same thing, in both languages, as one idea: "gahwa", "قهوة عربية" → the same number
const IDEAS = FOODS.flatMap((names, i) => names.flat().map(n => ({ i, words: wordsOf(n) }))).sort((a, b) => b.words.length - a.words.length);
const KINDS = Object.entries(KIND_WORDS).flatMap(([kind, list]) => list.map(n => ({ kind, words: wordsOf(n) }))).sort((a, b) => b.words.length - a.words.length);
const DRINKS = new Set(['coffee', 'latte', 'cappuccino', 'espresso', 'matcha'].map(n => FOODS.findIndex(f => f[0][0] === n))); // any cafe may have sold it
const at = (list, i, words) => words.every((w, k) => list[i + k] !== undefined && near(list[i + k], w));

// Every idea in a text, small ones inside big ones too: "Arabic coffee" is also coffee
const ideasIn = list => new Set(IDEAS.filter(({ words }) => list.some((_, i) => at(list, i, words))).map(x => x.i));

// What they typed, as parts to look for: an idea, a kind of place, or a plain word
export function parts(text) {
  const list = wordsOf(text), out = [];
  for (let i = 0; i < list.length;) {
    const idea = IDEAS.find(x => at(list, i, x.words)), kind = !idea && KINDS.find(x => at(list, i, x.words));
    const size = (idea || kind)?.words.length ?? 1, words = list.slice(i, i + size);
    if (idea || kind || (!STOP.has(words[0]) && words[0].length > 1 && !/^\d+$/.test(words[0]))) out.push({ words, idea: idea?.i, kind: kind?.kind, town: TOWN.has(words[0]) });
    i += size;
  }
  return out;
}

const fits = (part, text) => {
  const list = [...wordsOf(text.en), ...(text.ar === text.en ? [] : wordsOf(text.ar))];
  return (part.idea !== undefined && ideasIn(list).has(part.idea)) || (part.idea === undefined && part.words.every(w => list.some(x => near(x, w))));
};

// The best places for these words: { hits: [{ place, why: { by, what } }], ask: null | 'station' | 'more' }.
// `station`: the one they said they were near.
export function findShops(text, places, station = null) {
  const asked = parts(text), real = asked.filter(p => !p.town);
  if (!real.length) return { hits: [], ask: null };
  const scored = [];
  for (const place of places) {
    if (station && place.station && place.station !== station) continue;
    let score = 0, found = 0, why = null;
    for (const part of asked) {
      const item = place.items.find(i => fits(part, i));
      const by = item ? { by: 'sells', what: item, n: 3 } : fits(part, place.name) ? { by: 'named', n: 3 } : place.about && fits(part, place.about) ? { by: 'about', what: place.about, n: 2 }
        : (part.kind ?? (DRINKS.has(part.idea) ? 'cafe' : null)) === place.kind ? { by: 'kind', n: 1 } : null;
      if (!by) continue;
      if (part.town) { score += 0.5; continue; }
      found++;
      score += by.n;
      if (!why || by.n > why.n) why = by;
    }
    if (found) scored.push({ place, why: { by: why.by, what: why.what }, strong: why.n > 1, found, score });
  }
  const strong = scored.some(s => s.strong), kept = scored.filter(s => s.strong || !strong), most = Math.max(0, ...kept.map(s => s.found));
  const hits = kept.filter(s => s.found === most).sort((a, b) => b.score - a.score || Number(a.place.example) - Number(b.place.example)); // those that fit every word we could fit
  const best = hits.filter(h => h.score >= hits[0].score - 1);
  return { hits: best.map(({ place, why }) => ({ place, why })), ask: best.length < 2 ? null : !station && new Set(best.map(h => h.place.station).filter(Boolean)).size > 1 ? 'station' : 'more' };
}

// ---------- the box ----------

const SHOWN = 4;

// `places()` gives the shelf; `stations`: [{ id, name }]. The box keeps its words when the page is drawn again.
export function findBox({ places, stations }) {
  let text = '', station = null, result = null, photo = false;
  const status = el('p', { class: 'find-said', role: 'status' }), out = el('div', { class: 'find-out' });
  const input = el('input', { type: 'text', id: 'find-text', maxLength: TEXT_MOST, autocomplete: 'off', enterKeyHint: 'search', dir: 'auto' });
  const summary = el('span'), lede = el('p', { class: 'wish-lede' }), label = el('label', { for: 'find-text' }), go = el('span');
  const file = el('input', { type: 'file', accept: 'image/*', class: 'sr', onchange: () => look() }), photoWords = el('span'), note = el('p', { class: 'say-note', hidden: true });
  const pickPhoto = el('label', { class: 'food-btn find-photo', hidden: true }, icon('camera'), photoWords, file);
  const search = () => {
    text = input.value.trim();
    if (!text) { input.focus(); return; }
    station = null; photo = false;
    result = findShops(text, places());
    draw();
  };
  const node = el('details', { class: 'wish find-again', id: 'find-again' }, el('summary', {}, icon('search'), summary), lede,
    el('form', { class: 'find-form', onsubmit: e => { e.preventDefault(); search(); } }, label, el('div', { class: 'find-row' }, input, el('button', { type: 'submit', class: 'food-btn main' }, go))),
    pickPhoto, note, status, out);

  async function look() {
    const picked = file.files[0];
    file.value = '';
    if (!picked) return;
    status.textContent = word('looking');
    out.replaceChildren();
    try { // made small on the phone, which also drops where and when it was taken
      const response = await fetch('api/find-photo', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'image/jpeg' }, body: await shrinkPhoto(picked), signal: AbortSignal.timeout(60000) });
      const answer = await response.json();
      if (!answer.ok) throw new Error('no answer');
      const known = new Map(places().map(p => [p.id, p]));
      photo = true;
      result = { hits: answer.ids.map(id => known.get(id)).filter(Boolean).map(place => ({ place, why: { by: 'pictured' } })), ask: null };
      draw();
    } catch { result = null; status.textContent = word('photoFailed'); }
  }

  const shop = ({ place: p, why }) => {
    const name = pick(p.name), message = photo ? word('messagePhoto', { name }) : word('message', { name, what: text });
    return el('li', { 'data-found': p.id },
      el('strong', { dir: 'auto' }, name), p.example && el('span', { class: 'demo-tag' }, t('sample.tag')),
      el('span', { class: 'find-why' }, [word(why.by, { what: why.what ? pick(why.what) : '' }), p.station && pick(stations.find(s => s.id === p.station)?.name ?? { en: p.station, ar: p.station })].filter(Boolean).join(' · ')),
      el('div', { class: 'food-go' },
        p.whatsapp ? el('a', { class: 'food-btn main', href: chatLink(p.whatsapp, message), target: '_blank', rel: 'noopener', 'aria-label': `${word('ask')}: ${name}` }, icon('chat'), word('ask'))
          : p.phone && el('a', { class: 'food-btn main', href: phoneLink(p.phone), 'aria-label': `${t('food.call')}: ${name}` }, icon('phone'), t('food.call')),
        p.site && el('a', { class: 'food-btn', href: p.site, target: '_blank', rel: 'noopener' }, icon('shop'), word('site')),
        p.listed && el('a', { class: 'food-btn', href: `#${p.id}` }, icon('restaurant'), word('menu')),
        !p.example && typeof p.lat === 'number' && el('a', { class: 'food-btn', href: directionsLink(p), target: '_blank', rel: 'noopener', 'aria-label': `${t('food.directions')}: ${name}` }, icon('go'), t('food.directions'))));
  };

  function draw() {
    summary.textContent = word('title'); lede.textContent = word('lede'); label.textContent = word('label'); go.textContent = word('find');
    input.placeholder = word('example'); photoWords.textContent = word('photo'); note.textContent = word('photoNote');
    if (!result) { status.textContent = ''; out.replaceChildren(); return; }
    const { hits, ask } = result;
    status.textContent = !hits.length ? word('none') : hits.length === 1 ? word('maybeOne') : ask ? `${word('maybe')}. ${word(ask === 'station' ? 'where' : 'more')}` : word('maybe');
    const near = ask === 'station' && el('div', { class: 'wish-choices', role: 'group', 'aria-label': word('where') }, stations.filter(s => hits.some(h => h.place.station === s.id)).map(s =>
      el('button', { type: 'button', class: 'chip', onclick: () => { station = s.id; result = findShops(text, places(), station); draw(); input.focus({ preventScroll: true }); } }, pick(s.name))));
    out.replaceChildren(...[near, hits.length > 0 && el('ul', { class: 'found' }, hits.slice(0, SHOWN).map(shop))].filter(Boolean));
  }

  askAvailable().then(yes => { pickPhoto.hidden = note.hidden = !yes; });
  return { node, draw };
}
