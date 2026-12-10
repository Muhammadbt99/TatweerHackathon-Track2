// A departure board: numbers on little flaps that flip over when they change.
import { el } from './dom.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');

function flap() {
  const half = name => el('span', { class: `half ${name}` }, el('span'));
  const top = half('top'), bottom = half('bottom'), foldTop = half('top fold'), foldBottom = half('bottom fold');
  const node = el('span', { class: 'flap' }, top, bottom, foldTop, foldBottom);
  const write = (half, text) => { half.firstChild.textContent = text; };
  let shown = null;

  return {
    node,
    set(text) {
      if (text === shown) return;
      const old = shown;
      shown = text;
      write(top, text);
      if (old === null || still.matches || document.hidden) { [bottom, foldTop, foldBottom].forEach(x => write(x, text)); return; }
      // the old top half falls forward, then the new bottom half lands
      write(bottom, old); write(foldTop, old); write(foldBottom, text);
      foldTop.animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-90deg)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
      foldBottom.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], { duration: 170, delay: 170, easing: 'ease-out', fill: 'both' })
        .finished.then(() => { if (shown === text) write(bottom, text); }, () => {});
    },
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
      [...String(a).padStart(2, '0'), ...String(b).padStart(2, '0')].forEach((digit, i) => flaps[i].set(digit));
      units.forEach((u, i) => { if (u.textContent !== names[i]) u.textContent = names[i]; });
    },
  };
}
