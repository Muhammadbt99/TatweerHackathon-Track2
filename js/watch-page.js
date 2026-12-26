// The friend's page (watch.html#p=…&b=…&c=…): the countdown to "back by", and what to do when it has passed. All of it
// comes from the link, which stays on this phone: we get nothing, and nobody here is watching. So the page says that.
import { el, icon } from './dom.js';
import { drawBack } from './back.js';
import { t, setLanguage, language, dateText, lengthText, pick } from './words.js';
import { dubaiDate, dubaiMinutes, time } from './time.js';
import { now } from './clock.js';
import { load, started, keepLang } from './store.js';
import { WATCH_PLACES, readWatch, watchPhase } from './watch-link.js';

export const WATCH_WORDS = {
  en: { page: 'Back by', went: 'They went to {place}.', by: 'Back by {time}', left: 'Time left', due: 'They should be back now. Call them.', callAt: 'No answer by {time}? Call 999.', toCall: 'Time until you call 999',
    late: 'It’s time to call', steps: ['Call them.', 'No answer? Keep trying for a few minutes.', 'Still no answer? Call 999.'], tellTitle: 'Tell the police', tell: ['Their name and phone number', 'They went to {place}', 'They said they’d be back by {time}', 'Their car, and its number plate', 'The last message or place they sent you'],
    call: 'Call 999', truth: 'This page doesn’t know if they’re back. Nobody else is watching.', newer: 'Did they send a newer message? Use that one.', uae: 'UAE time. Not in the UAE? Ask someone who is to call 999.',
    none: 'This link doesn’t work', noneWhy: 'Ask for the message again, or call them.', old: 'This link is old', oldWhy: 'It was for {time}.', own: 'Plan a day in Liwa' },
  ar: { page: 'العودة قبل', went: 'المكان: {place}.', by: 'العودة قبل {time}', left: 'الوقت المتبقي', due: 'من المفترض أنه عاد الآن. اتصل به.', callAt: 'لا يوجد رد حتى {time}؟ اتصل بالرقم 999.', toCall: 'الوقت المتبقي قبل الاتصال بالرقم 999',
    late: 'حان وقت الاتصال', steps: ['اتصل به.', 'لا يوجد رد؟ حاول عدة مرات لبضع دقائق.', 'ما زال لا يرد؟ اتصل بالرقم 999.'], tellTitle: 'أخبر الشرطة', tell: ['اسمه ورقم هاتفه', 'ذهب إلى {place}', 'قال إنه سيعود قبل {time}', 'سيارته ورقم لوحتها', 'آخر رسالة أو موقع أرسله إليك'],
    call: 'اتصل بالرقم 999', truth: 'هذه الصفحة لا تعرف إن كان قد عاد. لا أحد غيرك يتابع.', newer: 'هل أرسل إليك رسالة أحدث؟ اعتمد عليها.', uae: 'بتوقيت الإمارات. لست في الإمارات؟ اطلب من شخص هناك الاتصال بالرقم 999.',
    none: 'هذا الرابط لا يعمل', noneWhy: 'اطلب الرسالة مرة أخرى، أو اتصل به.', old: 'هذا الرابط قديم', oldWhy: 'كان لموعد {time}.', own: 'خطط ليوم في ليوا' },
};
const $ = id => document.getElementById(id);
const say = (key, vars = {}, text = WATCH_WORDS[language()][key]) => text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
let shown = null; // what is on the page now, so a second only changes the countdown

function clock(stamp) { // always the UAE's time, with its date when that is not today
  const ms = stamp * 60000, date = dubaiDate(ms);
  return `${time(Math.round(dubaiMinutes(ms, date)))}${date === dubaiDate(now()) ? '' : ` (${dateText(date)})`}`;
}

const call999 = cls => el('a', { class: cls, href: 'tel:999' }, icon('phone'), say('call'));

function draw(force = false) {
  const kept = readWatch(location.hash, now()), phase = !kept ? 'none' : kept.old ? 'old' : watchPhase(kept, now());
  const key = JSON.stringify([kept, phase, kept && dubaiDate(now())]);
  if (force || key !== shown) {
    shown = key;
    $('watch').dataset.phase = phase;
    const place = kept && pick(WATCH_PLACES[kept.place]), back = kept && clock(kept.back), call = kept && clock(kept.call);
    const real = !['none', 'old'].includes(phase);
    $('title').textContent = say(real ? 'by' : phase, { time: back });
    $('lede').textContent = real ? say('went', { place }) : say(`${phase}Why`, { time: back });
    const count = label => el('p', { class: 'watch-count' }, el('span', {}, say(label)), el('strong', { id: 'left', role: 'timer' }));
    $('watch').replaceChildren(...{
      wait: () => [count('left'), el('p', {}, say('callAt', { time: call }))],
      due: () => [el('p', { class: 'watch-now' }, say('due')), count('toCall'), el('p', {}, say('callAt', { time: call }))],
      late: () => [el('h2', {}, say('late')), el('ol', {}, WATCH_WORDS[language()].steps.map(x => el('li', {}, x))), call999('big'),
        el('h2', {}, say('tellTitle')), el('ul', {}, WATCH_WORDS[language()].tell.map(x => el('li', {}, say('', { place, time: back }, x))))],
      none: () => [], old: () => [],
    }[phase]());
    const abroad = Intl.DateTimeFormat().resolvedOptions().timeZone !== 'Asia/Dubai';
    $('truth').replaceChildren(...(real ? [el('p', {}, el('strong', {}, say('truth'))), el('p', {}, say('newer')), abroad && el('p', {}, say('uae'))].filter(Boolean) : []));
  }
  const left = $('left');
  if (left) {
    const text = lengthText(Math.max(1, Math.ceil((phase === 'wait' ? kept.back : kept.call) - now() / 60000)));
    if (left.textContent !== text) left.textContent = text;
  }
}

function drawWords() {
  const html = document.documentElement;
  html.lang = language();
  html.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = `${say('page')} · ${t('appName')}`;
  drawBack($('brand').parentNode, './');
  $('brand').querySelector('span').textContent = t('appName');
  const other = language() === 'en' ? 'ar' : 'en';
  Object.assign($('lang'), { textContent: other === 'ar' ? 'عربي' : 'EN', lang: other, title: t('otherLanguage') });
  $('foot').replaceChildren(el('a', { class: 'link icon-link', href: `./?lang=${language()}` }, icon('train'), say('own')));
  draw(true);
}

function start() {
  setLanguage(new URLSearchParams(location.search).get('lang') ?? load('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
  $('lang').addEventListener('click', () => {
    setLanguage(language() === 'en' ? 'ar' : 'en');
    keepLang(language());
    drawWords();
    $('lang').focus();
  });
  addEventListener('hashchange', () => draw());
  drawWords();
  setInterval(() => draw(), 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) draw(); });
  started();
}

if (globalThis.document) start();
