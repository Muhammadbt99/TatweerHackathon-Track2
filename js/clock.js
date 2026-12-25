// One clock for the whole app, so the demo can swap in a pretend one.
let pretend = null;

export const now = () => (pretend ? pretend() : Date.now());
// In presenter mode (js/present.js) it stands still at the time it is given: nothing may move until the presenter says so.
const HELD = new URLSearchParams(globalThis.location?.search).get('held') === '1';
export const usePretendClock = fn => { const at = HELD && fn(); pretend = HELD ? () => at : fn; };

// A page beside the demo shows the demo's day (Saturday 26 December, js/demo.js), not the real today. It starts just
// before the demo's train, as the phone does.
export function demoDay() {
  const long = new URLSearchParams(location.search).get('day') === 'long';
  const start = long ? Date.UTC(2026, 11, 26, 5, 16) : Date.UTC(2026, 11, 26, 11, 26), since = Date.now(); // 09:16 or 15:26 in the UAE
  usePretendClock(() => start + (Date.now() - since));
}
