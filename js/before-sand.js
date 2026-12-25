// "Before the sand": what to do before driving onto the dunes, and a message to somebody who will notice if you are not
// back. Works with no signal. Nothing comes to us: the words go from this phone to whoever they choose.
//
// Where the words come from (opened 24 Dec 2026). We are not a rescue service: no tyre pressures and no routes.
//   Full tank, water, two cars, tell someone your return time, 999 and 998:
//     www.liwacamping.com/blog/liwa-desert-safety-tips (a Liwa camp's guide)
//   Water, 999 and 998: visitabudhabi.ae/en/things-to-do/adventure/desert/off-road-desert-driving
//   Helmets, and an adult watching anyone under 18 who rides (Abu Dhabi Police):
//     gulfnews.com/uae/abu-dhabi-police-issue-safety-guidelines-for-liwa-festival-visitors-1.500781447
//   Fake adverts for camps and bikes that ask for money first (Abu Dhabi Police, 21 Dec 2026):
//     www.khaleejtimes.com/uae/abu-dhabi-police-fake-liwa-festival-deals-visitors
import { el, icon } from './dom.js';
import { DAY, addDays, clockText, dubaiDate, dubaiMinutes } from './time.js';
import { dateText, language, pick, t } from './words.js';
import { now } from './clock.js';
import { isDemo } from './store.js';
import { callLink, whatsappLink } from './messages.js';

export const SAND_WORDS = {
  en: { title: 'Before the sand', shops: 'Shops, fuel and charging', rescue: 'Free help if you get stuck:', tips: ['Fill the tank', 'Take water', 'Go with a second car', 'Children on bikes: helmet on, adult watching', 'Renting a camp or bike? Don’t send money to someone you don’t know'],
    police: 'Police', ambulance: 'Ambulance', back: 'I’ll be back by', tell: 'Tell someone', note: 'You choose who. We don’t see it or check you’re back.',
    copied: 'Copied. Send it to someone.', copyIt: 'Copy this and send it to someone.', whatsapp: 'Open WhatsApp', message: 'Your message',
    sand: 'the sand near Liwa', on: '{time} on {date}',
    text: 'I’m going to {place}. I should be back by {back}. If you can’t reach me by {call}, call 999.' },
  ar: { title: 'قبل الرمال', shops: 'متاجر ووقود وشحن', rescue: 'مساعدة مجانية إذا علقت:', tips: ['املأ الخزان بالوقود', 'خذ معك ماء', 'اذهب مع سيارة ثانية', 'الأطفال على الدراجات: خوذة وشخص بالغ يراقبهم', 'تستأجر مخيمًا أو دراجة؟ لا ترسل المال إلى شخص لا تعرفه'],
    police: 'الشرطة', ambulance: 'الإسعاف', back: 'سأعود قبل', tell: 'أخبر شخصًا', note: 'أنت تختار من تخبره. لا نرى الرسالة ولا نتأكد من عودتك.',
    copied: 'نُسخت الرسالة. أرسلها إلى شخص تعرفه.', copyIt: 'انسخ الرسالة وأرسلها إلى شخص تعرفه.', whatsapp: 'افتح واتساب', message: 'رسالتك',
    sand: 'الرمال قرب ليوا', on: '{time} يوم {date}',
    text: 'أنا ذاهب إلى {place}. من المفترض أن أعود قبل الساعة {back}. إذا لم تتمكن من الوصول إليّ بحلول الساعة {call}، فاتصل بالرقم 999.' },
};
const DRIVER_TIPS = [0, 2]; // in `tips`: the tank and the second car
export const WAIT = 60; // minutes after "back by" before they should call
const STEP = 30, AHEAD = 24 * 60, MORNING = 5 * 60; // the earliest to offer on a day still to come
const word = (key, vars = {}, lang = language()) => String(SAND_WORDS[lang][key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// Is there sand in this day? For whoever decides whether to show the card.
export const hasSand = places => places.some(p => p.kind === 'dunes');

// The half hours you could be back by: from at least half an hour from now, for a day. Minutes since midnight of today.
export function backSlots(minutes) {
  const first = Math.ceil((minutes + STEP) / STEP) * STEP;
  return Array.from({ length: AHEAD / STEP }, (_, i) => first + i * STEP);
}

// The message. A time after midnight, or on a day still to come (`later`), says its date, so nobody waits for the wrong night.
export function backMessage({ date, back, place = null, later = false, lang = language() }) {
  const at = minutes => (minutes < DAY && !later ? clockText(minutes) : word('on', { time: clockText(minutes), date: dateText(addDays(date, Math.floor(minutes / DAY)), lang) }, lang));
  return word('text', { place: place ? pick(place, lang) : word('sand', {}, lang), back: at(back), call: at(back + WAIT) }, lang);
}

// UAE Rescue: a volunteer team licensed in Abu Dhabi. Its app's page (read 25 Dec 2026) says help is free, anywhere in the
// UAE, for a car stuck off the road, broken down or out of fuel. Only an iPhone app was found, so the link says so.
export const RESCUE_APP = 'https://apps.apple.com/ae/app/id1455614366';
export const rescueLink = () => el('a', { class: 'link rescue-app', href: RESCUE_APP, target: '_blank', rel: 'noopener' }, t('help.stuckApp'));

// One line until you open it, unless dunes are in the plan. It stays as you left it when the day is drawn again.
let opened = null;

// The card. `place`: { en, ar }, where they are going, or nothing for "the sand near Liwa".
// `drives`: false for a passenger, who has no tank to fill and no second car to bring.
// `day` and `home`: the plan's date and when it heads home (minutes), so the message never says a time before that.
export function sandCard({ place = null, drives = true, day = null, home = null } = {}) {
  const today = () => dubaiDate(now()), base = () => (day > today() ? day : today());
  const slots = () => backSlots(base() === today() ? dubaiMinutes(now(), today()) : MORNING);
  const first = () => (day === base() && home !== null && slots().find(m => m >= home)) || slots()[5]; // no plan to go by: about three hours from now
  let date = base(), back = first();
  const select = el('select', { onchange: () => { back = Number(select.value); after.replaceChildren(); } });
  const fill = () => select.replaceChildren(...slots().map(m => el('option', { value: String(m), selected: m === back },
    m < DAY ? clockText(m) : `${clockText(m)} · ${dateText(addDays(date, Math.floor(m / DAY)), language(), false)}`)));
  const after = el('div', { class: 'sand-after', role: 'status' });

  // No share sheet, or it failed: the words themselves, to copy, and WhatsApp.
  async function show(text) {
    const box = el('textarea', { readOnly: true, rows: 6, 'aria-label': word('message'), value: text });
    const said = el('p', {}, word('copyIt'));
    after.replaceChildren(said, box, el('a', { class: 'link', href: whatsappLink('', text), target: '_blank', rel: 'noopener' }, word('whatsapp')));
    try { await navigator.clipboard.writeText(text); said.textContent = word('copied'); } catch { box.select(); }
  }
  async function tell() {
    if (date !== base() || !slots().includes(back)) { // left open too long: that time is nearly here or gone, so choose again first
      date = base(); back = first(); fill(); select.focus();
      return;
    }
    const text = backMessage({ date, back, place, later: date !== today() });
    if (navigator.share) {
      try { await navigator.share({ text }); return; } catch (error) { if (error?.name === 'AbortError') return; }
    }
    await show(text);
  }
  fill();
  return el('details', { class: 'sand', open: opened ?? Boolean(place && drives) },
    el('summary', { onclick: event => { opened = !event.currentTarget.parentNode.open; } }, icon('dunes'), el('h2', {}, word('title'))),
    el('ul', { class: 'sand-tips' }, SAND_WORDS[language()].tips.filter((_, i) => drives || !DRIVER_TIPS.includes(i)).map(tip => el('li', {}, tip))),
    drives && el('a', { class: 'link sand-shops', href: `food.html?station=liwa&lang=${language()}${isDemo ? '&demo=1' : ''}#stock` }, word('shops')),
    drives && el('p', { class: 'sand-rescue' }, word('rescue'), ' ', rescueLink()),
    el('p', { class: 'sand-call' }, [['police', '999'], ['ambulance', '998']].map(([who, number]) =>
      el('a', { href: callLink(number) }, word(who), ' ', el('strong', {}, number)))),
    el('div', { class: 'sand-tell' }, el('label', {}, el('span', {}, word('back')), select),
      el('button', { class: 'big', type: 'button', onclick: tell }, word('tell'))),
    after, el('p', { class: 'sand-note' }, word('note')));
}
