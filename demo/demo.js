// The self-playing demo: the real app in a big phone, with the story in big words beside it. The real
// cafe screen and the page for businesses come in, in a tablet, only for the scenes about them. It plays the scenes in scenes.js, then starts again with fresh example data.
//
// The frames are the app's own pages with ?demo=1: a pretend clock, nothing saved on this device,
// and "I'm coming" travels over a BroadcastChannel to the board in the next frame, never to a server.
// The page can press only the buttons on the SAFE list in runner.js.
import { SCENES } from './scenes.js';
import { CAPTIONS, HONEST, UI } from './captions.js';
import { SAFE, press, readValue, captionText, progress, aim, catchUp } from './runner.js';
import { t as appWord } from '../js/words.js';
import { makeSound } from '../js/sound.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SPEED = Math.min(20, Math.max(0.25, Number(params.get('speed')) || 1)); // ?speed=4 for tests
const still = matchMedia('(prefers-reduced-motion: reduce)');
const PHONE = { width: 414, height: 868 }; // 390 × 844 and its edge
const DRAWN = 600; // the width the cafe's screen and the business page are drawn at in the tablet, before it is scaled
const SLIM = 400; // on a phone they are drawn at a phone's width instead, so their words can be read
const LABEL = 40; // the name above a device, and its gap
const log = text => console.info(text);

let lang = ['en', 'ar'].includes(params.get('lang')) ? params.get('lang') : navigator.language?.startsWith('ar') ? 'ar' : 'en';
let at = 0;           // the scene on screen
const heading = aim(SCENES.length); // the scene Back and Next are heading for, which `at` catches up with
let applied = 0;      // how many scenes have fully happened in the frames since they were loaded
let run = 0;          // goes up on every jump, so an old scene stops halfway
let playing = true, ready = false, elapsed = 0, last = 0;
let values = {};      // numbers read off the screen in this round
let room = '';

// Sounds: taps, the board's ding, a whoosh between scenes, the chime as it starts again. Only after
// somebody taps or presses a key on this page (or the Sound button), and the choice is remembered.
const sound = makeSound({ name: 'demo', start: true });
sound.listen();
let whooshed = 0;

const ui = key => UI[lang][key] ?? UI.en[key];
const word = key => [appWord(key, {}, 'en'), appWord(key, {}, 'ar')]; // a label may still be in the other language for a moment
const pause = ms => new Promise(done => setTimeout(done, ms / SPEED));

// ---------- the frames ----------

const frame = name => $(name);
const doc = name => { try { return frame(name).contentDocument; } catch { return null; } };
// every page a frame opens, also the ones the app goes to by itself (the food page), hides its scroll bars
for (const name of ['phone', 'board', 'biz']) frame(name)?.addEventListener('load', () => noScrollBars(doc(name)));
const href = name => { try { return frame(name).contentWindow.location.href; } catch { return ''; } };

function address(name) {
  const lang_ = `lang=${lang}`;
  if (name === 'phone') return `../index.html?demo=1&room=${room}&${lang_}#home`; // with a room the app would open on My train
  if (name === 'board') return `../board.html?demo=1&room=${room}&${lang_}`;
  return `../business.html?demo=1&${lang_}`;
}

// Wait until `check` says yes, or give up after `ms` (shorter when the demo plays faster, unless
// `real`: the app's own pretend clock does not speed up). Returns whatever `check` last gave.
async function until(check, ms, my, real = false) {
  const end = Date.now() + (real ? ms : ms / Math.min(SPEED, 2));
  let got = check();
  while (!got && Date.now() < end && my === run) { await new Promise(done => setTimeout(done, 80)); got = check(); }
  return got;
}

const isReady = {
  phone: () => doc('phone')?.querySelector('#main .home .door'),
  board: () => doc('board')?.getElementById('place')?.textContent, // its name is drawn just before it starts listening
  biz: () => doc('biz')?.body?.dataset.ready === 'true',
};

// Open a frame fresh, and wait for it to be drawn.
async function load(name, my, again = false) {
  const to = new URL(address(name), location.href).href;
  if (again || frame(name).src !== to) frame(name).src = to; // already there or on its way: not again
  const mine = name === 'biz' ? `lang=${lang}` : `room=${room}`; // not the page that was there before
  await until(() => href(name).includes(mine) && isReady[name](), 10000, my, true);
  noScrollBars(doc(name));
}

// The pages in the frames scroll as they do on a real phone or tablet: with no scroll bar showing.
const BARE = '* { scrollbar-width: none !important; } *::-webkit-scrollbar { display: none !important; }';
function noScrollBars(page) {
  if (!page?.head || page.getElementById('demo-bare')) return;
  page.head.append(Object.assign(page.createElement('style'), { id: 'demo-bare', textContent: BARE }));
}

// Fresh frames with a new room, so the example day starts clean and two demos never mix.
async function reset(my) {
  // a reset cut short by a press keeps its room, so frames already on their way are not loaded twice
  if (applied !== Infinity || !room) room = Math.random().toString(36).slice(2, 10);
  values = {};
  applied = Infinity; // until the frames are loaded: a press in the meantime starts fresh again
  const bizOpen = frame('biz').src.includes(`lang=${lang}`);
  if (bizOpen) doc('biz')?.scrollingElement?.scrollTo(0, 0); // it keeps nothing, so it only goes back to the top
  if (!bizOpen) load('biz', my); // works out two weeks of visitors, which takes a moment; it is needed only near the end
  document.body.classList.add('reloading'); // the frames fade while they load, not a black phone
  await Promise.all([load('phone', my), load('board', my)]);
  document.body.classList.remove('reloading');
  if (my === run) applied = 0;
}

// ---------- one scene ----------

async function step(s, my, fast) {
  if (fast && s.look) return; // only there to be watched
  if (s.wait) { await pause(fast ? s.wait / 5 : s.wait); return; }
  const name = s.frame ?? 'phone';
  if (s.press) {
    const rule = SAFE[s.press];
    // after: wait for this too, so the button is not pressed while the screen is still being drawn
    await until(() => doc(name)?.querySelector(rule?.selector ?? 'none') && (!s.after || doc(name).querySelector(s.after)), 4000, my, true); // real: the app does not draw faster because the demo plays faster
    if (s.only && !doc(name)?.querySelector(s.only)) { log(`demo: "${s.press}" is not needed now, skipped`); return; }
    if (my === run && press(doc(name), s.press, { href: href(name), word, log }) && !fast) sound.play('tap');
    // took: what shows the press worked. If it does not come, the button was redrawn under us: press it again
    for (let tries = 0; s.took && tries < (s.retry ?? 0) && my === run; tries++) {
      if (await until(() => doc(name)?.querySelector(s.took), 2500, my, true)) return;
      log(`demo: "${s.press}" did not take, pressing it again`);
      if (my === run) press(doc(name), s.press, { href: href(name), word, log });
    }
    return;
  }
  if (s.until) {
    if (!await until(() => doc(name)?.querySelector(s.until), s.ms ?? 4000, my, true)) log(`demo: "${s.until}" never came, carrying on`);
    return;
  }
  if (s.show) {
    const target = await until(() => doc(name)?.querySelector(s.show), 2500, my);
    if (!target) { log(`demo: "${s.show}" was not found to show, skipped`); return; }
    const behavior = fast || still.matches ? 'instant' : 'smooth';
    scrollTo_(target, s.block ?? 'center', behavior);
    // a page that redraws itself can cut a smooth scroll short: if it did, jump the rest of the way
    if (behavior === 'smooth') await holdStill(target, my);
    // a quick press moved on, and the frame may already hold its next page: nothing left to scroll
    if (my !== run || !target.ownerDocument.defaultView) return;
    if (!inView(target)) scrollTo_(target, s.block ?? 'center', 'instant');
  }
  if (s.point) {
    const target = await until(() => doc(name)?.querySelector(s.point), 2500, my);
    if (!target) { log(`demo: "${s.point}" was not found to point at, skipped`); return; }
    await holdStill(target, my); // so the ring lands on it, not where a scroll was passing
    if (my === run) point(name, target);
  }
}

// Wait until something in a frame stops moving (a smooth scroll has ended), up to 2 seconds.
async function holdStill(target, my) {
  let top = NaN;
  await until(() => { const now = target.getBoundingClientRect().top; const same = now === top; top = now; return same; }, 2000, my, true);
}

// Is it all inside its frame's window?
const inView = target => {
  const { top, bottom } = target.getBoundingClientRect();
  return top >= 0 && bottom <= target.ownerDocument.defaultView.innerHeight;
};

// Scroll the box inside the frame that holds `target`, and nothing outside the frame.
// (scrollIntoView would scroll this page too.)
function scrollTo_(target, block, behavior) {
  const page = target.ownerDocument, view = page.defaultView;
  let box = target.parentElement;
  while (box && box !== page.body && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(view.getComputedStyle(box).overflowY))) box = box.parentElement;
  const scroller = box && box !== page.body ? box : page.scrollingElement;
  const top = scroller === page.scrollingElement ? 0 : scroller.getBoundingClientRect().top;
  const room_ = scroller === page.scrollingElement ? view.innerHeight : scroller.clientHeight;
  const rect = target.getBoundingClientRect();
  const shift = rect.top - top - (block === 'center' ? (room_ - rect.height) / 2 : 0);
  scroller.scrollTo({ top: scroller.scrollTop + shift, behavior });
}

// A ring of light around something on the business screen. The page there is scaled, so its
// sizes are multiplied by the same scale.
// It follows its target if the page in the frame still scrolls or moves after it is placed.
let ringed = null; // { name, target }: what the ring is around
const watched = new WeakSet(); // the frame windows we already follow

function point(name, target) {
  ringed = { name, target };
  place();
  $('spot').hidden = false;
  const view = target.ownerDocument.defaultView;
  if (!watched.has(view)) {
    watched.add(view);
    for (const type of ['scroll', 'resize']) view.addEventListener(type, () => { if (!$('spot').hidden) place(); }, { passive: true });
  }
}

function place() {
  const { name, target } = ringed ?? {};
  if (!target?.isConnected) return;
  const box = target.getBoundingClientRect(), scale = $('wall').clientWidth / frame(name).offsetWidth;
  Object.assign($('spot').style, { left: `${box.left * scale - 8}px`, top: `${box.top * scale - 8}px`, width: `${box.width * scale + 16}px`, height: `${box.height * scale + 16}px` });
}

async function steps(scene, my, fast) {
  for (const s of scene.steps) {
    if (my !== run) return false;
    await step(s, my, fast);
  }
  return my === run;
}

// Read the numbers the caption needs. Anything that cannot be read stays empty, and the caption
// falls back to its words without a number.
async function readAll(scene, my, fast = false) {
  await Promise.all(Object.entries(scene.read ?? {}).map(async ([key, r]) => {
    if (r.keep) return;
    if (r.when && !doc(r.frame)?.querySelector(r.when)) { values[key] = null; return; }
    const read = () => {
      const node = doc(r.frame)?.querySelector(r.selector);
      const value = node && readValue(r.from === 'value' ? node.value : node.textContent, r.kind);
      return value && !(r.settle && value === '0') ? value : null;
    };
    values[key] = r.settle ? await until(read, fast ? 600 : 3000, my) : read();
    if (!values[key]) log(`demo: could not read ${key}, so the caption leaves it out`);
  }));
}

// ---------- drawing ----------

// Only the lines that change are rewritten, and only they fade in, so a number arriving does not
// make the whole caption blink.
// `waiting`: the scene's numbers are not read yet, so only the kicker shows. The sentence appears once, with
// its numbers, and is never swapped for another while somebody reads it.
function drawCaption(waiting = false) {
  const words = captionText(CAPTIONS[SCENES[at].caption], lang, values);
  if (waiting && Object.values(SCENES[at].read ?? {}).some(r => !r.keep)) Object.assign(words, { main: '', sub: '' });
  for (const [id, text] of Object.entries(words)) {
    const line = $(id);
    if (line.textContent === text) continue;
    line.textContent = text;
    line.classList.remove('fresh');
    void line.offsetWidth; // so the fade starts again
    line.classList.add('fresh');
  }
  if (narrow()) fit(); // on a phone the frame below is sized to the room the caption leaves
  else fitCaption();
}

// A long caption (an Arabic one with its numbers, on a short laptop) gets smaller until it fits.
function fitCaption() {
  const box = $('caption');
  let size = 1;
  box.style.setProperty('--fit', '1');
  if (narrow()) return; // on a phone the page grows instead
  while (box.scrollHeight > box.clientHeight + 1 && size > 0.5) {
    size -= 0.05;
    box.style.setProperty('--fit', size.toFixed(2));
  }
}

function drawHonest() {
  $('honest-lists').replaceChildren(...['real', 'example'].map(kind => {
    const list = document.createElement('section');
    list.className = `honest-list ${kind}`;
    const title = document.createElement('h2');
    title.textContent = HONEST[kind].title[lang];
    const items = document.createElement('ul');
    items.append(...HONEST[kind].items[lang].map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      item.prepend(iconOf(kind === 'real' ? 'check' : 'wait'));
      return item;
    }));
    list.append(title, items);
    return list;
  }));
}

function iconOf(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#d-${name}`);
  svg.append(use);
  return svg;
}

function drawProgress() {
  const { part, whole } = progress(at, elapsed, SCENES[at].hold, SCENES.length);
  [...$('progress').children].forEach((seg, i) => seg.style.setProperty('--fill', i < at ? 1 : i === at ? part.toFixed(3) : 0));
  const value = String(Math.round(whole * 100));
  if ($('progress').getAttribute('aria-valuenow') !== value) $('progress').setAttribute('aria-valuenow', value); // not on every frame
}

function drawScene() {
  const scene = SCENES[at];
  Object.assign(document.body.dataset, { scene: scene.id, focus: scene.focus, side: scene.side });
  document.body.toggleAttribute('data-pip', Boolean(scene.pip));
  $('spot').hidden = true;
  $('honest').hidden = scene.focus !== 'close';
  $('side-label').textContent = ui(scene.side);
  fit();
  $('count').textContent = ui('scene').replace('{n}', at + 1).replace('{all}', SCENES.length);
  $('progress').setAttribute('aria-valuetext', $('count').textContent); // "Scene 8 of 14", not "57"
  drawProgress();
}

// Everything in the demo's own words, for the chosen language.
function drawWords() {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = ui('title');
  $('heading').textContent = ui('heading');
  $('byline').textContent = ui('byline');
  $('example').textContent = ui('example');
  $('phone-label').textContent = ui('phone');
  $('phone').title = ui('phoneFrame');
  $('board').title = ui('boardFrame');
  $('biz').title = ui('bizFrame');
  $('progress').setAttribute('aria-label', ui('progress'));
  $('controls').setAttribute('aria-label', ui('controls'));
  $('back').querySelector('span').textContent = ui('back');
  $('next').querySelector('span').textContent = ui('next');
  $('lang').textContent = ui('other');
  $('lang').lang = lang === 'en' ? 'ar' : 'en';
  $('lang').title = ui('otherName'); // its name is the word you see, for voice control
  $('keys').textContent = ui('keys');
  $('try').textContent = ui('tryIt');
  $('qr').alt = ui('qr');
  drawPlay();
  drawSound();
  drawHonest();
  drawScene();
  drawCaption();
}

// The sound button: its name stays "Sound"; whether it is on shows in its look, its icon and a word.
function drawSound(on = sound.audible()) {
  const button = $('sound');
  button.setAttribute('aria-pressed', String(on));
  button.querySelector('use').setAttribute('href', on ? '#d-sound' : '#d-mute');
  const [name, state] = button.querySelectorAll('span');
  name.textContent = ui('sound');
  state.textContent = ui(on ? 'soundOn' : 'soundOff');
}
sound.onChange(on => drawSound(on));

function drawPlay() {
  $('pause').querySelector('span').textContent = ui(playing ? 'pause' : 'play');
  $('pause').querySelector('use').setAttribute('href', playing ? '#d-pause' : '#d-play');
  document.body.classList.toggle('paused', !playing);
}

// ---------- moving between scenes ----------

// Go to scene k. A newer press stops this one wherever it is (`run` goes up), and starts from there.
async function goTo(k) {
  heading.to(k);
  const my = ++run;
  document.body.classList.remove('reloading'); // a load the last run left halfway never hides the frames for good
  setReady(false);
  // a breath of air as the scene changes, but not twenty in a row for twenty quick presses
  if (k !== at && performance.now() - whooshed > 600) { whooshed = performance.now(); sound.play('whoosh'); }
  // The counter, the progress and the caption move at once, and together. Until its numbers are
  // read off the screen, the caption says its words without them.
  at = k;
  elapsed = 0;
  drawScene();
  drawCaption(true);
  // the scenes in between happen quickly, so the frames are where scene k expects them
  const { reset: fresh, replay } = catchUp(applied, k);
  if (fresh || !room) await reset(my);
  for (const i of replay) {
    if (my !== run) return;
    if (await steps(SCENES[i], my, true)) applied = i + 1;
    await readAll(SCENES[i], my, true); // a later caption may use its numbers (keep: true)
  }
  if (my !== run) return;
  if (SCENES[k].fresh) { // e.g. the last card: the phone back on Home, faded while it loads
    document.body.classList.add('reloading');
    await new Promise((done) => setTimeout(done, 400)); // quick presses go past without loading it
    if (my !== run) return;
    await load(SCENES[k].fresh, my, true);
    document.body.classList.remove('reloading');
  }
  if (my !== run) return;
  if (await steps(SCENES[k], my, false)) applied = k + 1;
  if (my !== run) return;
  await readAll(SCENES[k], my);
  if (my !== run) return;
  drawCaption();
  setReady(true);
  if (SCENES[k].sound) sound.play(SCENES[k].sound); // the chime as it starts, the ding as the board climbs
}

// Ready: the scene's steps are done and its caption has its numbers. Only then does its time run.
// (data-ready lets a test wait for it.)
function setReady(on) {
  ready = on;
  document.body.dataset.ready = String(on);
}

const next = () => goTo(heading.next());
const back = () => goTo(heading.back());

function setPlaying(on) {
  playing = on;
  drawPlay();
}

// The clock of the demo: only runs while playing, and only moves on once a scene is ready.
function tick(time) {
  const gap = last ? Math.min(250, time - last) : 0;
  last = time;
  if (playing && ready) {
    elapsed += gap * SPEED;
    if (elapsed >= SCENES[at].hold) { setReady(false); next(); }
  }
  drawProgress();
  requestAnimationFrame(tick);
}

// One language for the whole demo. The phone and the board change without a reload, which would
// lose the example visit. The business page has no such message, so it opens again in the new language.
async function setLang(code) {
  lang = code;
  drawWords();
  // The scene starts again in the new language, from fresh frames: a redraw alone would close what the scene
  // opened (a menu, the cost), lose a basket, or leave the business page at its top.
  applied = Infinity;
  await goTo(at);
}

// ---------- keys and buttons ----------

function onKey(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const rtl = lang === 'ar';
  if (event.key === ' ' || event.key === 'Spacebar') {
    // Space presses a link as usual; on the buttons it pauses, as the hint says (not "Next" again after a click)
    if (event.target.closest?.('a')) return;
    event.preventDefault();
    setPlaying(!playing);
  }
  else if (event.key === 'ArrowRight') { event.preventDefault(); rtl ? back() : next(); }
  else if (event.key === 'ArrowLeft') { event.preventDefault(); rtl ? next() : back(); }
}

addEventListener('keydown', onKey);
// The frames are inert, but if one ever gets the keyboard, the keys still work.
for (const name of ['phone', 'board', 'biz']) {
  // A frame that failed to open shows the browser's own error page, which we may not touch.
  frame(name).addEventListener('load', () => {
    try { frame(name).contentWindow.addEventListener('keydown', onKey); }
    catch { log(`demo: the ${name} frame did not open, so only this page listens for keys`); }
  });
}
$('pause').addEventListener('click', () => setPlaying(!playing));
$('back').addEventListener('click', back);
$('next').addEventListener('click', next);
$('lang').addEventListener('click', () => setLang(lang === 'en' ? 'ar' : 'en'));
$('sound').addEventListener('click', () => sound.toggle());

// ---------- size ----------

// The phone is drawn at its real size and scaled to fit, as tall as the window allows. The tablet is as tall
// as the phone, and its column never changes width, so the story beside it never moves. The pages in
// the tablet are drawn at a tablet's width and scaled to it.
// On a phone only one device shows at a time (demo.css), under the caption, sized to fill the rest
// of the screen, so it starts above the fold. The buttons come after it.
const narrow = () => innerWidth < 900;
const px = n => `${Math.round(n)}px`;

function fit() {
  const slim = narrow(), scene = SCENES[at], style = document.body.style;
  if (slim) {
    // the height left under the caption, less the device's name and a margin
    const free = innerHeight - $('devices').offsetTop - 56;
    // never a thumbnail too small to read (at least 0.6, as far as the width allows): the page scrolls a little instead
    const wide = (innerWidth - 40) / PHONE.width;
    style.setProperty('--phone', Math.min(1.25, wide, Math.max(0.6, free / PHONE.height)).toFixed(4));
    style.setProperty('--th', px(Math.max(280, free - 20)));
    style.removeProperty('--tw');
  } else {
    const room = $('devices').clientHeight - LABEL;
    const big = Math.max(0.4, Math.min(1.3, room / PHONE.height));
    const tall = PHONE.height * big;
    const wide = Math.min(Math.round(tall * 0.68), innerWidth * 0.42);
    const small = big * 0.3; // small enough to leave the board's totals in sight
    const top = Math.max(0, (room - tall) / 2); // a very tall window: the devices sit in the middle
    const side = scene.focus === 'side';
    style.setProperty('--slot', px(wide));
    style.setProperty('--tw', px(wide));
    style.setProperty('--th', px(tall));
    style.setProperty('--ty', px(top));
    // the phone: big in the middle of its column, or small at the foot of the tablet's corner
    style.setProperty('--phone', (side ? small : big).toFixed(4));
    // in the scene where it sends, it stands out past the tablet's edge, into the page's margin, covering little
    const margin = parseFloat(getComputedStyle($('stage')).paddingInlineStart) - 8;
    style.setProperty('--px', px(side ? -Math.min(PHONE.width * small * 0.55, margin) : (wide - PHONE.width * big) / 2));
    // In the scene where it sends, it sits at the tablet's top corner, over the owner's status buttons, and leaves the
    // totals and the train list below in sight. (Its name above it is hidden there, but still takes its LABEL of room.)
    style.setProperty('--py', px(side ? top + 30 : top));
  }
  const wall = $('wall');
  if (wall.clientWidth) { // hidden on a phone while the phone shows: sized when it shows
    for (const name of ['board', 'biz']) {
      const width = slim ? SLIM : DRAWN, scale = wall.clientWidth / width;
      Object.assign(frame(name).style, { width: `${width}px`, height: `${Math.ceil(wall.clientHeight / scale)}px`, transform: `scale(${scale.toFixed(4)})` });
    }
  }
  fitCaption();
}

// ---------- start ----------

$('progress').append(...SCENES.map(() => document.createElement('span')));
drawWords();
fit();
addEventListener('resize', fit);
requestAnimationFrame(tick);
goTo(0);
