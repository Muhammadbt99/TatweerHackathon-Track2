// The rules of the self-playing demo, with no page in them, so a test can check them in Node.
//
// The demo presses buttons inside the real app. It may only ever press the few on this list:
// moving between screens, planning the day, the demo's own "I'm coming", and the play button of
// the demo's pretend clock (it exists only with ?demo=1). Never Share, Print,
// Download, a real Send or anything else. And only inside a page opened with ?demo=1, where
// nothing is saved and nothing leaves the browser (js/store.js and js/post-demo.js).

// name → where the button is, and what must be true before we press it
export const SAFE = {
  // Home: the "I'm visiting by train" door, which opens My train
  openTrain: { selector: '#main .door.visit' },
  // My train: open "Which train should I buy?" (only if it is closed, or we would close it)
  // My train: "Plan my day"
  planDay: { selector: '#main form.tray button.big[type="submit"]', word: 'planIt' },
  // My day: "I'm coming", only while nothing has been sent to that place yet
  imComing: { selector: '#main .invite button.coming', unless: '#main .told' },
  // the sheet that follows: its Send, only while it shows a visit not sent yet
  sendDemo: { selector: '#sheet[open] .coming-sheet > button.big', word: 'send', unless: '#sheet .card.stamped' },
  // My day: "Start my day", which opens Now
  startDay: { selector: '#main .actions button.big', word: 'start' },
  // My day: open "Cost of the day" (only if it is closed)
  openCost: { selector: '#main details.cost:not([open]) > summary' },
  // My day: "Near the station", which opens a sheet of pharmacies, clinics, mosques and fuel
  openNear: { selector: '#main .essentials-link' },
  // the sheet's close button (the scene presses it only while Near the station is open)
  closeNear: { selector: '#sheet[open] .sheet-close' },
  // Now: open "If you miss the train" (only if it is closed)
  openMiss: { selector: '#main details.miss-card:not([open]) > summary' },
  // Now: "Food near the station", only the link that stays in demo mode (it goes to food.html?...&demo=1)
  openFood: { selector: '#main a.food-link[href^="food.html"][href*="demo=1"]' },
  // food.html: open the first made-up example's menu (only if it is closed)
  openExampleMenu: { selector: '#examples .food-card:first-child .food-go button[aria-haspopup="dialog"]' },
  // food.html: one more of the example's first dish. An example sends nothing: it only shows the message.
  addExample: { selector: '#examples .food-card:first-child .menu li:first-child .stepper button:last-child' },
  // Now: play or pause the demo's pretend clock (js/demo.js), so the day runs to "Leave now"
  playDay: { selector: '#main .now .demo .demo-play' },
};

// The screens we may move to by changing the end of the address.
export const SCREENS = ['home', 'train', 'day', 'now'];

// "...?demo=1&room=..." yes; "?demo=0", "?demo=12" or no demo at all, no. The part after # does not count.
export const isDemoAddress = href => /[?&]demo=1(?:&|$)/.test(String(href ?? '').split('#')[0]);

// Press one button from SAFE in a page. Returns true if pressed. Anything missing or not allowed
// is skipped and written to `log`, and the demo carries on.
//   doc: the page's document   href: its address
//   word(key): the app's own words for the label, as one text or a list (the label in either language)
export function press(doc, name, { href, word = key => key, log = () => {} } = {}) {
  const rule = Object.hasOwn(SAFE, name) ? SAFE[name] : null;
  if (!rule) { log(`demo: "${name}" is not on the safe list, so it was not pressed`); return false; }
  if (!isDemoAddress(href)) { log(`demo: not pressing "${name}" outside demo mode`); return false; }
  if (rule.unless && doc.querySelector(rule.unless)) { log(`demo: "${name}" is already done, skipped`); return false; }
  const target = doc.querySelector(rule.selector);
  if (!target) { log(`demo: "${name}" was not found, skipped`); return false; }
  if (target.disabled) { log(`demo: "${name}" is switched off, skipped`); return false; }
  const labels = rule.word ? [word(rule.word)].flat().map(clean) : [];
  if (rule.word && !labels.includes(clean(target.textContent))) {
    log(`demo: "${name}" says "${clean(target.textContent)}", not "${labels.join('" or "')}", skipped`);
    return false;
  }
  target.click();
  return true;
}

// The address of a screen of the app, or null if it is not one we may open.
export const screenHash = screen => (SCREENS.includes(screen) ? `#${screen}` : null);

// ---------- reading numbers off the screen ----------

// The app wraps times in invisible "keep this order" marks; take them out.
export const clean = text => String(text ?? '').replace(/[⁠⁦-⁩‎‏]/g, '').replace(/\s+/g, ' ').trim();

// Each kind of value, and what it must look like to be believed. Anything else is "not read".
const SHAPES = {
  time: /^\d{1,2}:\d{2}$/,
  count: /^\d{1,4}$/,
  hours: /^\d{1,2}:\d{2}\s*[–-]\s*\d{1,2}:\d{2}$/,
  text: /^.{1,120}$/,
};

export function readValue(raw, kind) {
  let text = clean(raw);
  if (kind === 'number') text = text.match(/\d+/)?.[0] ?? ''; // "Local businesses in your day: 1" → 1
  if (kind === 'timeIn') text = text.match(/\d{1,2}:\d{2}/)?.[0] ?? ''; // "For the 19:20 train, leave by" → 19:20
  const shape = SHAPES[{ number: 'count', timeIn: 'time' }[kind] ?? kind];
  return shape && shape.test(text) ? text : null;
}

// ---------- captions ----------

// "Leave by {leaveBy}" with { leaveBy: '18:43' } → "Leave by 18:43". If a blank has no value, null.
export function fill(template, values = {}) {
  let missing = false;
  const text = template.replace(/\{(\w+)\}/g, (_, key) => {
    const value = values[key];
    if (value === null || value === undefined || value === '') { missing = true; return ''; }
    return String(value);
  });
  return missing ? null : text;
}

// A caption in one language: the version with numbers if every number was read, else the one without.
// Never a made-up number. Each value is isolated, so "22:00–00:00" keeps its order inside Arabic.
export function captionText(caption, lang, values = {}) {
  const part = key => caption[key]?.[lang] ?? caption[key]?.en ?? '';
  const isolated = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v ? `\u2068${v}\u2069` : v]));
  // a number stays on the same line as the word after it ("4 people", never "4" alone at a line's end)
  const keep = text => text?.replace(/\u2069 /g, '\u2069\u00a0');
  return {
    kicker: part('kicker'),
    main: keep(fill(part('main'), isolated)) ?? part('fallback'),
    sub: keep(fill(part('sub'), isolated)) ?? part('subFallback'),
  };
}

// ---------- timing ----------

// Which scene comes next, going round and round.
export const nextScene = (at, count) => (at + 1) % count;
export const backScene = (at, count) => (at - 1 + count) % count;

// Where Back and Next are heading. A scene can take seconds to get ready, so each press moves on
// from the last press, not from the scene on screen: three quick Backs go back three scenes.
export function aim(count, start = 0) {
  let target = start;
  return {
    get target() { return target; },
    to: k => (target = k),
    next: () => (target = nextScene(target, count)),
    back: () => (target = backScene(target, count)),
  };
}

// What the frames must do to show scene k, when the first `applied` scenes have happened in them:
// start fresh if they are already past it, then replay the scenes in between quickly.
export function catchUp(applied, k) {
  const reset = applied > k;
  const from = reset ? 0 : applied;
  return { reset, replay: Array.from({ length: Math.max(0, k - from) }, (_, i) => from + i) };
}

// How full the progress bar is: one part per scene, the current one filling up as it plays.
export function progress(at, elapsed, hold, count) {
  const part = Math.min(1, Math.max(0, hold > 0 ? elapsed / hold : 1));
  return { done: at, part, whole: (at + part) / count };
}
