// The guest checks in: the cafe's board can show a QR code that changes every 30 seconds, and a guest who tapped "I'm
// coming" scans it with the phone's own camera. It opens here.html (js/here-page.js) and their visit is marked as here.
// The codes are made on our server (proof.py) from a secret that never leaves it. A scan shows that a phone with that
// visit read the cafe's live code. That is stronger than the cafe's own tap, but not absolute proof: a live code could
// be sent on within about a minute.
import { el } from './dom.js';
import { language, t } from './words.js';
import { qrSvg } from './qr.js';
import { isVisit } from './visits.js';

export const PROOF_WORDS = {
  en: {
    title: 'Guests check in', how: 'Guests who tapped “I’m coming” scan this, and they’re marked as here. It changes every 30 seconds.',
    code: 'QR code for guests to scan when they arrive', example: 'Example code', scan: 'Scan it as the guest', nobody: 'Everyone on the board is already here, or nobody is coming yet.',
    lost: 'No connection, so no code. Tap “They came” instead.', scanned: 'The guest scanned your code', sayHere: 'Checked in: {line}',
    count: 'Groups who scanned your code: {n} of {of}.', rest: 'The others: your tap only.', limit: 'A scan is stronger than a tap, but not absolute proof.',
    wait: 'One moment…', done: 'Their screen shows it too.', open: 'Open Qadimoon',
    none: 'No visit found here', noneMore: 'This code is for guests who tapped “I’m coming” first. Just tell them you’re here.', noneWhere: 'Tapped it already? It may be in another browser, or in the app on your home screen.', plan: 'Plan a day here',
    old: 'That code has changed', oldMore: 'Scan the one on the screen now.',
    early: 'Not yet', earlyTrain: 'The {time} train isn’t in. Scan again when you arrive.', earlyCar: 'You can check in from {time}.',
    offline: 'No connection', offlineMore: 'Try again, or just tell them you’re here.', busy: 'Too many tries', busyMore: 'Wait a minute, then scan again.',
    bad: 'Scan the code on their screen', badMore: 'It opens this page and marks you as here.', demo: 'This is an example code', demoMore: 'At a real cafe, scanning it marks your visit as here.', page: 'I’m here',
  },
  ar: {
    title: 'تسجيل وصول الضيوف', how: 'من ضغط «أنا قادم» يمسح هذا الرمز، فيُسجَّل وصوله. يتغير الرمز كل 30 ثانية.',
    code: 'رمز QR يمسحه الضيوف عند وصولهم', example: 'رمز للمثال', scan: 'امسحه بدور الضيف', nobody: 'كل من على اللوحة وصل، أو لا أحد قادم بعد.',
    lost: 'لا اتصال، فلا رمز الآن. اضغط «وصلوا» بدلًا من ذلك.', scanned: 'مسح الضيف رمزك', sayHere: 'سجّل وصوله: {line}',
    count: 'المجموعات التي مسحت رمزك: {n} من {of}.', rest: 'الباقي: بضغطتك فقط.', limit: 'المسح أقوى من الضغطة، لكنه ليس دليلًا قاطعًا.',
    wait: 'لحظة…', done: 'يظهر ذلك على شاشتهم أيضًا.', open: 'افتح قادمون',
    none: 'لم نجد زيارتك هنا', noneMore: 'هذا الرمز لمن ضغط «أنا قادم» أولًا. أخبرهم فقط أنك وصلت.', noneWhere: 'ضغطته من قبل؟ ربما في متصفح آخر، أو في التطبيق على شاشتك الرئيسية.', plan: 'خطّط يومًا هنا',
    old: 'تغيّر هذا الرمز', oldMore: 'امسح الرمز الظاهر على الشاشة الآن.',
    early: 'ليس بعد', earlyTrain: 'لم يصل قطار {time} بعد. امسح الرمز مجددًا عند وصولك.', earlyCar: 'يمكنك تسجيل وصولك من {time}.',
    offline: 'لا يوجد اتصال', offlineMore: 'حاول مجددًا، أو أخبرهم فقط أنك وصلت.', busy: 'محاولات كثيرة', busyMore: 'انتظر دقيقة، ثم امسح الرمز مجددًا.',
    bad: 'امسح الرمز على شاشتهم', badMore: 'يفتح هذه الصفحة ويسجّل وصولك.', demo: 'هذا رمز للمثال', demoMore: 'في مقهى حقيقي، يسجّل مسحُه وصولك.', page: 'وصلت',
  },
};
export const proofWord = (key, vars = {}, lang = language()) => PROOF_WORDS[lang][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// ---------- the link in the code ----------

// Everything is after the #, which browsers keep to themselves, so no code is ever written in a server's log.
export function hereLink(base, place, code, demo = false) {
  const url = new URL('here.html', base);
  if (demo) url.search = '?demo=1';
  url.hash = new URLSearchParams({ place, code });
  return url.href;
}
export function readHere(hash) {
  const link = new URLSearchParams(hash.replace(/^#/, '')), place = link.get('place') ?? '', code = link.get('code') ?? '';
  return /^[a-z0-9-]{1,60}$/.test(place) && /^[A-Za-z0-9_-]{16}$/.test(code) ? { place, code } : null;
}

// The visits this phone holds for a place on a date: from a day's plan (js/coming.js), by car (js/car.js), or an
// audience tap (js/join.js). `maybe`: sent, but the answer was lost, so the cafe may have it.
export function heldVisits({ sent, car, join }, place, date) {
  const plan = sent && Object.hasOwn(sent, place) ? sent[place] : null;
  return [{ from: 'sent', visit: !plan?.cancel && (plan?.visit ?? plan?.maybe) }, { from: 'car', visit: car?.visit }, { from: 'join', visit: join?.visit }]
    .filter(({ visit }) => isVisit(visit) && visit.place === place && visit.date === date);
}

// ---------- on the board: a fold, shut until the owner wants it ----------

const AGAIN = 3000; // no answer: ask again after this long, in milliseconds

// box: the <details>; ask() → { code, left, every }; link(code) → the address in the QR code
// warn() → a line under it, or nothing. scan: only in the example, what "Scan it as the guest" does. opened(on): the owner opened or shut it
export function makeCheckin({ box, ask, link, scan = null, warn = () => '', opened = () => {} }) {
  const title = el('summary', {}), code = el('div', { class: 'checkin-code' }), left = el('div', { class: 'checkin-left', 'aria-hidden': 'true' });
  const words = el('p', { class: 'checkin-how' }), more = el('p', { class: 'owner-note' }), press = el('button', { class: 'ready checkin-scan', type: 'button', onclick: () => scan?.() });
  box.replaceChildren(title, el('div', { class: 'checkin' }, code, left, words, more, scan && press));
  let now = null, until = 0, turn = 0, timer = 0;

  function draw() {
    title.textContent = proofWord('title');
    words.textContent = proofWord(now ? 'how' : 'lost');
    words.hidden = !now && !until; // the first answer is on its way
    more.textContent = scan ? proofWord('example') : warn() || '';
    more.hidden = !more.textContent;
    press.textContent = proofWord('scan');
    code.hidden = left.hidden = !now;
    code.replaceChildren(...(now ? [qrSvg(link(now.code), proofWord('code'))] : []));
  }

  async function look() {
    clearTimeout(timer);
    const mine = ++turn;
    if (!box.open || document.hidden) return;
    let wait = AGAIN;
    try {
      const got = await ask();
      if (mine !== turn) return;
      now = got;
      until = performance.now() + got.left;
      wait = got.left + 100;
      left.style.setProperty('--every', `${got.every}ms`);
      left.style.setProperty('--gone', `${got.left - got.every}ms`);
      left.replaceChildren(el('i')); // a new bar, starting where this code is
      draw();
    } catch (error) {
      if (mine !== turn) return;
      if (error?.why === 'gone') { box.hidden = true; return; } // a server from before the codes
      until ||= 1;
      if (performance.now() > until) { now = null; draw(); } // never a code that has stopped working
    }
    timer = setTimeout(look, wait);
  }

  box.addEventListener('toggle', () => { opened(box.open); look(); });
  document.addEventListener('visibilitychange', look);
  return { draw, look };
}

// "Groups who scanned your code: 2 of 5." Nothing until somebody has.
export const scanCount = ({ scanned, arrived }) => (scanned ? [proofWord('count', { n: scanned, of: arrived }), scanned < arrived && proofWord('rest'), proofWord('limit')].filter(Boolean).join(' ') : '');
