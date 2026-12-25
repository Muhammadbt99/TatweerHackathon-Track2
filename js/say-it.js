// "Say it" on Add your business (mine.html): the owner says, types or pastes one sentence and the form fills in. They check
// every field and save it themselves; nothing is sent or shown from here. js/read-business.js reads it on the phone. When the
// server has a key, Claude reads it first (reader.py), without any phone number, and the phone's own reading is the spare.
import { el, icon } from './dom.js';
import { language } from './words.js';
import { isDemo } from './store.js';
import { askAvailable } from './ask.js';
import { canListen, micButton, stopListening } from './speech.js';
import { PHONE, aboutLine, readBusiness } from './read-business.js';
import { isArabic } from './food-words.js';
import { latinDigits, uaeNumber } from './listing.js';

const TEXT_MOST = 600; // reader.py TEXT_MOST
export const SAY_WORDS = {
  en: { say: 'Say it, we fill in the form', type: 'Or type or paste it', only: 'Paste it, we fill in the form', label: 'Your business in one sentence', example: 'Palm Cafe, coffee 12 dirhams, karak 5, open 8 to 11 at night',
    fill: 'Fill in the form', filled: 'Filled in. Check what is marked, then save.', nothing: 'We couldn’t read that. Say the name, then each item and its price.', reading: 'Reading…', check: 'Check',
    phone: 'Your phone’s speech service hears you, not us.', ai: 'Claude, an AI service, reads your words. We don’t keep them.' },
  ar: { say: 'قلها ونحن نملأ النموذج', type: 'أو اكتبها أو الصقها', only: 'الصقها ونحن نملأ النموذج', label: 'نشاطك في جملة واحدة', example: 'مقهى النخلة، قهوة 12 درهمًا، كرك 5، مفتوح من 8 إلى 11 ليلًا',
    fill: 'املأ النموذج', filled: 'امتلأ النموذج. راجع ما عليه علامة، ثم احفظ.', nothing: 'لم نفهم ذلك. قل الاسم، ثم كل صنف وسعره.', reading: 'نقرأ…', check: 'راجع',
    phone: 'خدمة الصوت في هاتفك هي التي تسمعك، لا نحن.', ai: 'يقرأ كلامك Claude، وهو خدمة ذكاء اصطناعي. لا نحتفظ به.' },
};
export const sayWord = key => SAY_WORDS[language()][key];

// Claude's fields in the same shape as readBusiness(). What it left empty stays empty; the phone number is always ours.
export function fromClaude(fields, local, text) {
  const hours = fields.opens && fields.closes ? { opens: fields.opens, closes: fields.closes } : null;
  return { name: fields.name, kind: fields.kind, about: aboutLine({ about: fields.about ?? '', hours, arabic: isArabic(text) }), phone: local.phone, menu: fields.menu };
}

async function read(text) {
  const local = readBusiness(text);
  if (isDemo || !(await askAvailable())) return local;
  try {
    const response = await fetch('api/read-listing', { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(30000),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: latinDigits(text).replace(new RegExp(PHONE, 'g'), n => (uaeNumber(n) ? '…' : n)) }) });
    const answer = response.ok ? await response.json() : null;
    if (answer?.ok && (answer.fields.name || answer.fields.menu.length)) return fromClaude(answer.fields, local, text);
  } catch { /* no answer: the phone's own reading is still here */ }
  return local;
}

// Puts what was heard into the form (js/mine-page.js `form`). What the owner typed themselves is never replaced; what an
// earlier sentence filled in is. `form.heard`: the names of the fields to check; a menu line carries its own `heard`.
export function fillForm(form, found) {
  form.heard ??= new Set();
  let any = false;
  for (const key of ['name', 'about', 'phone']) {
    if (!found[key] || (form[key] && !form.heard.has(key))) continue;
    form[key] = found[key];
    form.heard.add(key);
    any = true;
  }
  if (found.kind && !form.kindPicked) { form.kind = found.kind; form.heard.add('kind'); any = true; }
  if (found.menu.length) {
    const own = form.menu.filter(i => !i.heard && (i.name || i.price || i.file || i.photo));
    form.menu = [...own, ...found.menu.map(i => ({ name: i.name, nameAr: i.nameAr ?? '', price: i.price ?? '', photo: null, file: null, heard: true }))].slice(0, 20);
    form.more = true;
    any = true;
  }
  return any;
}

// The marks: a brass edge, and the word "Check" for whoever does not see it. They go once the owner has touched the field.
export function markHeard(node, field, checked) {
  if (!node || !field) return node;
  const tag = el('em', { class: 'heard-tag' }, sayWord('check'));
  node.classList.add('heard');
  node.prepend(tag);
  const off = () => { node.classList.remove('heard'); tag.remove(); checked(); };
  node.addEventListener('input', off, { once: true });
  return node;
}

let kept = ''; // the sentence, while the form is drawn again around it
let open = false;

export function sayBox(form, { say, drawn }) {
  stopListening(); // drawn again: the old button is gone
  const busy = on => { fill.disabled = on; };
  const use = async text => {
    text = text.trim();
    if (!text) { box.focus(); return; }
    kept = text;
    busy(true);
    say(sayWord('reading'));
    const found = await read(text);
    busy(false);
    if (!section.isConnected) return; // they went on to something else
    if (!fillForm(form, found)) { say(sayWord('nothing'), true); return; }
    drawn();
    say(sayWord('filled'));
    const first = document.querySelector('.heard'); // the field, not its box: a phone's keyboard would cover what to check
    if (first) { first.tabIndex = -1; first.focus({ preventScroll: true }); first.scrollIntoView({ block: 'center' }); }
  };
  const box = el('textarea', { rows: 3, maxLength: TEXT_MOST, value: kept, placeholder: sayWord('example'), 'aria-label': sayWord('label'), dir: 'auto', oninput: () => { kept = box.value; } });
  const fill = el('button', { type: 'button', class: 'own-btn main', onclick: () => use(box.value) }, icon('check'), sayWord('fill'));
  const more = el('div', { class: 'say-type', id: 'say-type', hidden: !open }, box, fill);
  const show = () => { open = true; more.hidden = false; toggle?.setAttribute('aria-expanded', 'true'); };
  const mic = micButton({ label: sayWord('say'), className: 'say-mic',
    heard: text => { show(); box.value = text; kept = text; }, done: text => { box.value = text; use(text); }, trouble: words => { show(); say(words, true); } });
  const toggle = el('button', { type: 'button', class: mic ? 'link' : 'say-mic', 'aria-expanded': String(open), 'aria-controls': 'say-type', onclick: () => {
    if (open) { open = false; more.hidden = true; toggle.setAttribute('aria-expanded', 'false'); stopListening(); } else { show(); box.focus(); } } }, sayWord(mic ? 'type' : 'only'));
  const note = el('p', { class: 'say-note' }, canListen() ? sayWord('phone') : '');
  if (!isDemo) askAvailable().then(yes => { if (yes) note.textContent = [note.textContent, sayWord('ai')].filter(Boolean).join(' '); });
  const section = el('section', { class: 'say-it', 'aria-label': sayWord('label') }, mic, toggle, more, note);
  return section;
}
