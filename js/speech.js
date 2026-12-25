// Speaking and listening, with what the browser already has. Nothing is recorded here and nothing goes to our server: the
// phone's own speech service (Google's or Apple's) hears the words and hands us text. Only mine.html and ask.html may use the
// microphone (serve.py MAY_ASK). Where a browser has no such service, the buttons are simply not there.
import { el, icon } from './dom.js';
import { language } from './words.js';

const WORDS = {
  en: { listen: 'Listening… tap to stop', denied: 'The microphone is blocked. You can type instead.', none: 'We didn’t hear anything. Try again, or type.', failed: 'Listening didn’t work here. You can type instead.', hear: 'Listen', stop: 'Stop' },
  ar: { listen: 'نستمع… اضغط للتوقف', denied: 'الميكروفون محظور. يمكنك الكتابة بدلًا من ذلك.', none: 'لم نسمع شيئًا. حاول مرة أخرى أو اكتب.', failed: 'لم يعمل الاستماع هنا. يمكنك الكتابة بدلًا من ذلك.', hear: 'استمع', stop: 'أوقف' },
};
const word = key => WORDS[language()][key];
const LOCALE = { en: 'en-US', ar: 'ar-AE' };

const Recognition = () => globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
export const canListen = () => Boolean(Recognition());

// What was heard so far. Some Android phones send every longer guess as a new piece: a piece that begins with the one
// before it takes its place, so no word comes twice.
export function heardText(results) {
  const parts = [];
  for (const result of results) {
    const text = (result[0]?.transcript ?? '').trim();
    if (!text) continue;
    if (parts.length && text.toLowerCase().startsWith(parts.at(-1).toLowerCase())) parts.pop();
    parts.push(text);
  }
  return parts.join(' ');
}

let ear = null; // one microphone at a time

// A button that listens: tap to start, tap again to stop. `heard(text)` while they speak, `done(text)` once at the end,
// `trouble(words)` when it could not. null where the browser cannot listen.
export function micButton({ label, heard, done, trouble, className = 'food-btn' }) {
  if (!canListen()) return null;
  const words = el('span', {}, label);
  const button = el('button', { type: 'button', class: `${className} mic`, 'aria-pressed': 'false', onclick: () => {
    if (ear?.button === button) { ear.stop(); return; }
    ear?.abort();
    hush();
    const listener = new (Recognition())();
    let text = '', wrong = null;
    Object.assign(listener, { lang: LOCALE[language()], interimResults: true, continuous: true, maxAlternatives: 1 });
    const rest = () => { button.setAttribute('aria-pressed', 'false'); words.textContent = label; if (ear === me) ear = null; };
    const me = { button, stop: () => listener.stop(), abort: () => { wrong = 'aborted'; listener.abort(); rest(); } };
    listener.onresult = event => { text = heardText(event.results); if (wrong !== 'aborted') heard(text); };
    listener.onerror = event => { wrong ??= event.error; };
    listener.onend = () => {
      rest();
      if (wrong === 'aborted') return;
      if (text) done(text);
      else trouble(word(['not-allowed', 'service-not-allowed'].includes(wrong) ? 'denied' : !wrong || wrong === 'no-speech' ? 'none' : 'failed'));
    };
    try { listener.start(); } catch { trouble(word('failed')); return; }
    ear = me;
    button.setAttribute('aria-pressed', 'true');
    words.textContent = word('listen');
  } }, icon('mic'), words);
  return button;
}

export const stopListening = () => ear?.abort();

// ---------- reading aloud ----------

const speech = () => globalThis.speechSynthesis;
const voiceFor = lang => (speech()?.getVoices?.() ?? []).filter(v => v.lang?.toLowerCase().replace('_', '-').split('-')[0] === lang)
  .sort((a, b) => Number(b.localService) - Number(a.localService))[0] ?? null;

// Short pieces: some browsers stop by themselves after about 15 seconds of one long text.
export const spokenPieces = text => text.replace(/([.!?؟])\s+/g, '$1\n').split('\n').map(piece => piece.trim()).filter(Boolean);

let speaking = null;
export function hush() {
  if (!speaking) return;
  const rest = speaking;
  speaking = null;
  speech().cancel();
  rest();
}

// A button that reads `text` aloud in `lang`. It shows itself only once there is a voice for that language (they load late).
export function hearButton(text, lang) {
  const label = el('span', {}, word('hear'));
  const rest = () => { label.textContent = word('hear'); button.setAttribute('aria-pressed', 'false'); };
  const button = el('button', { type: 'button', class: 'link hear', 'aria-pressed': 'false', hidden: true, onclick: () => {
    if (speaking === rest) { hush(); return; }
    hush();
    stopListening();
    speaking = rest;
    label.textContent = word('stop');
    button.setAttribute('aria-pressed', 'true');
    const pieces = spokenPieces(text), voice = voiceFor(lang);
    pieces.forEach((piece, i) => {
      const say = Object.assign(new SpeechSynthesisUtterance(piece), { lang: voice?.lang ?? LOCALE[lang], voice });
      const over = () => { if (speaking === rest) { speaking = null; rest(); } };
      if (i === pieces.length - 1) say.onend = over;
      say.onerror = over;
      speech().speak(say);
    });
  } }, icon('sound'), label);
  const show = () => { button.hidden = !voiceFor(lang); };
  if (speech() && globalThis.SpeechSynthesisUtterance) {
    show();
    if (button.hidden) speech().addEventListener?.('voiceschanged', show);
  }
  return button;
}
globalThis.addEventListener?.('pagehide', () => { hush(); stopListening(); });
