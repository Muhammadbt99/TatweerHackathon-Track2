// "Ready offline": we only say it when it is true. Only the service worker (sw.js) knows
// what is saved on the phone, so we ask it to check every file the app needs.
import { el, icon } from './dom.js';
import { t } from './words.js';

// true: everything is saved. false: something is missing. null: nobody to ask, or no answer.
export async function askSaved(sw = globalThis.navigator?.serviceWorker, patience = 10000) {
  if (!sw) return null;
  const { active } = await sw.ready;
  if (!active) return null;
  return new Promise(done => {
    const line = new MessageChannel();
    const timer = setTimeout(() => { line.port1.close(); done(null); }, patience); // an older sw.js never answers
    line.port1.onmessage = ({ data }) => {
      clearTimeout(timer);
      line.port1.close();
      done(typeof data?.missing === 'number' ? data.missing === 0 : null);
    };
    active.postMessage({ type: 'saved?' }, [line.port2]);
  });
}

// The words for an answer, or nothing at all when we cannot know.
export const savedWords = saved => (saved === false ? t('notAllSaved') : '');

// One question per page is enough; the screens redraw often. A new sw.js taking over may change the answer.
let answer = null;
const savedAnswer = sw => (answer ??= askSaved(sw).catch(() => null));
globalThis.navigator?.serviceWorker?.addEventListener('controllerchange', () => { answer = null; });

// A small line that shows only when something could not be saved: when all is well, it says nothing.
export function savedNote(sw = globalThis.navigator?.serviceWorker) {
  const note = el('p', { class: 'saved', hidden: true });
  const show = saved => {
    note.hidden = saved !== false;
    note.classList.toggle('missing', saved === false);
    note.replaceChildren(...(saved === false ? [icon('bell'), el('span', {}, savedWords(saved))] : []));
  };
  savedAnswer(sw).then(show);
  sw?.addEventListener('controllerchange', () => { if (note.isConnected) savedAnswer(sw).then(show); }, { once: true });
  return note;
}
