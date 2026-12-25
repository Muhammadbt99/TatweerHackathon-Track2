// "Back by", on the phone of whoever went to the sand: once the message is sent (js/before-sand.js), a small countdown
// with "I'm back" and "One more hour". Kept only on this phone. It calls out while the app is open, and never says that
// anybody is watching: only the friend they wrote to knows.
import { el, icon } from './dom.js';
import { dubaiDate, dubaiMinutes, time } from './time.js';
import { dateText, language, lengthText } from './words.js';
import { now } from './clock.js';
import { isDemo, load, save, storage } from './store.js';
import { makeSound } from './sound.js';
import { WAIT, WATCH_PLACES, dropBackBy, keepBackBy, keptBackBy, watchLink, watchPhase } from './watch-link.js';
import { backMessage } from './before-sand.js';
import { sendWords } from './send-words.js';

export const BACK_WORDS = {
  en: { by: 'Back by {time}', left: '{time} left', up: 'Time’s up: you said {time}', soon: 'Your friend may call 999 at {call}.', late: 'Your friend may be calling 999 now.', home: 'I’m back', more: 'One more hour',
    until: 'Your friend still has {time}, until you send this.', send: 'Send: back by {time}', keep: 'Keep {time}', good: 'Good. Tell your friend too.', tell: 'Tell them I’m back', undo: 'Not back yet', close: 'Done', safe: 'I’m back, and I’m OK. No need to call anyone.' },
  ar: { by: 'العودة قبل {time}', left: 'بقي {time}', up: 'انتهى الوقت: قلتَ {time}', soon: 'قد يتصل صديقك بالرقم 999 الساعة {call}.', late: 'ربما يتصل صديقك بالرقم 999 الآن.', home: 'لقد عدت', more: 'ساعة إضافية',
    until: 'ما زال لدى صديقك {time}، حتى ترسل هذه الرسالة.', send: 'أرسل: العودة قبل {time}', keep: 'أبقِ {time}', good: 'جيد. أخبر صديقك أيضًا.', tell: 'أخبره أنني عدت', undo: 'لم أعد بعد', close: 'تم', safe: 'لقد عدت وأنا بخير. لا داعي للاتصال بأحد.' },
};
const say = (key, vars = {}) => BACK_WORDS[language()][key].replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// A minute since 1970 as a time to read, with its date when that is not today.
function clock(stamp) {
  const ms = stamp * 60000, today = dubaiDate(now()), date = dubaiDate(ms);
  return `${time(Math.round(dubaiMinutes(ms, date)))}${date === today ? '' : ` (${dateText(date)})`}`;
}

// One hour later than the time they gave, or than now once that has passed, to the next five minutes.
export const oneMore = (back, nowMs) => Math.max(back, Math.ceil(nowMs / 300000) * 5) + 60;

let asking = false; // "One more hour" was pressed: the new time counts only once it is sent
let was = null;     // the time from before "I'm back", for a press by mistake

export const backByRuns = () => Boolean(was || keptBackBy(now()));

// The card, or null when nobody gave a time.
export function backByCard() {
  if (!backByRuns()) return null;
  const box = el('section', { class: 'back-by', 'aria-label': say('by', { time: '' }).trim() }), into = el('div', { class: 'sand-after', role: 'status' });
  const button = (key, action, vars, cls = 'plain') => el('button', { class: cls, type: 'button', onclick: action }, say(key, vars));
  let left = null, phase = null;

  const draw = (focus = false) => {
    const kept = keptBackBy(now());
    into.replaceChildren();
    if (was && !kept) {
      box.className = 'back-by home';
      box.replaceChildren(el('p', {}, icon('check'), el('strong', {}, say('good'))),
        el('div', {}, button('tell', () => sendWords(say('safe'), into), {}, 'plain main'), button('undo', () => { save('backBy', was); was = null; draw(true); }), button('close', () => { was = null; box.remove(); })), into);
    } else if (!kept) { box.remove(); return; } else {
      was = null;
      phase = watchPhase({ back: kept.back, call: kept.back + WAIT }, now());
      const more = oneMore(kept.back, now());
      left = el('span', { class: 'back-by-left' });
      box.className = `back-by ${phase}`;
      box.replaceChildren(...[
        el('p', {}, icon('clock'), el('strong', {}, say(phase === 'wait' ? 'by' : 'up', { time: clock(kept.back) })), phase === 'wait' && left),
        phase !== 'wait' && el('p', { role: 'alert' }, say(phase === 'due' ? 'soon' : 'late', { call: clock(kept.back + WAIT) })),
        asking && el('p', {}, say('until', { time: clock(kept.back) })),
        el('div', {}, asking ? [button('send', () => extend(kept, more), { time: clock(more) }, 'plain main'), button('keep', () => { asking = false; draw(true); }, { time: clock(kept.back) })]
          : [button('home', () => { was = kept; dropBackBy(); draw(true); }, {}, 'plain main'), button('more', () => { asking = true; draw(true); })]),
        into].filter(Boolean));
      count(kept);
    }
    if (focus) box.querySelector('button')?.focus({ preventScroll: true });
  };
  const count = kept => { left.textContent = say('left', { time: lengthText(Math.max(1, Math.ceil(kept.back - now() / 60000))) }); };

  async function extend(kept, back) {
    const today = dubaiDate(now()), minutes = Math.round(dubaiMinutes(back * 60000, today));
    const text = backMessage({ date: today, back: minutes, place: WATCH_PLACES[kept.place], again: true, link: watchLink({ place: kept.place, back }, language()) });
    await sendWords(text, into, () => {
      keepBackBy(kept.place, back);
      asking = false;
      if (into.firstChild) { const words = [...into.childNodes]; draw(); into.replaceChildren(...words); } else draw(true); // the words stay, to paste or to open in WhatsApp
    });
  }

  box.tick = () => {
    const kept = keptBackBy(now());
    if (!kept) { if (!was) box.remove(); return; }
    if (was || watchPhase({ back: kept.back, call: kept.back + WAIT }, now()) !== phase) { if (!into.firstChild) draw(); else if (phase !== 'late') draw(); } else if (phase === 'wait') count(kept);
  };
  draw();
  return box;
}

// While the app is open: the cards count, and once the time is up it calls out, on whichever screen they are.
export function followBackBy(app) {
  const sound = makeSound({ name: 'app', start: true, storage: isDemo ? null : storage(), framed: globalThis.top !== globalThis });
  sound.listen();
  const tick = () => {
    for (const card of document.querySelectorAll('.back-by')) card.tick?.();
    const kept = keptBackBy(now());
    if (!kept) return;
    const phase = watchPhase({ back: kept.back, call: kept.back + WAIT }, now()), level = phase === 'late' ? 2 : phase === 'due' ? 1 : 0;
    if (level <= kept.rang) return;
    save('backBy', { ...load('backBy'), rang: level });
    if (navigator.userActivation?.hasBeenActive) { navigator.vibrate?.([300, 200, 300, 200, 300]); sound.play('leave'); }
    if (!document.querySelector('.back-by')) app.toast(`${say('up', { time: clock(kept.back) })}. ${say(phase === 'due' ? 'soon' : 'late', { call: clock(kept.back + WAIT) })}`);
  };
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
}
