// "I couldn't find…" in the visitor's own words. An AI (reader.py, Claude) turns the sentence into short things on the
// owners' list, the same thing always under the same name; the sentence itself is not kept. With no AI, no signal or no
// answer, nothing typed leaves the phone: we read the words here and offer the buttons they may mean, to tap.
import { el } from './dom.js';
import { t, language } from './words.js';
import { askAvailable } from './ask.js';
import { wishName } from './wishes.js';

export const TEXT_MOST = 200; // reader.py WISH_TEXT_MOST

export const SAY_WISH_WORDS = {
  en: { label: 'Type it in your own words', example: 'Such as oat milk', send: 'Send', reading: 'Sorting…', added: 'Added for owners to see', closest: 'Is it one of these? Tap it to send.',
    none: 'We have no button for that yet. Is one of these close?', empty: 'What was it? Just name the thing, such as “oat milk”.', ai: 'Claude, an AI service, reads what you type. We keep the things you name, not your sentence.' },
  ar: { label: 'اكتبه بكلماتك', example: 'مثل: حليب شوفان', send: 'أرسل', reading: 'نرتّب…', added: 'أُضيف ليراه أصحاب الأعمال', closest: 'هل هو أحد هذه؟ اضغط عليه لإرساله.',
    none: 'لا يوجد زر لهذا بعد. هل أحد هذه قريب منه؟', empty: 'ما هو؟ اكتب اسمه فقط، مثل «حليب شوفان».', ai: 'يقرأ ما تكتبه Claude، وهو خدمة ذكاء اصطناعي. نحتفظ بأسماء الأشياء، لا بجملتك.' },
};
const word = key => SAY_WISH_WORDS[language()][key];

// Words for each button, as people type them. Arabic is compared without its vowel marks and with one shape of alef.
const plain = text => text.toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const MEANS = {
  coffee: /\b(coffees?|karak|teas?|chai|latte|espresso|cappuccino)\b|قهو|كرك|شاي|لاتيه/,
  meal: /\b(meals?|restaurants?|lunch|dinner|breakfast|food|eat|rice|burgers?|shawarma|pizza)\b|وجب|مطعم|مطاعم|غداء|عشاء|فطور|طعام|برجر|شاورما|بيتزا/,
  sweets: /\b(sweets?|desserts?|luqaimat|cakes?|ice ?cream|chocolate)\b|حلوي|حلويات|لقيمات|كيك|ايس ?كريم|شوكولات/,
  dates: /\bdates\b|تمر|تمور|رطب/,
  drinks: /\b(water|drinks?|juices?|snacks?|soda|cola|chips)\b|ماء|مياه|عصير|مشروب|سناك|وجبات خفيفه/,
  gifts: /\b(gifts?|souvenirs?|crafts?|presents?)\b|هدايا|هديه|تذكار|حرف يدويه/,
  toilet: /\b(toilets?|bathrooms?|restrooms?|wc|washrooms?)\b|حمام|دوره مياه|دورات مياه|مرحاض/,
  shade: /\b(shade|shaded|benches|bench|sit|seats?|seating)\b|ظل|جلوس|مقاعد/,
  charging: /\b(charg(?:e|er|ers|ing)|power ?banks?|sockets?|plugs?)\b|شحن|شاحن/,
  taxi: /\b(taxis?|cabs?|ride|lift|uber|careem)\b|تاكسي|توصيل|سياره اجره/,
  meat: /\b(meat|butchers?|lamb|bbq|barbecue)\b|لحم|لحوم|ملحمه|جزار|شواء/,
};
export function closest(text) {
  const said = plain(text).replace(/دور[ها]ت? مياه/g, 'حمام'); // "دورة مياه" is a toilet, not water
  return Object.keys(MEANS).filter(what => MEANS[what].test(said)).slice(0, 4);
}

async function sort(station, text) {
  if (!(await askAvailable())) return null;
  try {
    const response = await fetch('api/wishes/say', { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(45000),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ station, text }) });
    const answer = response.ok ? await response.json() : null;
    return answer?.ok && Array.isArray(answer.added) ? answer.added : null;
  } catch { return null; }
}

let kept = '', last = null; // what is typed, and what became of it: both stay when the page is drawn again

// `choice(what)`: one of the buttons (js/wishes.js). `help(what)`: a place or a number to call now, or null.
// `sorted(whats)`: tells the buttons below what has been sent.
export function sayWish(station, { choice, help = () => null, sorted = () => {} }) {
  const said = el('p', { class: 'wish-said', role: 'status' }), out = el('div', { class: 'say-wish-out' });
  const show = () => {
    said.textContent = '';
    out.replaceChildren();
    if (last?.station !== station) return;
    if (last.added) {
      said.textContent = word(last.added.length ? 'added' : 'empty');
      if (last.added.length) out.append(el('ul', { class: 'wish-added' }, last.added.map(w => el('li', {}, wishName(w)))), ...last.added.map(w => help(w.what)).filter(Boolean).map(h => el('div', { class: 'wish-help' }, h)));
    } else {
      said.textContent = word(last.near.length ? 'closest' : 'none');
      if (last.near.length) out.append(el('div', { class: 'wish-choices', role: 'group', 'aria-label': word('closest') }, last.near.map(choice)));
    }
  };
  const send = async e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    go.disabled = true;
    out.replaceChildren();
    said.textContent = word('reading');
    const added = await sort(station, text);
    last = added ? { station, added } : { station, near: closest(text) };
    if (added?.length) { kept = input.value = ''; sorted(added.map(w => w.what)); }
    go.disabled = false;
    if (form.isConnected) { show(); said.scrollIntoView({ block: 'nearest' }); } else redraw?.();
  };
  const input = el('input', { type: 'text', id: 'wish-text', maxLength: TEXT_MOST, autocomplete: 'off', enterKeyHint: 'send', dir: 'auto', value: kept, placeholder: word('example'), oninput: () => { kept = input.value; } });
  const go = el('button', { type: 'submit', class: 'food-btn main' }, word('send'));
  const note = el('p', { class: 'say-note', hidden: true }, word('ai'));
  askAvailable().then(yes => { note.hidden = !yes; });
  const form = el('form', { class: 'find-form say-wish', onsubmit: send }, el('label', { for: 'wish-text' }, word('label')), el('div', { class: 'find-row' }, input, go), note, said, out);
  redraw = show; // the newest box on the page: an answer that comes after a redraw goes here
  show();
  return form;
}
let redraw = null;
