// A departure board: numbers on little flaps that flip over when they change.
import { el } from './dom.js';
import { clockText } from './time.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');

const pause = ms => new Promise(done => setTimeout(done, ms));
const HALF = 170; // milliseconds for half a flip

// One flap. It can hold a digit or a whole word: Arabic letters join up, so a word is never cut into letters.
export function flap() {
  const half = name => el('span', { class: `half ${name}` }, el('span'));
  const top = half('top'), bottom = half('bottom'), foldTop = half('top fold'), foldBottom = half('bottom fold');
  const node = el('span', { class: 'flap' }, top, bottom, foldTop, foldBottom);
  const write = (half, text) => { half.firstChild.textContent = text; };
  let shown = null, aim = null; // what it says now, and what it is turning towards

  function flip(text, ms = HALF) {
    if (text === shown) return;
    const old = shown;
    shown = text;
    write(top, text);
    if (old === null || still.matches || document.hidden) { [bottom, foldTop, foldBottom].forEach(x => write(x, text)); return; }
    // the old top half falls forward, then the new bottom half lands. (91 degrees, not 90: just past
    // the edge it disappears, where exactly on the edge it can leave a hairline on the screen.)
    write(bottom, old); write(foldTop, old); write(foldBottom, text);
    foldTop.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-91deg)' }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
    foldBottom.animate([{ transform: 'rotateX(91deg)' }, { transform: 'rotateX(0)' }], { duration: ms, delay: ms, easing: 'ease-out', fill: 'both' })
      .finished.then(() => { if (shown === text) write(bottom, text); }, () => {});
  }

  return {
    node,
    set(text) { aim = text; flip(text); },
    // Like a real station board: wait your turn, rattle past a few numbers, then land.
    async spin(text, wait = 0, turns = 0) {
      if (text === aim) return;
      aim = text;
      if (shown === null || still.matches || document.hidden) { flip(text); return; }
      await pause(wait);
      for (let i = turns; i > 0 && aim === text; i--) {
        flip(/^\d$/.test(text) ? String((Number(text) + 10 - i) % 10) : '', 45);
        await pause(95);
      }
      if (aim === text) flip(text, 100);
    },
  };
}

// A time like "15:55" on four flaps. null makes them blank.
export function timeFlaps() {
  const flaps = [flap(), flap(), flap(), flap()];
  const node = el('span', { class: 'flaps time-flaps', 'aria-hidden': 'true' },
    flaps[0].node, flaps[1].node, el('span', { class: 'colon' }, ':'), flaps[2].node, flaps[3].node);
  const digits = minutes => (minutes === null ? ['', '', '', ''] : [...clockText(minutes).replace(':', '')]);
  return {
    node,
    set(minutes) { digits(minutes).forEach((d, i) => flaps[i].set(d)); },
    spin(minutes) { digits(minutes).forEach((d, i) => flaps[i].spin(d, i * 70, d === '' ? 0 : 3 + i)); },
  };
}

// Four flaps with a colon in the middle: "1:42" hours and minutes, or "09:30" minutes and seconds.
export function board() {
  const flaps = [flap(), flap(), flap(), flap()];
  const units = [el('span', { class: 'unit' }), el('span', { class: 'unit' })];
  const node = el('div', { class: 'flaps', 'aria-hidden': 'true' },
    el('div', { class: 'pair' }, flaps[0].node, flaps[1].node, units[0]),
    el('span', { class: 'colon' }, ':'),
    el('div', { class: 'pair' }, flaps[2].node, flaps[3].node, units[1]));
  return {
    node,
    set(a, b, names) {
      [...String(Math.min(a, 99)).padStart(2, '0'), ...String(b).padStart(2, '0')].forEach((digit, i) => flaps[i].set(digit));
      units.forEach((u, i) => { if (u.textContent !== names[i]) u.textContent = names[i]; });
    },
  };
}
