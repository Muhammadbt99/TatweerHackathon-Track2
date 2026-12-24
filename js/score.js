// "Is it working?" on the cafe's board: the two numbers our pilot is judged by (docs/pilot.md), worked out
// from the board's own day totals. The same sums and the same limits as scripts/claim1.js.
import { el } from './dom.js';
import { t } from './words.js';

export const CAME_GOAL = 40;    // percent of "I'm coming" taps that became a visit
export const ON_TIME_GOAL = 70; // percent of those visits within 20 minutes of the time on the board
export const FEWEST = 10;       // with fewer taps than this, we do not judge

// made-up days for the example board: shown only with ?demo=1, under a label that says so
export const EXAMPLE_DAYS = [
  { date: '2026-12-22', expected: 5, cancelled: 1, arrived: 3, onTime: 2 },
  { date: '2026-12-23', expected: 6, cancelled: 0, arrived: 4, onTime: 3 },
  { date: '2026-12-24', expected: 8, cancelled: 2, arrived: 5, onTime: 4 },
  { date: '2026-12-25', expected: 9, cancelled: 1, arrived: 7, onTime: 6 },
];

// rows: what post.counts() gives. today: the cafe's date, left out because its visitors may still come.
// A day closed before the board kept arrivals (null) is left out too: half a count would be worse than none.
export function scoreDays(rows, today) {
  const days = rows.filter(r => r.date < today && [r.arrived, r.onTime, r.cancelled].every(Number.isInteger));
  const sum = key => days.reduce((n, r) => n + r[key], 0);
  const taps = sum('expected') + sum('cancelled'), arrived = sum('arrived'), onTime = sum('onTime'); // a cancelled tap is a tap that did not come
  const share = (part, all) => (all ? Math.round((100 * part) / all) : null);
  const came = share(arrived, taps), punctual = share(onTime, arrived);
  const result = taps < FEWEST ? 'few' : came >= CAME_GOAL && punctual !== null && punctual >= ON_TIME_GOAL ? 'good' : 'missed';
  return { taps, arrived, onTime, came, punctual, result };
}

// One number as a bar, with a mark where the goal is.
function bar(word, part, all, percent, goal) {
  return el('div', { class: `score-row${percent !== null && percent >= goal ? ' met' : ''}` },
    el('dt', {}, t(word)),
    el('dd', {},
      el('strong', {}, percent === null ? '–' : `${percent}%`),
      el('span', { class: 'score-bar', style: `--n:${percent ?? 0}%; --goal:${goal}%`, 'aria-hidden': 'true' }),
      el('span', {}, `${t('score.of', { n: part, all })} · ${t('score.goal', { n: goal })}`)));
}

export function scoreCard(rows, today, example = false) {
  const s = scoreDays(rows, today);
  return [
    el('div', { class: 'rail owner-rail' }, el('h2', { id: 'score-title' }, t('score.title'))),
    example && el('p', { class: 'demo-tag' }, t('wish.example')),
    el('p', { class: 'owner-note' }, t('score.lede')),
    el('dl', { class: 'score-rows' },
      bar('score.came', s.arrived, s.taps, s.came, CAME_GOAL),
      bar('score.onTime', s.onTime, s.arrived, s.punctual, ON_TIME_GOAL)),
    el('p', { class: `score-says ${s.result}` }, t(`score.${s.result}${example && s.result === 'good' ? 'Example' : ''}`, { n: FEWEST })),
  ].filter(Boolean);
}
