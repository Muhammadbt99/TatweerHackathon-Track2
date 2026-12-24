// "Fill the train": a whole hall gets on one train. People scan the code, and every tap lights a window.
// The presenter sends the train off, the cafe learns how many cups to put out, and its one answer,
// "We're ready", reaches every phone. It is the same story as one visitor's tap, for everybody at once.
//
// js/stage.js talks to our server (api/rooms) and to the cafe's board; this file only draws and is told what
// happened. All of it is an example: the cafe is made up, and these taps are never counted.
import { el, icon, svgEl as s } from './dom.js';
import { t, peopleText, language } from './words.js';
import { clockText } from './time.js';
import { dune, palm } from './scene.js';
import { flap } from './flaps.js';
import { qrSvg } from './qr.js';

const COACHES = 6, WINDOWS = 12; // a window for each person, until the train is full
const SEATS = COACHES * WINDOWS;
const MOST_CUPS = 60;            // as many cups as fit on the counter; the number always says how many there are
const LEAVING = 2600;            // milliseconds for the train to pull out

const still = matchMedia('(prefers-reduced-motion: reduce)');
const time = minutes => `\u2066${clockText(minutes)}\u2069`;

// `does`: what the buttons do → { go, ready, again, fresh, board, close }. `sound`: js/sound.js
export function makeHall(box, does, sound) {
  let step = 'boarding', lost = false, visits = [], train = null, href = '', leaving = 0, stopped = false;
  const digits = [flap(), flap(), flap()];
  const number = el('span', { class: 'flaps hall-number', 'aria-hidden': 'true' }, digits.map(d => d.node));
  const windows = Array.from({ length: SEATS }, () => el('i'));
  const coaches = Array.from({ length: COACHES }, (_, c) => el('span', { class: 'coach' }, windows.slice(c * WINDOWS, (c + 1) * WINDOWS)));
  const engine = el('div', { class: 'hall-train' }, ...coaches, el('span', { class: 'coach nose' }));
  const cups = el('div', { class: 'hall-cups' });
  const view = el('div', { class: 'hall-view', 'aria-hidden': 'true' },
    s('svg', { viewBox: '0 0 1600 300', preserveAspectRatio: 'xMidYMax slice' },
      dune(-200, 1100, 70, 300, 'far'), dune(620, 1300, 40, 300, 'far'), dune(-300, 900, 150, 300, 'near'), dune(480, 1000, 170, 300, 'near'), dune(1150, 800, 140, 300, 'near'),
      palm(210, 262, 0.8), palm(1330, 258, 0.95, -1), palm(1420, 266, 0.7)),
    el('div', { class: 'hall-rail' }), engine, el('div', { class: 'hall-counter' }, cups));
  const code = el('div', { class: 'hall-code' }), main = el('div', { class: 'hall-main' }), foot = el('div', { class: 'hall-foot' });
  box.append(view, el('div', { class: 'hall-top' }, el('div', { class: 'hall-ticket' }, code), main), foot);

  const people = () => visits.reduce((sum, v) => sum + v.people, 0);
  const trainIn = () => visits[0]?.trainIn ?? train;
  const button = (words, action, cls = '', more = {}) => el('button', { class: `hall-button ${cls}`, type: 'button', onclick: action, ...more }, words);

  function setNumber(n) {
    const text = String(Math.min(n, 999));
    // no empty flaps in front: 7, 37, 137
    digits.forEach((d, i) => { const at = i - (3 - text.length); d.node.hidden = at < 0; if (at >= 0) d.spin(text[at], at * 90, step === 'boarding' ? 0 : 5); });
  }

  // One cup for each person. Only the missing ones are added, so the ones that stand there keep still.
  function setCups(n) {
    const want = Math.min(n, MOST_CUPS);
    // a few cups stand big, a whole hall's cups get smaller so they all fit on the counter
    cups.style.setProperty('--cup', `${Math.max(2.6, Math.min(8, 78 / Math.max(want, 1)))}vw`);
    while (cups.children.length > want) cups.lastChild.remove();
    while (cups.children.length < want) {
      const cup = s('svg', { viewBox: '0 0 40 46', class: 'cup' }, s('path', { class: 'steam', d: 'M14 9c-3-3 3-4 0-8M25 9c-3-3 3-4 0-8' }),
        s('path', { class: 'china', d: 'M5 14h30c0 15-6 27-15 29C11 41 5 29 5 14Z' }), s('ellipse', { class: 'coffee', cx: 20, cy: 14, rx: 15, ry: 3.6 }), s('path', { class: 'gilt', d: 'M7.500 24h25' }));
      cup.style.setProperty('--i', cups.children.length);
      cups.append(cup);
    }
  }

  // The words and buttons for this step. Numbers change on their own (count), so a tap never moves the page.
  function draw() {
    if (!href) return;
    box.dataset.step = step;
    const at = trainIn();
    code.replaceChildren(qrSvg(href, t('audience.code', { link: href })), el('p', {}, t('hall.scan')));
    const small = el('p', { class: 'hall-small' }), count = el('p', { class: 'hall-count' }, number, el('span', { class: 'sr', role: 'status' }), el('strong', {}));
    main.replaceChildren(
      el('h2', { id: 'hall-title' }, step === 'boarding' ? t('hall.title', { time: at === null ? '' : time(at) }) : step === 'left' ? t('hall.knows') : t('hall.answered')),
      count, small,
      el('div', { class: 'hall-do' },
        step === 'boarding' && button([icon('train'), t('hall.go')], () => does.go(), 'main', { id: 'hall-go' }),
        step === 'left' && button([icon('check'), t('owner.ready')], () => does.ready(), 'main', { id: 'hall-ready' })));
    foot.replaceChildren(el('p', {}, t('hall.note')),
      ...(step === 'boarding' ? [] : [button(t('hall.board'), () => does.board(), 'quiet')]),
      button(t('stage.again'), () => does.again(), 'quiet'), button(t('hall.fresh'), () => does.fresh(), 'quiet'), button(t('close'), () => does.close(), 'quiet'));
    tally();
  }

  function tally() {
    if (!href) return;
    const n = people(), at = trainIn();
    setNumber(n);
    main.querySelector('.hall-count .sr').textContent = peopleText(n);
    main.querySelector('.hall-count strong').textContent = step === 'boarding' ? t('hall.on') : t('hall.off', { time: at === null ? '' : time(at) });
    main.querySelector('.hall-small').textContent = lost ? t('hall.lost') : step === 'boarding' ? (n ? '' : t('hall.first')) : step === 'left' ? t('hall.around', { time: time(middle()) }) : t('hall.look');
    const go = box.querySelector('#hall-go');
    if (go) go.disabled = !n;
    windows.forEach((w, i) => w.classList.toggle('lit', i < n));
    setCups(step === 'boarding' ? 0 : n);
  }
  // when most of them will be there: they all sit on one train, so it is one time, give or take a tap
  const middle = () => visits.map(v => v.expected).sort((a, b) => a - b)[Math.floor(visits.length / 2)] ?? 0;

  return {
    // a link for the code, and the train everybody gets on
    open(link, minutes) {
      href = link;
      train = minutes;
      draw();
      if (!box.open) box.showModal();
      box.querySelector('#hall-go, #hall-ready, .hall-foot button')?.focus();
    },
    get isOpen() { return box.open; },
    get step() { return step; },
    get on() { return visits; },
    people, trainIn,
    // our server does not answer: say so, and take it back when it does
    trouble(on) { if (on !== lost) { lost = on; tally(); } },
    // everybody who is on the train now
    seats(list) {
      const more = list.length > visits.length;
      visits = list;
      tally();
      if (more && box.open) sound.play(step === 'boarding' ? 'tap' : 'ding');
    },
    // The train pulls out; then the cafe knows. Resolves when it has gone.
    async go() {
      if (leaving) return leaving;
      stopped = false;
      sound.play('whoosh');
      box.classList.add('leaving');
      const way = document.documentElement.dir === 'rtl' ? -1 : 1;
      leaving = still.matches ? Promise.resolve()
        : engine.animate([{ transform: 'none' }, { transform: `translateX(${way * 115}vw)` }], { duration: LEAVING, easing: 'cubic-bezier(.5, 0, .85, .5)', fill: 'forwards' }).finished.catch(() => {});
      await leaving;
      leaving = 0;
      box.classList.remove('leaving');
      if (stopped) return;
      if (step === 'boarding') this.to('left');
      sound.play('ding');
    },
    to(next) {
      if (next === 'boarding') { stopped = true; visits = []; engine.getAnimations().forEach(a => a.cancel()); tally(); }
      if (next === step) return;
      step = next;
      if (next === 'boarding') { visits = []; engine.getAnimations().forEach(a => a.cancel()); }
      if (next === 'ready') sound.play('success');
      draw();
      if (box.open) box.querySelector('#hall-go, #hall-ready, .hall-foot button')?.focus();
    },
    words(link) { if (link) href = link; draw(); },
  };
}
