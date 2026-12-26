// The board says a new group aloud, after the ding: "4 people, around 3:55". Busy hands need no screen.
//
// It uses the voices the device itself has, so it works with no signal and nothing is sent to a speech company: a
// voice that lives on somebody's server is never used. No voice for the board's language: only the ding.
// It follows the sound button (js/sound.js): sound off, nothing is said. The voice has a button of its own as well.
// Groups that arrive together are said once, as a sum, and whatever comes while it speaks waits for the next sum.
import { language, peopleText } from './words.js';

export const SPEAK_WORDS = {
  en: { voice: 'Voice', on: 'Voice on', one: '{people}, around {time}', many: '{people} in {groups}, the first around {time}', later: '{people} in {groups}, on other days', oneLater: '{people}, on another day', groups: '{n} groups' },
  ar: { voice: 'الصوت المنطوق', on: 'الصوت المنطوق يعمل', one: '{people}، حوالي الساعة {time}', many: '{people} في {groups}، أولهم حوالي الساعة {time}', later: '{people} في {groups}، في أيام أخرى', oneLater: '{people}، في يوم آخر', groups: '{n} مجموعة' },
};
export const speakWord = (key, vars = {}, lang = language()) => SPEAK_WORDS[lang][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

const AFTER_DING = 1700; // milliseconds: the ding's two notes first
const QUIET = 8000;      // after it has spoken, the cafe has some quiet
const STUCK = 15000;     // a browser that never says it has finished

// 955 → "3:55", as people say it
export const spokenTime = minutes => `${((Math.floor(minutes / 60) + 11) % 12) + 1}:${String(minutes % 60).padStart(2, '0')}`;
const groupsText = (n, lang) => (lang === 'ar' && n === 2 ? 'مجموعتين' : speakWord('groups', { n }, lang).replace('مجموعة', n % 100 >= 3 && n % 100 <= 10 ? 'مجموعات' : 'مجموعة'));

// New groups as one short sentence. `today` is the cafe's date. Today's come first: another day is not urgent.
export function arrivalWords(visits, today, lang = language()) {
  const now = visits.filter(v => v.date === today), said = now.length ? now : visits;
  if (!said.length) return '';
  const people = peopleText(said.reduce((sum, v) => sum + v.people, 0), lang).replace(/[\u2066-\u2069]/g, '');
  const vars = { people, groups: groupsText(said.length, lang), time: spokenTime(Math.min(...said.map(v => v.expected))) };
  return speakWord(now.length ? (said.length > 1 ? 'many' : 'one') : said.length > 1 ? 'later' : 'oneLater', vars, lang);
}

// The device's own voice for a language: "ar-AE", or "ar_AE" on some Androids. null: it has none.
export function findVoice(voices, lang) {
  const own = voices.filter(v => v.localService !== false && new RegExp(`^${lang}([-_]|$)`, 'i').test(v.lang));
  return own.find(v => v.default) ?? own[0] ?? null;
}

//   sound    the page's sound (makeSound): the voice is heard only when it is
//   speech   the browser's speechSynthesis; make: a new utterance. Both can be missing.
//   changed  called when there is a voice now, or none any more, or the button was pressed
export function makeVoice({ sound, storage = null, speech = globalThis.speechSynthesis, make = text => new SpeechSynthesisUtterance(text), changed = () => {}, wait = setTimeout, stop = clearTimeout } = {}) {
  const KEY = 'liwa.sound.board-voice';
  let off = false, timer = null, busy = false, primed = false;
  try { off = storage?.getItem(KEY) === 'off'; } catch { /* blocked: on for this visit */ }
  let waiting = new Map(), today = null;

  const voice = () => { try { return speech ? findVoice(speech.getVoices(), language()) : null; } catch { return null; } };

  function say(text, volume = 1) {
    const chosen = voice();
    if (!chosen || !text) return false;
    try {
      const words = make(text);
      Object.assign(words, { voice: chosen, lang: chosen.lang.replace('_', '-'), volume });
      if (volume) {
        busy = true;
        let done = false;
        const free = () => { if (done) return; done = true; stop(late); timer = wait(() => { busy = false; timer = null; flush(); }, QUIET); };
        const late = wait(free, STUCK);
        words.onend = words.onerror = free;
      }
      speech.speak(words);
      return true;
    } catch { busy = false; return false; }
  }

  function flush() {
    if (busy || !waiting.size) return;
    const list = [...waiting.values()];
    waiting = new Map();
    if (!off && sound.audible()) say(arrivalWords(list, today));
  }

  speech?.addEventListener?.('voiceschanged', changed); // Android and Chrome find their voices a moment later
  return {
    // Is there anything to turn on or off? Only while the sound is on and the device can speak this language.
    ready: () => sound.audible() && !!voice(),
    on: () => !off,
    toggle() {
      off = !off;
      try { storage?.setItem(KEY, off ? 'off' : 'on'); } catch { /* kept for this visit */ }
      waiting = new Map();
      try { speech?.cancel(); } catch { /* nothing to stop */ }
      if (!off && !busy) say(speakWord('on'));
      changed();
      return !off;
    },
    // An iPhone lets a page speak only once it has done so inside a tap: a silent word, the first time.
    prime() { if (!primed && sound.audible()) primed = say('.', 0); },
    hush() { waiting = new Map(); try { speech?.cancel(); } catch { /* nothing to stop */ } },
    // New groups on the board, and everybody on it now: whoever cancelled before we spoke is not said.
    arrived(fresh, all, date) {
      today = date;
      const here = new Map(all.map(v => [v.key, v]));
      for (const v of fresh) if (!v.came) waiting.set(v.key, v);
      for (const key of waiting.keys()) { const v = here.get(key); if (v && !v.came) waiting.set(key, v); else waiting.delete(key); }
      if (waiting.size && !busy && !timer) timer = wait(() => { timer = null; flush(); }, AFTER_DING);
    },
  };
}
