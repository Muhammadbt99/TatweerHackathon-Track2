// An owner's own words, spoken or pasted, into the fields of the form on mine.html:
//   "Palm Cafe, coffee twelve dirhams, karak five, open eight to eleven at night"
// Plain rules, on the phone, with no signal and no key. It reads English and Arabic, with or without commas (speech
// recognition writes none), and leaves out what it is not sure of. The owner checks every field: nothing is sent from here.
import { latinDigits, uaeNumber, MOST } from './listing.js';
import { FOODS, KIND_WORDS, dish, isArabic, plain } from './food-words.js';
import { clockText } from './time.js';

const table = (words, step = 1, from = 1) => words.split(' ').flatMap((group, i) => group.split('/').map(w => [w, from + i * step]));
// spelled as plain() writes them
const UNITS = new Map([...table('one two three four five six seven eight nine'), ['zero', 0],
  ['درهمين', 2], ['درهمان', 2], ...table('واحد/واحده اثنان/اثنين/اثنتين/اثنتان ثلاثه/ثلاث/تلاته اربعه/اربع خمسه/خمس سته/ست سبعه/سبع ثمانيه/ثماني/ثمان تسعه/تسع')]);
const TEENS = new Map([...table('ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen', 1, 10),
  ...table('عشره/عشر احدعش/حداشر/احداشر/حدعش اثنعش/اثناعشر/اثنعشر/اطنعش ثلاثطعش/ثلاثتعش/ثلطعش اربعطعش/اربعتعش خمسطعش/خمستعش سطعش/ستعش سبعطعش/سبعتعش ثمنطعش/ثمنتعش تسعطعش/تسعتعش', 1, 10)]);
const TENS = new Map([...table('twenty thirty forty/fourty fifty sixty seventy eighty ninety', 10, 20),
  ...table('عشرين/عشرون ثلاثين/ثلاثون اربعين/اربعون خمسين/خمسون ستين/ستون سبعين/سبعون ثمانين/ثمانون تسعين/تسعون', 10, 20)]);
const HUNDREDS = new Map([['ميه', 100], ['مايه', 100], ['ميتين', 200], ['ميتان', 200], ['مايتين', 200], ['مايتان', 200], ['ثلاثميه', 300], ['اربعميه', 400], ['خمسميه', 500]]);
const CURRENCY = new Set(['dirham', 'dirhams', 'dh', 'dhs', 'aed', 'درهم', 'دراهم', 'درهما']);
// The hour as Arabic says it: الساعة الثامنة
const HOURS = new Map(table('الواحده الثانيه الثالثه الرابعه الخامسه السادسه السابعه الثامنه التاسعه العاشره الحاديه'));
const HALF = new Set(['ونص', 'ونصف', 'والنصف']);
// A number that counts pieces or weight belongs to the item's name, not its price
const MEASURE = new Set(['piece', 'pieces', 'pcs', 'kg', 'kilo', 'kilos', 'g', 'gram', 'grams', 'ml', 'litre', 'liter', 'cups', 'pack', 'box', 'people', 'persons',
  'حبه', 'حبات', 'قطعه', 'قطع', 'كيلو', 'كغ', 'كجم', 'غرام', 'جرام', 'لتر', 'علبه', 'اشخاص', 'شخص']);
const PART = new Map([['am', 'am'], ['morning', 'am'], ['صباحا', 'am'], ['الصبح', 'am'], ['الصباح', 'am'], ['فجرا', 'am'],
  ['pm', 'pm'], ['afternoon', 'pm'], ['evening', 'pm'], ['مساء', 'pm'], ['المساء', 'pm'], ['العصر', 'pm'], ['عصرا', 'pm'], ['ظهرا', 'pm'], ['الظهر', 'pm'], ['المغرب', 'pm'],
  ['night', 'night'], ['tonight', 'night'], ['ليلا', 'night'], ['بالليل', 'night'], ['الليل', 'night']]);
const MOMENT = new Map([['midnight', 0], ['noon', 720], ['midday', 720]]);
const OPEN = new Set(['open', 'opens', 'opening', 'hours', 'daily', 'مفتوح', 'مفتوحون', 'مفتوحين', 'نفتح', 'يفتح', 'الدوام', 'دوامنا', 'دوام', 'ساعات']);
const SMALL = new Set(['from', 'at', 'in', 'the', 'is', 'are', 'we', 'its', 'every', 'day', 'only', 'and', 'of', 'oclock', 'our', 'العمل', 'من', 'الساعه', 'ساعه', 'يوميا', 'كل', 'يوم', 'في']);
const UNTIL = new Set(['to', 'till', 'til', 'until', '-', '–', 'الي', 'حتي', 'لين', 'لحد', 'لـ', 'ل']);
const CLOSES = new Set(['close', 'closes', 'closing', 'نغلق', 'يغلق']);
const FILLER = new Set(['and', 'for', 'is', 'are', 'costs', 'cost', 'at', 'a', 'an', 'the', 'we', 'have', 'sell', 'serve', 'offer', 'also', 'our', 'then', 'price', 'only', 'plus', 'with', 'menu', 'its',
  'و', 'عندنا', 'لدينا', 'نبيع', 'نقدم', 'ايضا', 'سعر', 'سعره', 'سعرها', 'بسعر', 'ب', 'بـ', 'مع', 'فقط', 'القائمه', 'هو', 'هي']);
const NAME_INTRO = /^(?:(?:hi|hello|مرحبا|السلام عليكم)[\s,]+)?(?:my (?:business|shop|cafe|restaurant|place)(?:s name)? is(?: called)?|(?:it|this|the name) is(?: called)?|its called|we are|were|i have|i run|i own|its|اسم (?:المحل|النشاط|المقهي|المطعم)|اسمنا|اسمه|نحن|احنا|هذا|هذه|عندي)\s+(?:(?:a|an|the)\s+)?/;

export const PHONE = /(?:\+|\b00|\b)(?:971|0)[\s-]?\d(?:[\s-]?\d){6,9}/; // in Latin digits
const isNumber = t => t.n !== undefined;

// The text as a row of words, numbers and breaks: { w, raw } | { n, raw } | { cut: true }
export function tokens(text) {
  const spaced = latinDigits(text)
    .replace(/(\d),(\d{1,2})(?=\s*(?:dh|dirham|aed|درهم|دراهم))/gi, '$1.$2').replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/(\d)\s*(?:a\.?m\.?)(?![\p{L}])/giu, '$1 am').replace(/(\d)\s*(?:p\.?m\.?)(?![\p{L}])/giu, '$1 pm').replace(/(\d)\s*(?:o['’]clock)/gi, '$1')
    .replace(/(\d|\b[ap]m)\s*[–-]\s*(?=\d)/gi, '$1 - ').replace(/(\p{L})-(?=\p{L})/gu, '$1 ')
    .replace(/(\d)(?=[^\d\s.:,])/g, '$1 ').replace(/([^\d\s.:,+-])(?=\d)/g, '$1 ')
    .replace(/[,;\n!؛؟?]|\.(?!\d)/g, ' , ');
  const words = spaced.split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const raw = words[i];
    if (raw === ',') { out.push({ cut: true }); continue; }
    const clock = raw.match(/^(\d{1,2}):(\d{2})$/);
    if (clock) { out.push({ n: Number(clock[1]) + Number(clock[2]) / 60, clock: Number(clock[1]) * 60 + Number(clock[2]), raw }); continue; }
    if (/^\d+(\.\d+)?$/.test(raw)) { out.push({ n: Number(raw), raw }); continue; }
    const [n, used] = number(words, i);
    if (used) { out.push({ n, raw: words.slice(i, i + used).join(' ') }); i += used - 1; continue; }
    out.push({ w: plain(raw), raw });
  }
  // "twelve and a half", "خمسة ونص"
  for (let i = 0; i < out.length; i++) {
    if (!isNumber(out[i])) continue;
    const ahead = [1, 2, 3].map(k => out[i + k]?.w);
    const used = ahead[0] === 'and' && ahead[1] === 'a' && ahead[2] === 'half' ? 3 : ahead[0] === 'and' && ahead[1] === 'half' ? 2 : HALF.has(ahead[0]) ? 1 : 0;
    if (used) { out[i] = { n: out[i].n + 0.5, raw: `${out[i].raw} ½` }; out.splice(i + 1, used); }
  }
  return out;
}

// A number written in words, from words[i]: [its value, how many words], or [0, 0]
function number(words, i) {
  const at = k => plain(words[k] ?? '').replace(/^بـ?(?=(?:.{3,}))/, m => (isValue(plain(words[k]).slice(m.length)) ? '' : m));
  const and = k => { const w = plain(words[k] ?? ''); return w.startsWith('و') && w.length > 2 ? w.slice(1) : null; };
  const first = at(i);
  let total = 0, k = i;
  if (HUNDREDS.has(first)) { total = HUNDREDS.get(first); k++; }
  else if (UNITS.has(first) && ['hundred', 'ميه', 'مايه'].includes(plain(words[i + 1] ?? ''))) { total = UNITS.get(first) * 100; k += 2; }
  else if (first === 'a' && plain(words[i + 1] ?? '') === 'hundred') { total = 100; k += 2; }
  const started = k > i;
  if (started && plain(words[k] ?? '') === 'and' && isValue(plain(words[k + 1] ?? ''))) k++;
  const w = started ? (and(k) ?? plain(words[k] ?? '')) : first;
  if (TENS.has(w)) {
    total += TENS.get(w); k++;
    const next = plain(words[k] ?? '');
    if (!isArabic(w) && UNITS.get(next) > 0) { total += UNITS.get(next); k++; }
  } else if (TEENS.has(w)) { total += TEENS.get(w); k++; }
  else if (UNITS.has(w)) {
    total += UNITS.get(w); k++;
    const next = plain(words[k] ?? '');
    if (/^(?:عشر|عشره)$/.test(next)) { total += 10; k++; } // خمسة عشر
    else if (and(k) && TENS.has(and(k))) { total += TENS.get(and(k)); k++; } // خمسة وعشرين
  } else if ((w === 'احد' || w === 'احدي' || w === 'اثنا' || w === 'اثني' || w === 'اثنتا') && /^عشره?$/.test(plain(words[k + 1] ?? ''))) { total += w.startsWith('اح') ? 11 : 12; k += 2; }
  return k > i ? [total, k - i] : [0, 0];
}
const isValue = w => UNITS.has(w) || TEENS.has(w) || TENS.has(w) || HUNDREDS.has(w) || ['اثنا', 'اثني'].includes(w);

// ---------- opening times ----------

// A time from row[i]: { at: minutes or null, hour, part, used }
function timeAt(row, i) {
  let k = i;
  while (row[k] && SMALL.has(row[k].w)) k++;
  if (row[k]?.w && MOMENT.has(row[k].w)) return { sure: MOMENT.get(row[k].w), used: k + 1 - i };
  if (row[k]?.w === 'منتصف' && ['الليل', 'ليل'].includes(row[k + 1]?.w)) return { sure: 0, used: k + 2 - i };
  if (HOURS.has(row[k]?.w)) { // الثامنة, الحادية عشرة; with عشرة already read as the number 10
    const ten = isNumber(row[k + 1] ?? {}) && Math.floor(row[k + 1].n) === 10, hour = HOURS.get(row[k].w), half = ten ? row[k + 1].n % 1 : HALF.has(row[k + 1]?.w) ? 0.5 : 0;
    const n = (hour === 11 ? 11 : ten ? hour + 10 : hour) + half;
    row.splice(k, ten || half ? 2 : 1, { n, raw: String(Math.floor(n)) + (half ? ':30' : ''), hour: true });
  }
  if (!row[k] || !isNumber(row[k])) return null;
  const { n, clock, raw } = row[k];
  let minutes = clock ?? (/^\d{1,2}\.\d{2}$/.test(raw) ? Number(raw.split('.')[0]) * 60 + Number(raw.split('.')[1]) : Math.round(n * 60));
  k++;
  if (clock === undefined && Number.isInteger(n) && isNumber(row[k] ?? {}) && [15, 30, 45].includes(row[k].n)) { minutes += row[k].n; k++; } // eight thirty
  if (minutes > 1440) return null;
  let p = k;
  while (row[p] && ['in', 'the', 'at', 'oclock', 'في'].includes(row[p].w)) p++;
  const part = PART.get(row[p]?.w) ?? null;
  if (part) k = p + 1;
  return { minutes, part, used: k - i };
}

function settle({ sure, minutes, part }) {
  if (sure !== undefined) return sure;
  if (minutes >= 780 || (!part && minutes < 60)) return minutes % 1440; // 13:00 and later says itself
  if (!part) return null;
  const twelve = minutes % 720;
  if (part === 'am') return twelve;
  if (part === 'night') return minutes >= 720 ? twelve : twelve < 300 ? twelve : twelve + 720; // 12 to 5 at night is after midnight
  return twelve + 720;
}

// Two times said together. One "at night" often speaks for both: "eight to eleven at night" is 20:00 to 23:00.
function hoursOf(a, b) {
  let from = settle(a), to = settle(b);
  if (from === null && to === null) {
    if (a.minutes % 720 < b.minutes % 720 || a.minutes === b.minutes) return null; // "8 to 11" with no morning or night: we do not know
    from = a.minutes % 720; to = b.minutes % 720 + 720; // "nine to five"
  } else if (from === null) {
    const base = a.minutes % 720, options = [base, base + 720].map(m => ({ m, long: (to - m + 1440) % 1440 })).filter(o => o.long > 0);
    from = options.sort((x, y) => x.long - y.long)[0].m;
  } else if (to === null) {
    if (a.part === 'am' && b.minutes % 720 > from % 720) return null; // "8 in the morning to 11"
    const base = b.minutes % 720, options = [base, base + 720].map(m => ({ m, long: (m - from + 1440) % 1440 })).filter(o => o.long > 0);
    to = options.sort((x, y) => x.long - y.long)[0].m;
  }
  return from === to ? null : { opens: clockText(from), closes: clockText(to) };
}

// Takes the opening times out of the row. `said`: the words themselves, when we cannot tell morning from night.
function takeHours(row) {
  for (let i = 0; i < row.length; i++) {
    const a = timeAt(row, i);
    if (!a) continue;
    let k = i + a.used;
    if (row[k]?.cut) k++; // "from 8, to 11 at night"
    while (row[k] && (CLOSES.has(row[k].w) || row[k].w === 'and')) k++;
    const until = UNTIL.has(row[k]?.w) || row[k]?.raw === '-';
    if (!until && !CLOSES.has(row[k - 1]?.w)) continue;
    const b = timeAt(row, until ? k + 1 : k);
    if (!b) continue;
    let start = i;
    while (start > 0 && (OPEN.has(row[start - 1].w) || SMALL.has(row[start - 1].w))) start--;
    const opened = row.slice(start, i + 1).some(t => OPEN.has(t.w));
    if (!opened && !a.part && !b.part && a.sure === undefined && b.sure === undefined) continue; // "2 to 3 people"
    let end = (until ? k + 1 : k) + b.used;
    while (row[end] && ['every', 'day', 'daily', 'كل', 'يوم', 'يوميا'].includes(row[end].w)) end++;
    const said = row.slice(i, end).filter(t => !t.cut).map(t => t.raw).join(' ');
    row.splice(start, end - start, { cut: true });
    return hoursOf(a, b) ?? { said };
  }
  return null;
}

// ---------- the name, the kind and the menu ----------

const capital = text => text.charAt(0).toUpperCase() + text.slice(1);
const titled = text => (text === text.toLowerCase() ? text.replace(/(^|\s)(\p{Ll})/gu, (_, s, c) => s + c.toUpperCase()) : text);
const KINDS = Object.entries(KIND_WORDS).flatMap(([kind, words]) => words.map(w => ({ kind, words: plain(w).split(' ') }))).sort((a, b) => b.words.length - a.words.length);
const FOOD_WORDS = FOODS.flat(2).map(n => plain(n).split(' '));
const startsAt = (row, i, words) => words.every((w, k) => row[i + k]?.w === w || row[i + k]?.w === `ال${w}`);

export function kindIn(row) {
  for (let i = 0; i < row.length; i++) {
    const found = KINDS.find(k => startsAt(row, i, k.words));
    if (found) return { kind: found.kind, at: i, size: found.words.length };
  }
  return null;
}
const foodAt = (row, from = 0) => { for (let i = from; i < row.length; i++) if (FOOD_WORDS.some(w => startsAt(row, i, w))) return i; return -1; };

const words = list => list.map(t => t.raw).join(' ').trim();

// Where the name ends when nothing marks it: after "Palm Cafe", before the first dish we know, or before the last word.
function nameEnd(row) {
  const kind = kindIn(row), arabic = isArabic(words(row));
  let end = -1;
  if (kind && (kind.at > 0 && !arabic)) end = kind.at + kind.size;
  else {
    const food = foodAt(row, kind ? kind.at + kind.size : 1);
    end = food > 0 ? food : kind ? Math.min(row.length, kind.at + kind.size + 1) : row.length - 1;
  }
  return Math.max(0, end);
}

// و is "and" stuck to the next word: "وكرك" is karak. Not in words that begin with it, like ورق عنب.
const OWN_WAW = /^(?:ورق|وجب|ورد|وافل|واغيو|وصل)/;
function clean(list, first) {
  const out = [...list];
  while (out.length && FILLER.has(out[0].w)) out.shift();
  while (out.length && (FILLER.has(out.at(-1).w) || CURRENCY.has(out.at(-1).w))) out.pop();
  if (!first && out.length && /^و.{2,}/.test(out[0].w ?? '') && !OWN_WAW.test(out[0].w)) out[0] = { ...out[0], raw: out[0].raw.slice(1), w: out[0].w.slice(1) };
  return out;
}

function itemOf(list, price, first) {
  const said = words(clean(list, first)).slice(0, MOST.item).trim();
  if (!said || !/\p{L}/u.test(said)) return null;
  const known = dish(said);
  return known ? { name: known.en, nameAr: known.ar, price } : { name: capital(said), nameAr: null, price };
}

// The whole sentence → { name, kind, about, phone, menu }: null, '' or [] for what was not said.
export function readBusiness(text) {
  const out = { name: null, kind: null, about: null, phone: null, menu: [] };
  let rest = latinDigits(String(text ?? '')).slice(0, 600);
  const phone = rest.match(PHONE);
  if (phone && uaeNumber(phone[0])) {
    out.phone = phone[0].trim();
    rest = rest.replace(phone[0], ' , ').replace(/(?:my |our )?(?:phone|whatsapp|mobile|number)(?: number)?(?: is)?\s*:?\s*,|(?:رقمنا|رقمي|هاتف|الهاتف|واتساب|الرقم|رقم)\s*:?\s*,/gi, ',');
  }
  let row = tokens(rest);
  const hours = takeHours(row);
  while (row[0]?.cut) row.shift();

  // the name comes first
  const intro = plain(row.map(t => (t.cut ? ',' : t.raw)).join(' ')).match(NAME_INTRO);
  if (intro) row = row.slice(intro[0].trim().split(/\s+/).length);
  const cut = row.findIndex(t => t.cut), first = cut < 0 ? row : row.slice(0, cut), firstPrice = first.findIndex(isNumber);
  const sells = first.findIndex((t, i) => i > 0 && ['we', 'عندنا', 'لدينا', 'نبيع', 'نقدم', 'selling', 'sells', 'serving'].includes(t.w));
  if (first.length) {
    const kind = kindIn(first);
    let end;
    if (sells > 0) end = sells;
    else if (cut >= 0 && firstPrice < 0) end = first.length;
    else if (cut >= 0 && firstPrice === first.length - 1 && kind) end = kind.at + kind.size === firstPrice ? first.length : nameEnd(first.slice(0, firstPrice)); // "Cafe 21, ..."
    else if (firstPrice >= 0) end = kind || intro ? nameEnd(first.slice(0, firstPrice)) : foodAt(first) === 0 || (cut >= 0 && foodAt(first) < 0) ? 0 : nameEnd(first.slice(0, firstPrice));
    else end = kind || foodAt(first) > 0 ? nameEnd(first) : first.length;
    if (end > 0) {
      out.name = titled(words(first.slice(0, end))).slice(0, MOST.name).trim() || null;
      out.kind = kindIn(first.slice(0, end))?.kind ?? null;
      row = row.slice(end);
    }
  }

  // then what they sell: words, then their price
  let list = [];
  const left = [];
  const done = () => { // words with no price: a dish we know is an item all the same, anything else is a line about the place
    const parts = [[]];
    for (const t of list) if (t.w === 'and' || t.w === 'و') parts.push([]); else parts.at(-1).push(t);
    if (parts.every(p => clean(p, false).length <= 3) && parts.some(p => foodAt(clean(p, false)) === 0)) {
      for (const p of parts) { const item = itemOf(p, null, false); if (item) out.menu.push(item); }
    } else if (clean(list, true).length > 1) left.push(words(list));
    list = [];
  };
  for (let i = 0; i < row.length; i++) {
    const t = row[i];
    if (t.cut) { if (list.length) done(); continue; }
    if (!isNumber(t)) { if (!(CURRENCY.has(t.w) && !list.length)) list.push(t); continue; }
    if (MEASURE.has(row[i + 1]?.w)) { list.push({ w: String(t.n), raw: String(t.n) }); continue; } // 10 pieces
    const item = itemOf(list, Math.round(t.n * 100) / 100, !out.menu.length);
    if (item && t.n <= MOST.price) out.menu.push(item);
    list = [];
    if (CURRENCY.has(row[i + 1]?.w)) i++;
  }
  if (list.length) done();
  out.menu = out.menu.slice(0, MOST.menu);
  out.kind ??= kindIn(tokens(left.join(' , ')))?.kind ?? null;
  const said = left.map(l => capital(l)).join('. ');
  out.about = aboutLine({ about: said, hours, arabic: isArabic(rest) });
  return out;
}

// The form has no field for opening times, so they go in the one line about the business.
export function aboutLine({ about, hours, arabic }) {
  const open = !hours ? '' : hours.said ? (arabic ? `مفتوح ${/^من\s/.test(hours.said) ? '' : 'من '}${hours.said}` : `Open ${hours.said}`)
    : arabic ? `مفتوح من ${hours.opens} إلى ${hours.closes}` : `Open ${hours.opens} to ${hours.closes}`;
  const line = [about, open].filter(Boolean).join('. ');
  return (line.length <= MOST.about ? line : open || line.slice(0, MOST.about).trim()) || null;
}
