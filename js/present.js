// Presenter mode: the live example (stage.html), one step at a time, for a clicker. Nothing moves until Next.
//
//   present.html          (stage.html?present=1 leads here)   &lang=ar for Arabic
//   Next      PageDown, right or down arrow, space      Back   PageUp, left or up arrow
//   1 to 7    that step                                 0 or Home, R   from the start      F   "Fill the train"
//
// The stage itself does everything: this page only presses the buttons a person would press. Back cannot undo a
// press, so a second stage waits behind the first one. It is brought to the step before, out of sight, and then
// takes the first one's place. "Fill the train" has a stage of its own, so the story stands still behind it.
import { icon } from './dom.js';
import { language, setLanguage, t } from './words.js';
import { started } from './store.js';
import { askSaved } from './offline.js';
import { press } from '../demo/runner.js';

const WORDS = {
  en: { title: 'Qadimoon · قادمون: on stage', next: 'Next', back: 'Back', bar: 'Presenter', saved: 'Works with no internet',
    steps: ['The phone, before planning', 'The plan', 'What the cafe gets', 'The cafe’s board counts them', 'The cafe is ready', 'Their train is in', 'They came'] },
  ar: { title: 'قادمون · Qadimoon: على المسرح', next: 'التالي', back: 'السابق', bar: 'المقدّم', saved: 'يعمل بلا إنترنت',
    steps: ['الهاتف قبل التخطيط', 'الخطة', 'ما يصل إلى المقهى', 'لوحة المقهى تحسبهم', 'المقهى جاهز', 'وصل قطارهم', 'لقد وصلوا'] },
};
const word = key => WORDS[language()][key];
const STEPS = ['plan', 'coming', 'send', 'done', 'told', 'in', 'came']; // js/stage.js `step`
const LAST = STEPS.length - 1;
const TWICE = 500;       // milliseconds: two presses this close are one
const LONGEST = 2000;    // a step's motion. A glow that lasts longer does not keep the presenter waiting
const GIVE_UP = 5000;    // for a step that does not come

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const wait = ms => new Promise(done => setTimeout(done, ms));

// ---------- one stage ----------

function makeStage(extra = '') {
  const frame = document.createElement('iframe');
  frame.allow = 'fullscreen; screen-wake-lock';
  frame.inert = true;
  const day = params.get('day');
  const docs = () => [frame.contentDocument, ...['phone', 'cafe'].map(id => frame.contentDocument?.getElementById(id)?.contentDocument)].filter(Boolean);
  const inner = id => frame.contentDocument.getElementById(id);
  const stage = {
    frame, inner,
    get step() { return STEPS.indexOf(frame.contentWindow?.stage?.step); }, // -1: somebody has tapped their way out of the story
    // null while its page is still loading
    get lang() { return frame.contentWindow?.stage ? frame.contentDocument.documentElement.lang : null; },
    tellLang() { frame.title = t('stage.title'); if (stage.lang && stage.lang !== language()) inner('lang').click(); },
    remove() { frame.remove(); },
    // short motions still running in any of the three pages
    motions: () => docs().flatMap(d => d.getAnimations()).filter(a => a.playState === 'running' && a.effect.getComputedTiming().endTime <= 1300),
    finish() { for (const a of docs().flatMap(d => d.getAnimations())) if (a.effect.getComputedTiming().endTime !== Infinity) a.finish(); },
    where: () => docs().map(d => Math.round(d.defaultView?.scrollY ?? 0)).join(),
    hurry: on => frame.contentWindow.stage.hurry(on),
    align: () => frame.contentWindow.stage.align(),
    get leading() { return frame.contentWindow.stage.leading; },
  };
  stage.loaded = new Promise(done => frame.addEventListener('load', async () => {
    listen(frame.contentWindow);
    // the frames inside get a new page now and then, and somebody may tap in them: the keys must work from there too
    for (const id of ['phone', 'cafe']) { listen(inner(id).contentWindow); inner(id).addEventListener('load', () => listen(inner(id).contentWindow)); }
    const ends = Date.now() + 30000;
    while (stage.step !== 0 && Date.now() < ends) await wait(30);
    done(stage);
  }, { once: true }));
  frame.src = `stage.html?demo=1&held=1&lang=${language()}${day ? `&day=${encodeURIComponent(day)}` : ''}${extra}`;
  frame.title = t('stage.title');
  $('frames').append(frame);
  return stage;
}

// The one button that leads from the step before to step `to`.
function pressFor(stage, to) {
  const phone = stage.inner('phone'), cafe = stage.inner('cafe');
  const onPhone = (name, key) => press(phone.contentDocument, name, { href: phone.contentWindow.location.href, word: () => [t(key, {}, 'en'), t(key, {}, 'ar')] });
  if (to === 1) return onPhone('planDay', 'planIt');
  if (to === 2) return onPhone('imComing', 'imComing');
  if (to === 3) return onPhone('sendDemo', 'send');
  if (to === 4) return click(stage.inner('guide-ready'));
  if (to === 5) return click(stage.inner('guide-skip'));
  return click(cafe.contentDocument.querySelector('#lines .line:not(.blank) .mark[aria-disabled="false"]'));
}
const click = button => { button?.click(); return !!button; };

// Press until the stage says it is there: a button can be a moment late. false: it did not come.
async function takeStep(stage, to) {
  const ends = Date.now() + GIVE_UP;
  for (let pressed = 0; stage.step !== to; await wait(20)) {
    if (Date.now() > ends) return false;
    if (stage.step !== to - 1) continue;
    if (Date.now() - pressed > 250 && pressFor(stage, to)) pressed = Date.now();
    else if (!pressed && Date.now() > ends - GIVE_UP + 1500) return false; // no such button on the phone: somebody is elsewhere in the app
  }
  // a small screen shows one side at a time: turn to the one where it happened
  if (to === 3 && innerWidth < 900) stage.inner('show-cafe').click();
  return true;
}

// Until nothing has moved for a moment. `hurried`: jump to the end.
async function settle(stage, hurried = () => true, longest = LONGEST) {
  const ends = Date.now() + longest;
  let quiet = 0, was = '', told = false, aligned = false;
  while (quiet < 4 && Date.now() < ends) {
    if (hurried()) { if (!told) stage.hurry(told = true); stage.finish(); }
    const now = stage.where();
    quiet = stage.leading || stage.motions().length || now !== was ? 0 : quiet + 1;
    was = now;
    if (quiet === 4 && !aligned) { aligned = true; quiet = 0; stage.align(); }
    await wait(40);
  }
  if (told) stage.hurry(false);
}

// ---------- the story ----------

setLanguage(params.get('lang') ?? (navigator.language?.startsWith('ar') ? 'ar' : 'en'));
let shown = makeStage(), spare = null;
let at = 0;             // the step on the screen
let moving = false;     // a step is on its way: Next only finishes it
let hurried = false;
let building = false;   // the stage behind is being brought to a step
let lastPress = -Infinity;

// true: this press counts. Two close together are one, whichever button it was. By the time the press was made, not
// the time we heard of it: a slow computer hears both late.
function counts(e) {
  const now = e.view.performance.timeOrigin + e.timeStamp;
  if (now - lastPress < TWICE) return false;
  lastPress = now;
  return true;
}

async function next(e) {
  if (moving) { hurried = true; counts(e); return; }
  if (building || !counts(e)) return;
  if (hall?.on) return hallNext();
  const here = shown.step;
  if (here < 0) return goTo(Math.min(at + 1, LAST));
  at = here;
  if (at === LAST) return;
  const stage = shown, to = at + 1;
  moving = true;
  hurried = false;
  at = to;
  draw();
  const came = await takeStep(stage, to);
  if (came) await settle(stage, () => hurried || stage !== shown);
  if (stage !== shown) return; // Back, before it was over
  moving = false;
  draw();
  if (!came) goTo(to);
}

function back(e) {
  if (building || !counts(e)) return;
  if (hall?.on) return hallBack();
  const here = shown.step;
  if (!moving && here < 0) return goTo(at); // back to the story
  if (!moving) at = here;
  if (at > 0) goTo(at - 1);
}

// Any step, exactly as Next shows it: the stage behind is taken there, then they change places.
async function goTo(to) {
  if (building) return;
  building = true;
  at = to;
  draw();
  await shown.loaded; // the first one goes first, so it is there as soon as it can be
  const stage = spare ??= makeStage();
  await stage.loaded;
  stage.tellLang();
  stage.hurry(true);
  let good = true;
  for (let step = 1; good && step <= to; step++) {
    good = await takeStep(stage, step);
    // the plan is scrolled to "I'm coming" before the sheet covers it, and all of it is still before anybody sees it
    if (good && (step === 1 || step === to)) { await settle(stage, undefined, GIVE_UP); stage.hurry(step < to); }
  }
  spare = null;
  if (good) { show(stage, shown); shown.remove(); shown = stage; } else { stage.remove(); at = Math.max(0, shown.step); }
  building = moving = false;
  draw();
  prepare();
}
const jump = to => e => { if (!building && counts(e)) { if (hall?.on) leaveHall(); goTo(to); } };

function show(stage, before) {
  before.frame.classList.remove('on');
  before.frame.inert = true;
  stage.frame.inert = false;
  stage.frame.classList.add('on');
}

async function prepare() {
  await shown.loaded;
  spare ??= makeStage();
}

// ---------- "Fill the train" ----------

let hall = null; // its own stage. `on`: it is what everybody sees
function makeHall() {
  hall = makeStage('&hall=1');
  hall.on = false;
  hall.loaded.then(stage => {
    for (const id of ['hall', 'qr-box']) stage.inner(id).addEventListener('close', () => { if (hall.on && !onBoard()) leaveHall(); });
  });
}
const onBoard = () => hall.frame.contentDocument.body.dataset.view === 'cafe'; // "See the cafe's screen" was pressed

async function openHall(e) {
  if (building || !counts(e)) return;
  if (hall?.on) return leaveHall();
  if (moving) hurried = true;
  if (!hall) makeHall();
  hall.on = true;
  const mine = hall;
  await hall.loaded;
  if (!mine.on) return;
  hall.tellLang();
  show(hall, shown);
  hall.inner('show-phone').click();
  hall.inner('qr').click();
  draw();
}

function leaveHall() {
  hall.on = false;
  for (const id of ['hall', 'qr-box']) hall.inner(id)?.close();
  show(shown, hall);
  draw();
}

function hallNext() {
  const box = hall.inner('hall');
  if (!box?.open) { if (onBoard()) leaveHall(); return; }
  if (box.classList.contains('leaving')) return hall.finish();
  const main = box.querySelector('#hall-go, #hall-ready');
  if (main) { if (!main.disabled) main.click(); } else box.querySelector('.hall-foot button')?.click(); // "See the cafe's screen"
}

function hallBack() {
  if (hall.inner('hall')?.open || !onBoard()) return leaveHall();
  hall.inner('show-phone').click();
  hall.inner('qr').click();
}

// ---------- keys, from whichever page has them ----------

const KEYS = { PageDown: next, ArrowRight: next, ArrowDown: next, ' ': next, PageUp: back, ArrowLeft: back, ArrowUp: back, Home: jump(0) };
const CODES = { Digit0: jump(0), Numpad0: jump(0), KeyR: jump(0), KeyF: openHall };
for (let n = 1; n <= STEPS.length; n++) CODES[`Digit${n}`] = CODES[`Numpad${n}`] = jump(n - 1);

const heard = new WeakSet();
function listen(view) {
  if (!view || heard.has(view.document)) return;
  heard.add(view.document);
  view.addEventListener('keydown', onKey, true);
  view.addEventListener('keyup', e => { if (e.key === ' ' && !onBar(e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
const onBar = e => $('bar').contains(e.target); // a button of ours that has the focus is pressed with space, as always
function onKey(e) {
  if (e.ctrlKey || e.altKey || e.metaKey || (e.key === ' ' && onBar(e))) return;
  const does = KEYS[e.key] ?? CODES[e.code]; // the digits by their place, so an Arabic keyboard works too
  if (!does) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (!e.repeat) does(e); // held down is still one press
}

// ---------- the row of buttons ----------

function draw() {
  document.documentElement.lang = language();
  document.documentElement.dir = language() === 'ar' ? 'rtl' : 'ltr';
  document.title = $('title').textContent = word('title');
  const write = (id, words) => { if ($(id).textContent !== words) $(id).textContent = words; };
  write('at', `\u2066${at + 1} / ${STEPS.length}\u2069`);
  write('say', hall?.on ? t('hall.open') : word('steps')[at]);
  $('bar').toggleAttribute('data-moving', moving || building); // for the tests, and scripts/stage-check.mjs
  $('next').setAttribute('aria-disabled', String(!hall?.on && at === LAST));
  $('back').setAttribute('aria-disabled', String(!hall?.on && at === 0));
  $('hall').setAttribute('aria-pressed', String(!!hall?.on));
}

function words() {
  $('bar').setAttribute('aria-label', word('bar'));
  $('next').replaceChildren(word('next'), icon('go'));
  const name = (id, picture, text) => { $(id).replaceChildren(icon(picture)); $(id).setAttribute('aria-label', text); $(id).title = text; };
  name('back', 'back', word('back'));
  $('back').firstChild.classList.add('flip');
  name('restart', 'again', t('stage.again'));
  name('hall', 'qr', t('hall.open'));
  name('saved', 'check', word('saved'));
  const other = language() === 'en' ? 'ar' : 'en';
  $('lang').textContent = other === 'ar' ? 'عربي' : 'EN';
  $('lang').lang = other;
  $('lang').title = t('otherLanguage');
  draw();
}

function setLang(lang) {
  setLanguage(lang);
  words();
  for (const stage of [shown, spare, hall]) stage?.tellLang();
}

for (const [id, does] of [['next', next], ['back', back], ['restart', jump(0)], ['hall', openHall], ['lang', () => setLang(language() === 'en' ? 'ar' : 'en')]]) {
  // after a tap the focus leaves the button, so the clicker's space is Next again. (detail 0: pressed with a key)
  $(id).addEventListener('click', e => { if (e.detail) $(id).blur(); does(e); });
}

// Somebody may tap in the phone or on the board, or change the language there: the row follows.
setInterval(() => {
  const front = hall?.on ? hall : shown;
  if (front.lang && front.lang !== language() && !building) setLang(front.lang);
  if (moving || building || hall?.on || shown.step < 0 || shown.step === at) return;
  at = shown.step;
  draw();
}, 300);

const awake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); };
addEventListener('visibilitychange', awake);

words();
show(shown, shown);
listen(window);
started();
awake();
prepare().then(() => { try { if (sessionStorage.getItem('qadimoon.room')) makeHall(); } catch { /* storage blocked: no room to keep */ } }); // loaded again: the phones are still on
// everything on this computer, so the next step never waits for the hall's Wi-Fi
navigator.serviceWorker?.register('sw.js').then(() => askSaved(navigator.serviceWorker, 60000)).then(saved => { $('saved').hidden = saved !== true; }).catch(() => {});
