// The view from the train window, drawn by hand in code: sky, sun, dunes, trees, a fort.
// Each strip of land is one picture drawn twice side by side. Sliding it left by half
// its width and starting again looks like an endless journey, and costs the phone very little.

import { svgEl as s } from './dom.js';

const TILE = 1600; // how wide each strip is before it repeats

// --- the shapes ---

// A dune: a soft sunny slope, a sharp crest, and a shaded side with an S-shaped ridge.
export function dune(x, w, top, base, colour) {
  const h = base - top, px = x + w * 0.58, f = n => n.toFixed(1);
  const fall = `C${f(px + w * .07)} ${f(top + h * .26)} ${f(px + w * .18)} ${f(top + h * .74)} ${f(x + w)} ${base}`;
  return [
    s('path', { class: colour, d: `M${x} ${base}C${f(x + w * .26)} ${f(base - h * .04)} ${f(x + w * .4)} ${f(top + h * .08)} ${f(px)} ${top}${fall}Z` }),
    s('path', { class: 'shade', d: `M${f(px)} ${top}${fall}L${f(px - w * .1)} ${base}C${f(px - w * .16)} ${f(top + h * .78)} ${f(px + w * .13)} ${f(top + h * .58)} ${f(px + w * .035)} ${f(top + h * .3)}C${f(px + w * .01)} ${f(top + h * .2)} ${f(px)} ${f(top + h * .08)} ${f(px)} ${top}Z` }),
  ];
}

// The height of a dune's sunny slope at some x, so a tree can stand exactly on the sand.
function ground([x, w, top, base], at) {
  const h = base - top, c = (a, b, cc, d, t) => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * cc * t * t * (1 - t) + d * t ** 3;
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const t = (lo + hi) / 2;
    if (c(x, x + w * .26, x + w * .4, x + w * .58, t) < at) lo = t; else hi = t;
  }
  return c(base, base - h * .04, top + h * .08, top, lo) + 4;
}

// One palm leaf: smooth on top, feathery underneath.
function leaf() {
  const top = [], under = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, x = 104 * t, y = -46 * Math.sin(Math.PI * t * .8) + 40 * t * t;
    top.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
    if (i) under.unshift(`${(x - 3).toFixed(1)} ${(y + (i % 2 ? 22 : 6) * (1.1 - t)).toFixed(1)}`);
  }
  return `M${top.join('L')}L${under.join('L')}Z`;
}
const LEAF = leaf();

export function palm(x, y, size, flip = 1) {
  const leaves = [[-62, 1], [-30, 1], [2, .95], [34, .8], [-62, -1], [-30, -1], [2, -.95], [34, -.8], [-88, .8]]
    .map(([turn, way]) => s('path', { d: LEAF, transform: `scale(${way} ${Math.abs(way)}) rotate(${turn})` }));
  return s('g', { class: 'tree', transform: `translate(${x} ${y}) scale(${size * flip} ${size})` },
    s('path', { d: 'M-10 4C-6-60 0-120 13-176L25-174C14-118 10-58 11 4Z' }),
    s('g', { transform: 'translate(19 -176)' }, leaves,
      s('path', { class: 'dates', d: 'M-16 4c-8 10-10 24-4 32 8-4 12-20 10-32ZM12 6c8 8 12 22 6 30-8-4-12-18-10-30Z' })));
}

function ghaf(x, y, size, flip = 1) {
  return s('g', { class: 'tree', transform: `translate(${x} ${y}) scale(${size * flip} ${size})` },
    s('path', { d: 'M-8 3C-4-30-16-50-40-74L-28-80C-10-64 0-52 4-38 10-54 24-64 42-74L50-66C28-50 16-30 14 3Z' }),
    s('path', { d: 'M-132-66C-146-92-124-112-104-110-100-138-66-150-44-138-28-168 22-172 40-146 66-160 104-146 106-120 134-118 152-92 138-68 130-44 116-58 112-74 100-52 84-58 78-76 64-58 44-62 34-78 14-64-10-66-22-80-34-60-58-60-66-78-76-54-96-60-100-74-108-52-124-50-132-66Z' }),
    s('path', { class: 'leaflight', d: 'M-108-96C-100-122-72-136-46-124-26-152 18-154 34-130 62-144 92-134 98-112 74-124 52-112 30-118 8-108-18-116-40-108-62-116-90-110-108-96Z' }));
}

const teeth = (x, y, count, w = 9, up = 10) => `M${x} ${y}` + Array.from({ length: count }, () => `v-${up}h${w}v${up}h${w * .7}`).join('') + 'v6H' + x + 'Z';

function fort(x, y, size) {
  return s('g', { transform: `translate(${x} ${y}) scale(${size})` },
    s('path', { class: 'fort', d: 'M-150 6V-70H120V6Z' }),
    s('path', { class: 'fort', d: teeth(-150, -69, 17) }),
    s('path', { class: 'fort', d: 'M-196 6-188-112H-132L-124 6Z' }),
    s('path', { class: 'fort', d: teeth(-190, -110, 4) }),
    s('path', { class: 'fort', d: 'M84 6 96-156H166L178 6Z' }),
    s('path', { class: 'fort', d: teeth(94, -154, 5) }),
    s('path', { class: 'shade', d: 'M140 6 138-156H166L178 6ZM-146 6-148-112H-132L-124 6ZM-118-70H84V-60H-118Z' }),
    s('path', { class: 'fortdark', d: 'M-40 6V-30C-40-52-4-52-4-30V6ZM122-124h10v18h-10ZM-164-88h8v14h-8ZM40-46h8v12h-8ZM-96-46h8v12h-8Z' }));
}

const scrub = (x, y, size) => s('path', { class: 'tree', transform: `translate(${x} ${y}) scale(${size})`,
  d: 'M-60 6C-64-14-46-20-38-12-34-34-12-32-8-16 0-40 26-34 26-14 40-26 60-14 56 6Z' });

function poles(h) {
  const out = [];
  for (let x = 120; x < TILE; x += TILE / 3) {
    out.push(s('path', { class: 'pole', d: `M${x} ${h}V20M${x - 34} 44H${x + 34}M${x - 26} 76H${x + 26}` }));
    for (const [dx, y] of [[-34, 40], [34, 40]]) {
      out.push(s('path', { class: 'wire', d: `M${x + dx} ${y}q${TILE / 6} 54 ${TILE / 3} 0` }));
    }
  }
  return out;
}

// --- the strips of land, far to near: [height, seconds to pass, shapes] ---

const STRIPS = [
  [400, 150, h => [dune(-150, 760, 90, h, 'd1'), dune(820, 900, 50, h, 'd1'), dune(420, 620, 150, h, 'd1')].flat()],
  [340, 84, h => {
    const left = [-420, 800, 190, h], right = [640, 980, 150, h];
    return [dune(60, 900, 170, h, 'd2'), fort(395, 246, .78), palm(250, 232, .4), palm(512, 206, .44), palm(545, 208, .36, -1),
      dune(...right, 'd2'), palm(960, ground(right, 960), .42), palm(1000, ground(right, 1000), .34, -1), dune(...left, 'd2')].flat();
  }],
  [330, 48, h => {
    const a = [900, 1000, 150, h], b = [-80, 1150, 200, h];
    return [ghaf(1290, ground(a, 1290), .7), dune(...a, 'd3'), ghaf(330, ground(b, 330), .86, -1), ghaf(480, ground(b, 480), .5), dune(...b, 'd3')].flat();
  }],
  [430, 27, h => {
    const a = [620, 1250, 320, h], b = [-320, 1180, 345, h];
    const on = (dune, x) => ground(dune, x);
    return [palm(950, on(a, 950), 1.2), palm(1080, on(a, 1080), .92, -1), palm(1160, on(a, 1160), 1.05), scrub(850, on(a, 850), .9), dune(...a, 'd4'),
      palm(150, on(b, 150), .9, -1), scrub(270, on(b, 270), .7), dune(...b, 'd4')].flat();
  }],
  [420, 11, h => poles(h)],
];

function strip([height, seconds, shapes]) {
  const id = `strip-${height}-${seconds}`;
  const picture = s('g', { id }, shapes(height));
  const copies = [-TILE, TILE].map(x => s('use', { href: `#${id}`, x }));
  const svg = s('svg', { viewBox: `0 0 ${TILE * 2} ${height}`, preserveAspectRatio: 'xMinYMax slice' }, picture, copies,
    [2, 3, 4].map(n => s('use', { href: `#${id}`, x: TILE * n })));
  const div = document.createElement('div');
  div.className = 'strip';
  div.style.height = `${height / 8}%`; // the whole view is 800 units tall
  svg.style.aspectRatio = `${TILE * 2} / ${height}`;
  svg.style.animationDuration = `${seconds}s`;
  div.append(svg);
  return div;
}

// --- colours through the day ---

// hour, sky top, sky middle, sky low, sun, four dune colours far to near, trees, fort
const LIGHT = [
  [0, '#0a1230', '#1a2858', '#43477c', '#f6ecd2', '#4a4d82', '#3a3e70', '#2a2f5b', '#1b2146', '#10173a', '#5b5a92'],
  [5.2, '#111b40', '#2c376c', '#6d5a86', '#f6ecd2', '#5d5488', '#4a4474', '#36345f', '#252649', '#171c3d', '#6f6496'],
  [6.8, '#2a3670', '#cf7c6c', '#fbd293', '#ffe9b0', '#dc9c7c', '#c67d5c', '#a35a44', '#743a35', '#2f2b3c', '#b9745c'],
  [9, '#17587c', '#4d92a6', '#f6e2b2', '#fff6d6', '#efca8e', '#e0a866', '#c97c45', '#9c4e2d', '#23503e', '#cb965e'],
  [12.5, '#165c86', '#468caa', '#f4e8c4', '#fffbe6', '#f0d29c', '#e4b36f', '#d08b4e', '#a85a33', '#245640', '#d09c62'],
  [15.4, '#1b4f78', '#5b929b', '#fbd594', '#fff3c0', '#ebbb7a', '#da9552', '#bf6b3a', '#8f4326', '#234638', '#cb9059'],
  [17.2, '#2c2f68', '#c65f45', '#f9b552', '#ffe08c', '#dc8950', '#bb603d', '#90402f', '#5c282a', '#241d35', '#a5553d'],
  [18.5, '#171f4c', '#5d4580', '#dd866c', '#ffd9a0', '#8d5c7a', '#6c4669', '#4d3357', '#322444', '#161534', '#8f6384'],
  [20, '#0a1230', '#1a2858', '#43477c', '#f6ecd2', '#4a4d82', '#3a3e70', '#2a2f5b', '#1b2146', '#10173a', '#5b5a92'],
  [24, '#0a1230', '#1a2858', '#43477c', '#f6ecd2', '#4a4d82', '#3a3e70', '#2a2f5b', '#1b2146', '#10173a', '#5b5a92'],
];
const NAMES = ['--sky1', '--sky2', '--sky3', '--sun', '--d1', '--d2', '--d3', '--d4', '--tree', '--fort'];

function mix(a, b, t) {
  const part = i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t);
  return `rgb(${part(1)} ${part(3)} ${part(5)})`;
}

function paint(root, hour) {
  const i = Math.max(1, LIGHT.findIndex(row => row[0] >= hour));
  const a = LIGHT[i - 1], b = LIGHT[i], t = (hour - a[0]) / (b[0] - a[0]);
  NAMES.forEach((name, n) => root.style.setProperty(name, mix(a[n + 1], b[n + 1], t)));

  // The sun rises at 6:30 on one side and sets at 18:00 on the other. After that it is the moon.
  const isDay = hour > 6.2 && hour < 18.4;
  const along = isDay ? (hour - 6.2) / 12.2 : ((hour + 24 - 18.4) % 24) / 11.8;
  root.style.setProperty('--sun-x', (14 + along * 72).toFixed(2));
  root.style.setProperty('--sun-y', (73 - Math.sin(Math.PI * along) * 20).toFixed(2));
  root.classList.toggle('night', !isDay);
}

// --- public ---

let shown = 16.9, timer = 0; // before you type anything: golden hour

export function buildScene(root) {
  const stars = s('svg', { class: 'stars', viewBox: '0 0 400 200', preserveAspectRatio: 'xMidYMin slice' },
    Array.from({ length: 46 }, (_, i) => s('circle', {
      cx: (i * 149.3) % 400, cy: (i * 61.7) % 190, r: i % 7 === 0 ? 1.3 : .7 })));
  const sun = document.createElement('div');
  sun.className = 'sun';
  root.prepend(stars, sun, ...STRIPS.map(strip));
  paint(root, shown);
}

// Glide the sun to a new hour.
export function setHour(root, hour) {
  const from = shown, start = performance.now();
  cancelAnimationFrame(timer);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { shown = hour; paint(root, hour); return; }
  const step = t => {
    const k = Math.min(1, (t - start) / 1400), ease = 1 - (1 - k) ** 3;
    shown = from + (hour - from) * ease;
    paint(root, shown);
    if (k < 1) timer = requestAnimationFrame(step);
  };
  timer = requestAnimationFrame(step);
}
