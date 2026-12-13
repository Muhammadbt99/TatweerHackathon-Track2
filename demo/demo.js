// The self-playing demo: the real app in a phone, the real cafe screen and gap map beside it,
// with big captions. It plays the scenes in scenes.js, then starts again with fresh example data.
//
// The frames are the app's own pages with ?demo=1: a pretend clock, nothing saved on this device,
// and "I'm coming" travels over a BroadcastChannel to the board in the next frame, never to a server.
// The page can press only the buttons on the SAFE list in runner.js.
import { SCENES } from './scenes.js';
import { CAPTIONS, HONEST, UI } from './captions.js';
import { SAFE, press, readValue, captionText, nextScene, backScene, progress } from './runner.js';
import { t as appWord } from '../js/words.js';

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SPEED = Math.min(20, Math.max(0.25, Number(params.get('speed')) || 1)); // ?speed=4 for tests
const still = matchMedia('(prefers-reduced-motion: reduce)');
const PHONE = { width: 414, height: 868 }; // 390 × 844 and its edge
const WIDE = { board: 1280, gaps: 1100 }; // the width each business page is drawn at, before it is scaled
const log = text => console.info(text);

let lang = ['en', 'ar'].includes(params.get('lang')) ? params.get('lang') : navigator.language?.startsWith('ar') ? 'ar' : 'en';
let at = 0;           // the scene on screen
let applied = 0;      // how many scenes have fully happened in the frames since they were loaded
let run = 0;          // goes up on every jump, so an old scene stops halfway
let playing = true, ready = false, elapsed = 0, last = 0;
let values = {};      // numbers read off the screen in this round
let room = '';

const ui = key => UI[lang][key] ?? UI.en[key];
const word = key => [appWord(key, {}, 'en'), appWord(key, {}, 'ar')]; // a label may still be in the other language for a moment
const pause = ms => new Promise(done => setTimeout(done, ms / SPEED));

// ---------- the frames ----------

const frame = name => $(name);
const doc = name => { try { return frame(name).contentDocument; } catch { return null; } };
const href = name => { try { return frame(name).contentWindow.location.href; } catch { return ''; } };

function address(name) {
  const lang_ = `lang=${lang}`;
  if (name === 'phone') return `../index.html?demo=1&room=${room}&${lang_}#home`; // with a room the app would open on My train
  if (name === 'board') return `../board.html?demo=1&room=${room}&${lang_}`;
  return `../gaps.html?demo=1&${lang_}`;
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
  gaps: () => doc('gaps')?.body?.dataset.ready === 'true',
};

// Open a frame fresh, and wait for it to be drawn.
async function load(name, my) {
  frame(name).src = address(name);
  const mine = name === 'gaps' ? `lang=${lang}` : `room=${room}`; // not the page that was there before
  await until(() => href(name).includes(mine) && isReady[name](), 10000, my);
}

// Fresh frames with a new room, so the example day starts clean and two demos never mix.
async function reset(my) {
  room = Math.random().toString(36).slice(2, 10);
  values = {};
  applied = 0;
  const gapsOpen = frame('gaps').src.includes(`lang=${lang}`);
  if (gapsOpen) doc('gaps')?.scrollingElement?.scrollTo(0, 0); // it keeps nothing, so it only goes back to the top
  if (!gapsOpen) load('gaps', my); // works out the whole gap map, which takes a moment; it is needed only near the end
  await Promise.all([load('phone', my), load('board', my)]);
}

// ---------- one scene ----------

async function step(s, my, fast) {
  if (fast && s.look) return; // only there to be watched
  if (s.wait) { await pause(fast ? s.wait / 5 : s.wait); return; }
  const name = s.frame ?? 'phone';
  if (s.press) {
    const rule = SAFE[s.press];
    await until(() => doc(name)?.querySelector(rule?.selector ?? 'none'), 4000, my);
    if (s.only && !doc(name)?.querySelector(s.only)) { log(`demo: "${s.press}" is not needed now, skipped`); return; }
    if (my === run) press(doc(name), s.press, { href: href(name), word, log });
    return;
  }
  if (s.until) {
    if (!await until(() => doc(name)?.querySelector(s.until), s.ms ?? 4000, my, true)) log(`demo: "${s.until}" never came, carrying on`);
    return;
  }
  if (s.show) {
    const target = await until(() => doc(name)?.querySelector(s.show), 2500, my);
    if (!target) { log(`demo: "${s.show}" was not found to show, skipped`); return; }
    scrollTo_(target, s.block ?? 'center', fast || still.matches ? 'instant' : 'smooth');
  }
  if (s.point) {
    const target = await until(() => doc(name)?.querySelector(s.point), 2500, my);
    if (!target) { log(`demo: "${s.point}" was not found to point at, skipped`); return; }
    point(name, target);
  }
}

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
function point(name, target) {
  const box = target.getBoundingClientRect(), scale = $('wall').clientWidth / WIDE[name];
  Object.assign($('spot').style, { left: `${box.left * scale - 8}px`, top: `${box.top * scale - 8}px`, width: `${box.width * scale + 16}px`, height: `${box.height * scale + 16}px` });
  $('spot').hidden = false;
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
async function readAll(scene, my) {
  await Promise.all(Object.entries(scene.read ?? {}).map(async ([key, r]) => {
    if (r.keep) return;
    if (r.when && !doc(r.frame)?.querySelector(r.when)) { values[key] = null; return; }
    const read = () => {
      const node = doc(r.frame)?.querySelector(r.selector);
      const value = node && readValue(r.from === 'value' ? node.value : node.textContent, r.kind);
      return value && !(r.settle && value === '0') ? value : null;
    };
    values[key] = r.settle ? await until(read, 3000, my) : read();
    if (!values[key]) log(`demo: could not read ${key}, so the caption leaves it out`);
  }));
}

// ---------- drawing ----------

function drawCaption() {
  const scene = SCENES[at];
  const { kicker, main, sub } = captionText(CAPTIONS[scene.caption], lang, values);
  $('kicker').textContent = kicker;
  $('main').textContent = main;
  $('sub').textContent = sub;
  $('caption').classList.remove('changing');
}

function drawHonest() {
  $('honest-lists').replaceChildren(...['real', 'notYet'].map(kind => {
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
  $('progress').setAttribute('aria-valuenow', String(Math.round(whole * 100)));
}

function drawScene() {
  const scene = SCENES[at];
  Object.assign(document.body.dataset, { scene: scene.id, focus: scene.focus, side: scene.side });
  $('spot').hidden = true;
  $('honest').hidden = scene.focus !== 'close';
  $('side-label').textContent = ui(scene.focus === 'close' ? 'tryIt' : scene.side);
  $('count').textContent = ui('scene').replace('{n}', at + 1).replace('{all}', SCENES.length);
  drawProgress();
}

// Everything in the demo's own words, for the chosen language.
function drawWords() {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = ui('title');
  $('heading').textContent = ui('heading');
  $('example').textContent = ui('example');
  $('phone-label').textContent = ui('phone');
  $('phone').title = ui('phoneFrame');
  $('board').title = ui('boardFrame');
  $('gaps').title = ui('gapsFrame');
  $('progress').setAttribute('aria-label', ui('progress'));
  $('controls').setAttribute('aria-label', ui('controls'));
  $('back').querySelector('span').textContent = ui('back');
  $('next').querySelector('span').textContent = ui('next');
  $('lang').textContent = ui('other');
  $('lang').lang = lang === 'en' ? 'ar' : 'en';
  $('lang').title = ui('otherName'); // its name is the word you see, for voice control
  $('keys').textContent = ui('keys');
  $('try').textContent = $('mini-try').textContent = ui('tryIt');
  $('qr-big').alt = ui('qr');
  $('mini-qr').querySelector('img').alt = ui('app');
  drawPlay();
  drawHonest();
  drawScene();
  drawCaption();
}

function drawPlay() {
  $('pause').querySelector('span').textContent = ui(playing ? 'pause' : 'play');
  $('pause').querySelector('use').setAttribute('href', playing ? '#d-pause' : '#d-play');
  $('pause').setAttribute('aria-pressed', String(!playing));
  document.body.classList.toggle('paused', !playing);
}

// ---------- moving between scenes ----------

async function goTo(k) {
  const my = ++run;
  ready = false;
  if (applied > k || !room) await reset(my);
  // the scenes in between happen quickly, so the frames are where scene k expects them
  for (let i = applied; i < k && my === run; i++) {
    if (await steps(SCENES[i], my, true)) applied = i + 1;
  }
  if (my !== run) return;
  at = k;
  elapsed = 0;
  $('caption').classList.add('changing');
  drawScene();
  if (SCENES[k].early) drawCaption(); // its steps take a while: say what is happening first
  if (await steps(SCENES[k], my, false)) applied = k + 1;
  if (my !== run) return;
  await readAll(SCENES[k], my);
  if (my !== run) return;
  drawCaption();
  ready = true;
}

const next = () => goTo(nextScene(at, SCENES.length));
const back = () => goTo(backScene(at, SCENES.length));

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
    if (elapsed >= SCENES[at].hold) { ready = false; next(); }
  }
  drawProgress();
  requestAnimationFrame(tick);
}

// One language for the whole demo. The phone and the board change without a reload, which would
// lose the example visit. The gap map has no such message, so it opens again in the new language.
async function setLang(code) {
  lang = code;
  drawWords();
  for (const name of ['phone', 'board']) frame(name).contentWindow?.postMessage({ type: 'lang', lang }, '*');
  const my = run;
  load('gaps', my);
  await pause(400);
  await readAll(SCENES[at], my);
  if (my === run) drawCaption();
}

// ---------- keys and buttons ----------

function onKey(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const rtl = lang === 'ar';
  if (event.key === ' ' || event.key === 'Spacebar') {
    if (event.target.closest?.('button, a')) return; // Space presses the focused button, as usual
    event.preventDefault();
    setPlaying(!playing);
  }
  else if (event.key === 'ArrowRight') { event.preventDefault(); rtl ? back() : next(); }
  else if (event.key === 'ArrowLeft') { event.preventDefault(); rtl ? next() : back(); }
}

addEventListener('keydown', onKey);
// The frames are inert, but if one ever gets the keyboard, the keys still work.
for (const name of ['phone', 'board', 'gaps']) {
  frame(name).addEventListener('load', () => frame(name).contentWindow?.addEventListener('keydown', onKey));
}
$('pause').addEventListener('click', () => setPlaying(!playing));
$('back').addEventListener('click', back);
$('next').addEventListener('click', next);
$('lang').addEventListener('click', () => setLang(lang === 'en' ? 'ar' : 'en'));

// ---------- size ----------

// The phone is drawn at its real size and scaled to fit; the business pages are drawn at a desk
// width and scaled to the frame, so they look the same on a laptop and on a big TV.
function fit() {
  const narrow = innerWidth < 900;
  const room_ = narrow ? Math.min(innerWidth - 40, 440) / PHONE.width
    : (innerHeight - $('top').offsetHeight - $('band').offsetHeight - 70) / PHONE.height;
  const phone = Math.max(0.3, Math.min(1.25, narrow ? Math.min(room_, innerHeight * 0.78 / PHONE.height) : room_));
  document.body.style.setProperty('--phone', phone.toFixed(4));
  const wall = $('wall');
  if (narrow) wall.style.height = `${Math.round(wall.clientWidth * 0.72)}px`; else wall.style.height = '';
  for (const name of ['board', 'gaps']) {
    const scale = wall.clientWidth / WIDE[name];
    Object.assign(frame(name).style, { width: `${WIDE[name]}px`, height: `${Math.ceil(wall.clientHeight / scale)}px`, transform: `scale(${scale.toFixed(4)})` });
  }
}

// ---------- start ----------

$('progress').append(...SCENES.map(() => document.createElement('span')));
drawWords();
fit();
addEventListener('resize', fit);
requestAnimationFrame(tick);
goTo(0);
